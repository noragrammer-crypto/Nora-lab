'use strict';

/**
 * 親Storyの成果レビュー判定コア（純粋関数・I/Oなし）。
 *
 * 子Issue/PRのGREEN（作業GREEN）と親Storyの成果GREENを同一視しない。受け入れ条件ごとに
 * 証拠から「達成／未達／未確認／判断不能」を判定し、証拠不足は成功扱いにしない。
 * フォローIssue起票（reviewOutcome）は #5101、AllGREEN連携は #5102 で本モジュールを利用する。
 *
 * Issue #4227（親ストーリー）・#5100（本タスク）。仕様: workflow/docs/spec/outcome-review.md
 */

const VERDICTS = ['achieved', 'unmet', 'unverified', 'undeterminable'];

/** 全体判定の優先順位（先頭ほど深刻）。 */
const SEVERITY = ['unmet', 'unverified', 'undeterminable', 'achieved'];

/**
 * 受け入れ条件1件を証拠から判定する。
 * @param {{id: string, text?: string, evidence?: {verified: boolean, population?: {total: number, audited: number}}}} criterion
 * @returns {{id: string, verdict: string, reason: string}}
 */
function judgeCriterion(criterion) {
  const { id, evidence } = criterion || {};
  if (!evidence || typeof evidence.verified !== 'boolean') {
    return { id, verdict: 'undeterminable', reason: '証拠がないため判断不能（成功扱いにしない）' };
  }
  if (!evidence.verified) {
    return { id, verdict: 'unmet', reason: '検証の結果、目的を満たしていない' };
  }
  const pop = evidence.population;
  if (pop === undefined) {
    return { id, verdict: 'achieved', reason: '検証済み' };
  }
  const { total, audited } = pop || {};
  if (!Number.isFinite(total) || !Number.isFinite(audited) || total <= 0 || audited < 0) {
    return { id, verdict: 'undeterminable', reason: '母集団（total/audited）が不正または空のため判断不能' };
  }
  if (audited < total) {
    return { id, verdict: 'unverified', reason: `母集団の一部のみ確認（${audited}/${total}）。未確認範囲が残る` };
  }
  return { id, verdict: 'achieved', reason: `母集団を全件確認（${audited}/${total}）` };
}

/**
 * Storyの成果を判定する。成果GREENは「全条件が達成」かつ「子GREEN」の両方が必要。
 * @param {{story: {number: number, criteria: object[]}, childrenGreen?: boolean}} input
 * @returns {{verdict: string, outcomeGreen: boolean, criteria: object[]}}
 */
function judgeOutcome(input) {
  const criteriaInput = (input && input.story && input.story.criteria) || [];
  const criteria = criteriaInput.map(judgeCriterion);
  const verdict = criteria.length === 0
    ? 'undeterminable'
    : SEVERITY.find((v) => criteria.some((c) => c.verdict === v));
  const outcomeGreen = verdict === 'achieved' && input?.childrenGreen === true;
  return { verdict, outcomeGreen, criteria };
}

const ACTION_LABEL = {
  created: '起票',
  linked: '既存Issueへ紐付け',
  'pending-approval': 'Owner承認待ち',
  'dry-run': 'dry-run（起票案のみ）',
  failed: '失敗',
};

/**
 * 親Storyへ永続化するコメント本文を生成する。
 * @param {number} storyNumber
 * @param {{verdict: string, outcomeGreen: boolean, criteria: object[]}} result
 * @param {{followUps?: object[], proposals?: string[], metrics?: object}} [extras] #5101: フォロー・提案・計測
 * @returns {string}
 */
function formatOutcomeComment(storyNumber, result, extras) {
  const { followUps = [], proposals = [], metrics } = extras || {};
  const lines = [
    `## 成果レビュー（#${storyNumber}）`,
    '',
    `判定: ${result.verdict} / 成果GREEN: ${result.outcomeGreen ? 'はい' : 'いいえ'}`,
    '',
    '| 条件 | 判定 | 根拠 |',
    '|---|---|---|',
    ...result.criteria.map((c) => `| ${c.id} | ${c.verdict} | ${c.reason} |`),
  ];
  if (followUps.length > 0) {
    lines.push('', '### フォロー');
    for (const f of followUps) {
      const ref = f.issueNumber ? ` #${f.issueNumber}` : '';
      lines.push(`- ${f.criterionId}: ${ACTION_LABEL[f.action] || f.action}${ref} — ${f.title}`);
    }
  } else if (result.criteria.length > 0 && result.criteria.every((c) => c.verdict === 'achieved')) {
    lines.push('', '追加Issueなし: 全条件が達成と判定されたため、フォローIssueは起票しない。');
  }
  if (proposals.length > 0) {
    lines.push('', '### 規約還元の提案（未適用・Owner承認後に反映）');
    for (const p of proposals) lines.push(`- ${p}`);
  }
  if (metrics) lines.push('', `outcome-review-metrics: ${JSON.stringify(metrics)}`);
  return lines.join('\n');
}

const NEXT_STEP = {
  unmet: '不足している対応を特定し、目的を満たすよう修正する。',
  unverified: '未確認範囲（残りの母集団）を全件監査し、結果を証跡として残す。',
  undeterminable: '判定に必要な証拠（検証結果・母集団の件数）を収集して確認する。',
};

/** 同じ親Story・条件IDを判定変化後も識別できる本文マーカー。 */
function followUpMarker(storyNumber, criterionId) {
  return `<!-- outcome-review:story=${storyNumber};criterionId=${encodeURIComponent(String(criterionId))} -->`;
}

/**
 * 未達・未確認・判断不能の条件1件からフォローIssue案（title/body/labels）を生成する。
 * タイトルは Story番号＋条件ID で安定させ、重複検索・冪等性のキーにする。
 */
function buildFollowUpIssue(storyNumber, criterion) {
  const { id, text, verdict, reason } = criterion;
  const title = `[成果レビュー] #${storyNumber} ${id}: ${verdict === 'unmet' ? '未達' : verdict === 'unverified' ? '未確認' : '判断不能'}の確認・対応`;
  const body = [
    `## 親Story\n#${storyNumber}`,
    `## 対象の受け入れ条件\n${id}${text ? `: ${text}` : ''}`,
    `## 証拠・残課題\n判定: ${verdict}\n根拠: ${reason}`,
    `## 次の最小一手\n${NEXT_STEP[verdict] || NEXT_STEP.undeterminable}`,
    '## 検証可能なDoD\n- [ ] 当該条件が証拠付きで「達成」と再判定される（成果レビューの再実行）',
    '---\n成果レビュー（outcome-review）が自動生成。重複する既存Issueがある場合はそちらへ紐付ける。',
    followUpMarker(storyNumber, id),
  ].join('\n\n');
  return { title, body, labels: ['follow-up'] };
}

/** 失敗時に最大 retries 回まで再試行する（初回＋retries回）。 */
async function withRetry(fn, retries) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

async function safeNotify(io, message) {
  if (typeof io.notify !== 'function') return;
  try {
    await io.notify(message);
  } catch (_) {
    // 通知失敗は握りつぶす（errors に既に記録済み）
  }
}

/**
 * 成果判定→フォローIssue起票/紐付け→親Storyコメント永続化を行う（GitHub I/Oは注入）。
 * @param {object} input judgeOutcome の入力（story.criteria[].confidence / requiresApproval を追加で参照）
 * @param {{searchIssues: Function, createIssue: Function, commentOnStory: Function, notify?: Function}} io
 * @param {{mode?: 'auto'|'approve'|'dry-run', retries?: number, confidenceThreshold?: number}} [options]
 */
async function reviewOutcome(input, io, options) {
  const { mode = 'auto', retries = 2, confidenceThreshold = 0.7 } = options || {};
  const storyNumber = input.story.number;
  const judged = judgeOutcome(input);
  const errors = [];
  const followUps = [];

  for (let i = 0; i < judged.criteria.length; i += 1) {
    const c = judged.criteria[i];
    if (c.verdict === 'achieved') continue;
    const src = input.story.criteria[i] || {};
    const draft = buildFollowUpIssue(storyNumber, { ...c, text: src.text });
    const entry = { criterionId: c.id, title: draft.title };

    const findExisting = async () => {
      const found = await withRetry(() => io.searchIssues(`is:issue is:open #${storyNumber} ${c.id} 成果レビュー`), retries);
      const marker = followUpMarker(storyNumber, c.id);
      return found.find((x) => x && x.state === 'open' && (
        (typeof x.body === 'string' && x.body.includes(marker)) || x.title === draft.title
      ));
    };
    let existing;
    try {
      existing = await findExisting();
    } catch (e) {
      // 重複検索に失敗した状態で起票すると重複を量産し得るため、起票せず失敗として記録する
      errors.push(`重複検索に失敗（${c.id}）: ${e.message}`);
      await safeNotify(io, `成果レビュー #${storyNumber}: 重複検索に失敗したため ${c.id} のフォローを起票できませんでした`);
      followUps.push({ ...entry, action: 'failed' });
      continue;
    }
    if (existing) {
      followUps.push({ ...entry, action: 'linked', issueNumber: existing.number });
      continue;
    }

    const lowConfidence = (src.confidence === undefined ? 1 : src.confidence) < confidenceThreshold;
    if (mode === 'dry-run') {
      followUps.push({ ...entry, action: 'dry-run' });
    } else if (mode === 'approve' || src.requiresApproval || lowConfidence) {
      followUps.push({ ...entry, action: 'pending-approval' });
    } else {
      try {
        // A timeout can occur after GitHub created the Issue. Reconcile before each retry.
        let created;
        let linked;
        for (let attempt = 0; attempt <= retries; attempt += 1) {
          if (attempt > 0) {
            // If reconciliation fails, never risk a second mutation.
            linked = await findExisting();
            if (linked) break;
          }
          try {
            created = await io.createIssue(draft);
            break;
          } catch (e) {
            if (attempt === retries) {
              // The final failed request may also have succeeded remotely.
              linked = await findExisting();
              if (!linked) throw e;
            }
          }
        }
        followUps.push({ ...entry, action: linked ? 'linked' : 'created', issueNumber: (linked || created).number });
      } catch (e) {
        errors.push(`フォローIssue起票に失敗（${c.id}）: ${e.message}`);
        await safeNotify(io, `成果レビュー #${storyNumber}: ${c.id} のフォローIssue起票が再試行後も失敗しました`);
        followUps.push({ ...entry, action: 'failed' });
      }
    }
  }

  // 規約還元は提案のみ（無承認で適用しない）。母集団の一部確認が検出された場合に出す。
  const rawProposals = [];
  if (judged.criteria.some((c) => c.verdict === 'unverified')) {
    rawProposals.push('受け入れ条件に「母集団の全件確認」を明記する観点を、Story起票テンプレート/評価観点へ追加することを検討する。');
  }
  const { accepted: proposals } = capProposals(rawProposals);

  const count = (a) => followUps.filter((f) => f.action === a).length;
  const metrics = {
    followUpsCreated: count('created'),
    followUpsLinked: count('linked'),
    pendingApproval: count('pending-approval'),
    dryRun: count('dry-run'),
    failed: count('failed'),
    errors: errors.length,
    proposals: proposals.length,
  };

  const comment = formatOutcomeComment(storyNumber, { ...judged, outcomeGreen: judged.outcomeGreen && errors.length === 0 }, { followUps, proposals, metrics });
  try {
    await withRetry(() => io.commentOnStory(storyNumber, comment), retries);
  } catch (e) {
    errors.push(`親Storyへのコメント永続化に失敗: ${e.message}`);
    await safeNotify(io, `成果レビュー #${storyNumber}: 親Storyへのコメント永続化に失敗しました`);
    metrics.errors = errors.length;
  }

  return {
    verdict: judged.verdict,
    outcomeGreen: judged.outcomeGreen && errors.length === 0,
    criteria: judged.criteria,
    followUps,
    proposals,
    errors,
    metrics,
    comment,
  };
}

/** 1回の成果レビューで残せる規約還元提案の上限（ルールの無制限増殖を防ぐ）。 */
const MAX_PROPOSALS = 3;

/**
 * 規約還元の提案を重複排除し、上限を超える分は採用せず dropped に回す。
 * 提案は常に「未適用・Owner承認後に反映」として記録する（無承認改変をしない）。
 */
function capProposals(proposals, max = MAX_PROPOSALS) {
  const unique = [...new Set(proposals || [])];
  return { accepted: unique.slice(0, max), dropped: unique.slice(max) };
}

const REVIEW_HEADING = /^## 成果レビュー（#\d+）$/;
const REVIEW_VERDICT = /^判定: (\S+) \/ 成果GREEN: (はい|いいえ)$/m;

/**
 * コメント配列（時系列順）から最新の成果レビューコメントを探し、判定と成果GREENを読む。
 * 見出しはコメントの先頭行に限る（地の文中の引用に誤一致しない）。
 */
function parseLatestOutcomeReview(comments) {
  const list = Array.isArray(comments) ? comments : [];
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const body = list[i] && typeof list[i].body === 'string' ? list[i].body : '';
    const first = body.split('\n')[0].trim();
    if (!REVIEW_HEADING.test(first)) continue;
    const m = REVIEW_VERDICT.exec(body);
    // 最新レビューが壊れている場合、古いGREENへフォールバックしない。
    if (!m) return { found: true, verdict: 'unparseable', outcomeGreen: false };
    return { found: true, verdict: m[1], outcomeGreen: m[2] === 'はい' };
  }
  return { found: false };
}

/**
 * 親Storyの成果ゲート。成果レビュー未実施・未達・未確認・判断不能はすべて fail（fail-closed）。
 */
function checkOutcomeGate(comments) {
  const r = parseLatestOutcomeReview(comments);
  if (!r.found) return { status: 'fail', reason: '成果レビューが未実施（親Storyに成果レビューコメントがない）' };
  if (r.verdict !== 'achieved' || !r.outcomeGreen) return { status: 'fail', reason: `成果GREEN不成立（判定: ${r.verdict}）` };
  return { status: 'pass', verdict: r.verdict };
}

const METRIC_LINE = /^(outcome-review-metrics|outcome-review-feedback): (.*)$/;

/**
 * 判定コメントの構造化行を集計する。
 *  - outcome-review-metrics: 成果レビューが自動で残す（起票数・失敗数・提案数など）
 *  - outcome-review-feedback: Owner/運用が追記する（ownerInterventions・missed・falseFiled・tokens など）
 * 数値フィールドのみ合算し、壊れた行は無視する。reviews は metrics 行の数。
 */
function aggregateOutcomeMetrics(comments) {
  const totals = {};
  let reviews = 0;
  for (const cm of Array.isArray(comments) ? comments : []) {
    const body = cm && typeof cm.body === 'string' ? cm.body : '';
    for (const line of body.split('\n')) {
      const m = METRIC_LINE.exec(line.trim());
      if (!m) continue;
      let obj;
      try {
        obj = JSON.parse(m[2]);
      } catch (_) {
        continue;
      }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) continue;
      if (m[1] === 'outcome-review-metrics') reviews += 1;
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === 'number' && Number.isFinite(v)) totals[k] = (totals[k] || 0) + v;
      }
    }
  }
  return { reviews, totals };
}

module.exports = {
  VERDICTS, MAX_PROPOSALS, judgeCriterion, judgeOutcome, formatOutcomeComment, buildFollowUpIssue, withRetry, reviewOutcome,
  capProposals, parseLatestOutcomeReview, checkOutcomeGate, aggregateOutcomeMetrics,
};
