import { BriefDraft } from '../types/brief';

export interface ScopeReadinessResult {
  score: number;
  label: 'Ready to quote' | 'Needs clarification' | 'High ambiguity' | 'Blocked by conflicts';
  tone: 'green' | 'amber' | 'coral';
  summary: string;
  formulaNote: string;
  confirmedCount: number;
  excludedCount: number;
  unclearCount: number;
  openCount: number;
  resolvedCount: number;
  conflictCount: number;
  reviewerAddedCount: number;
  signals: Array<{
    id: string;
    severity: 'coral' | 'amber' | 'green';
    title: string;
    detail: string;
  }>;
}

/**
 * Deterministic, transparent Scope Readiness calculator derived strictly
 * from actual brief state — zero fabricated metrics.
 */
export function calculateScopeReadiness(draft: BriefDraft): ScopeReadinessResult {
  const confirmedCount = draft.confirmed.filter((c) => c.polarity === 'included').length;
  const excludedCount = draft.confirmed.filter((c) => c.polarity === 'excluded').length;
  const reviewerAddedCount = draft.confirmed.filter(
    (c) => c.status === 'reviewer_added' && !c.confirmedWithClient
  ).length;
  const unclearCount = draft.unclear.length;
  const conflictCount = draft.missing.filter((m) => m.state === 'conflict').length;
  const openCount = draft.missing.filter((m) => m.state === 'not_specified').length;
  const resolvedCount = draft.missing.filter((m) => m.state === 'resolved').length;
  const needsReviewCount = draft.needsReview.length;

  // Transparent deterministic formula bounded 0–100
  const base = 100;
  const penalty =
    conflictCount * 22 +
    openCount * 11 +
    unclearCount * 6 +
    reviewerAddedCount * 4 +
    needsReviewCount * 5;
  const bonus = Math.min(12, resolvedCount * 4 + (excludedCount > 0 ? 3 : 0) + (confirmedCount >= 4 ? 3 : 0));

  const rawScore = draft.hasAnalyzed ? Math.max(8, Math.min(100, base - penalty + bonus)) : 0;
  const score = Math.round(rawScore);

  let label: ScopeReadinessResult['label'];
  let tone: ScopeReadinessResult['tone'];
  let summary: string;

  if (!draft.hasAnalyzed) {
    label = 'Needs clarification';
    tone = 'amber';
    summary = 'Generate a draft from the client request to calculate readiness.';
  } else if (conflictCount > 0) {
    label = 'Blocked by conflicts';
    tone = 'coral';
    summary = `Resolve ${conflictCount} ${conflictCount === 1 ? 'conflict' : 'conflicts'} before committing to dates or estimates.`;
  } else if (score >= 82 && openCount === 0 && unclearCount <= 1) {
    label = 'Ready to quote';
    tone = 'green';
    summary = 'Scope, exclusions, and expectations are sufficiently clear to draft a proposal.';
  } else if (score >= 52) {
    label = 'Needs clarification';
    tone = 'amber';
    summary = 'Core request is clear, but open decisions or vague terms should be confirmed first.';
  } else {
    label = 'High ambiguity';
    tone = 'coral';
    summary = 'Too many unstated requirements to price safely. Send the clarification questions first.';
  }

  const signals: ScopeReadinessResult['signals'] = [];

  if (conflictCount > 0) {
    signals.push({
      id: 'sig-conflict',
      severity: 'coral',
      title: `${conflictCount} conflicting ${conflictCount === 1 ? 'statement' : 'statements'}`,
      detail: 'Never pick silently between competing dates or contradictory feature requests.',
    });
  }

  if (openCount > 0) {
    signals.push({
      id: 'sig-open',
      severity: openCount >= 3 ? 'coral' : 'amber',
      title: `${openCount} missing ${openCount === 1 ? 'decision' : 'decisions'}`,
      detail: 'Unstated scope items frequently cause unplanned revisions later.',
    });
  }

  if (unclearCount > 0) {
    signals.push({
      id: 'sig-unclear',
      severity: 'amber',
      title: `${unclearCount} vague ${unclearCount === 1 ? 'phrase' : 'phrases'} flagged`,
      detail: 'Replace subjective wording with concrete examples or measurable criteria.',
    });
  }

  if (reviewerAddedCount > 0) {
    signals.push({
      id: 'sig-reviewer',
      severity: 'amber',
      title: `${reviewerAddedCount} reviewer-added ${reviewerAddedCount === 1 ? 'item' : 'items'} unconfirmed`,
      detail: 'Get written client confirmation before treating added items as agreed scope.',
    });
  }

  if (needsReviewCount > 0) {
    signals.push({
      id: 'sig-review',
      severity: 'amber',
      title: `${needsReviewCount} unmatched ${needsReviewCount === 1 ? 'statement' : 'statements'}`,
      detail: 'Review lines the rule-based engine placed in Needs review.',
    });
  }

  if (excludedCount > 0) {
    signals.push({
      id: 'sig-excluded',
      severity: 'green',
      title: `${excludedCount} explicit ${excludedCount === 1 ? 'exclusion' : 'exclusions'} captured`,
      detail: 'Documented exclusions protect both sides from scope drift.',
    });
  }

  if (conflictCount === 0 && openCount === 0 && unclearCount === 0 && confirmedCount > 0) {
    signals.push({
      id: 'sig-clean',
      severity: 'green',
      title: 'Zero open blockers remaining',
      detail: 'Ready to export and share for written client sign-off.',
    });
  }

  return {
    score,
    label,
    tone,
    summary,
    formulaNote: `100 − ${conflictCount}×22 conflicts − ${openCount}×11 open − ${unclearCount}×6 vague − ${reviewerAddedCount}×4 unconfirmed + ${bonus} clarity bonus`,
    confirmedCount,
    excludedCount,
    unclearCount,
    openCount,
    resolvedCount,
    conflictCount,
    reviewerAddedCount,
    signals,
  };
}
