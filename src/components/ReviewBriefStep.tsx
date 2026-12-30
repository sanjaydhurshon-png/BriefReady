import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GitCompareArrows,
  HelpCircle,
  Pencil,
  Plus,
  Quote,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  BriefDraft,
  ClientQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  MissingDecision,
  NeedsReviewItem,
  SourceSpan,
  UnclearItem,
} from '../types/brief';
import { SourceHighlightPane } from './SourceHighlightPane';
import { DeliverablesPanel } from './DeliverablesPanel';
import { QuestionsPanel } from './QuestionsPanel';
import { ReadinessPanel } from './ReadinessPanel';
import { AiEnhanceBanner } from './AiEnhanceBanner';
import { ScopeReadinessResult } from '../utils/readiness';
import { AiEnhanceSuggestions, AiHealthStatus } from '../services/aiEnhance';

interface ReviewBriefStepProps {
  draft: BriefDraft;
  readiness: ScopeReadinessResult;
  isOutOfDate: boolean;
  onEditRequest: () => void;
  onRequestReanalyse: () => void;
  onGoToExport: () => void;
  onComposeEmail: () => void;
  onOpenPresentation: () => void;
  aiHealth?: AiHealthStatus | null;
  onApplyAiSuggestions?: (suggestions: AiEnhanceSuggestions) => void;
  // Confirmed requirements
  onAddConfirmed: (text: string, polarity: 'included' | 'excluded') => void;
  onUpdateConfirmed: (id: string, text: string) => void;
  onRemoveConfirmed: (id: string) => void;
  onToggleConfirmedWithClient: (id: string) => void;
  // Unclear items
  onAddUnclear: (term: string, text: string, suggestedQuestion: string) => void;
  onUpdateUnclear: (id: string, patch: Partial<Pick<UnclearItem, 'term' | 'text' | 'suggestedQuestion'>>) => void;
  onRemoveUnclear: (id: string) => void;
  // Missing decisions
  onUpdateDecision: (id: string, patch: Partial<MissingDecision>) => void;
  onRemoveDecision: (id: string) => void;
  onAddDecision: (topic: string, text: string) => void;
  // Needs review
  onPromoteNeedsReview: (item: NeedsReviewItem) => void;
  onDismissNeedsReview: (id: string) => void;
  // Deliverables
  onToggleDeliverable: (id: string) => void;
  onUpdateDeliverable: (id: string, text: string) => void;
  onRemoveDeliverable: (id: string) => void;
  onAddDeliverable: (text: string, group: 'stated' | 'proposed') => void;
  // Questions
  onAddQuestion: (text: string) => void;
  onUpdateQuestion: (id: string, text: string) => void;
  onDeleteQuestion: (id: string) => void;
  onMoveQuestion: (id: string, direction: 'up' | 'down') => void;
  onCopyQuestions: () => void;
}

type SectionKey = 'confirmed' | 'unclear' | 'missing' | 'needsReview' | 'deliverables' | 'questions';

export function ReviewBriefStep({
  draft,
  readiness,
  isOutOfDate,
  onEditRequest,
  onRequestReanalyse,
  onGoToExport,
  onComposeEmail,
  onOpenPresentation,
  aiHealth,
  onApplyAiSuggestions,
  onAddConfirmed,
  onUpdateConfirmed,
  onRemoveConfirmed,
  onToggleConfirmedWithClient,
  onAddUnclear,
  onUpdateUnclear,
  onRemoveUnclear,
  onUpdateDecision,
  onRemoveDecision,
  onAddDecision,
  onPromoteNeedsReview,
  onDismissNeedsReview,
  onToggleDeliverable,
  onUpdateDeliverable,
  onRemoveDeliverable,
  onAddDeliverable,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onMoveQuestion,
  onCopyQuestions,
}: ReviewBriefStepProps) {
  const [mobilePane, setMobilePane] = useState<'brief' | 'source'>('brief');
  const [activeSpans, setActiveSpans] = useState<SourceSpan[]>([]);
  const [highlightTone, setHighlightTone] = useState<'green' | 'amber' | 'coral' | 'slate'>('slate');

  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    confirmed: true,
    unclear: true,
    missing: true,
    needsReview: false,
    deliverables: false,
    questions: true,
  });

  // Inline edit state for Confirmed
  const [editConfId, setEditConfId] = useState<string | null>(null);
  const [editConfText, setEditConfText] = useState('');
  const [newConfText, setNewConfText] = useState('');
  const [newConfPolarity, setNewConfPolarity] = useState<'included' | 'excluded'>('included');

  // Inline edit state for Unclear
  const [editUncId, setEditUncId] = useState<string | null>(null);
  const [editUncTerm, setEditUncTerm] = useState('');
  const [editUncText, setEditUncText] = useState('');
  const [editUncQ, setEditUncQ] = useState('');
  const [newUncTerm, setNewUncTerm] = useState('');
  const [newUncText, setNewUncText] = useState('');
  const [showAddUnclear, setShowAddUnclear] = useState(false);

  // Inline edit / resolve state for Missing Decisions
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');
  const [showAddDecision, setShowAddDecision] = useState(false);
  const [newDecTopic, setNewDecTopic] = useState('');
  const [newDecText, setNewDecText] = useState('');

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const highlightQuote = (spans: SourceSpan[], tone: 'green' | 'amber' | 'coral' | 'slate') => {
    const valid = spans.filter((s) => s.quote.length > 0);
    setActiveSpans(valid);
    setHighlightTone(tone);
    // On narrow mobile screens, jump briefly to source pane when user explicitly clicks "View quote"
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && valid.length > 0) {
      setMobilePane('source');
    }
  };

  // Derived summary counts directly from the actual brief state
  const confirmedCount = draft.confirmed.filter((c) => c.polarity === 'included').length;
  const unclearCount = draft.unclear.length;
  const openDecisionsCount = draft.missing.filter(
    (m) => m.state === 'not_specified' || m.state === 'conflict'
  ).length;
  const conflictCount = draft.missing.filter((m) => m.state === 'conflict').length;

  const renderSectionHeader = (
    key: SectionKey,
    letter: string,
    title: string,
    count: number,
    icon: React.ReactNode,
    toneClass: string,
    subtitle: string
  ) => {
    const isOpen = openSections[key];
    return (
      <button
        type="button"
        onClick={() => toggleSection(key)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className={`shrink-0 ${toneClass}`} aria-hidden="true">
            {icon}
          </span>
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900 dark:text-slate-50">
              <span>{letter ? `${letter}. ${title}` : title}</span>
              <span className="font-mono text-xs font-normal text-slate-500 tabular-nums dark:text-slate-400">
                {count}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>
        {isOpen ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        )}
      </button>
    );
  };

  return (
    <div className="br-step-enter mx-auto max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6">
      <ReadinessPanel
        readiness={readiness}
        onComposeEmail={onComposeEmail}
        onOpenPresentation={onOpenPresentation}
      />

      {onApplyAiSuggestions && aiHealth?.available && (
        <div className="mb-4">
          <AiEnhanceBanner
            originalRequest={draft.originalRequest}
            aiHealth={aiHealth}
            onApplySuggestions={onApplyAiSuggestions}
          />
        </div>
      )}

      {/* Surface conflicts immediately when present */}
      {conflictCount > 0 && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2.5 rounded-md border border-[#B83B28]/30 bg-[#FDF3F1] px-4 py-2.5 text-sm text-[#7F2418] dark:border-[#F28473]/30 dark:bg-[#2A1715] dark:text-[#F8C4BC]"
        >
          <GitCompareArrows className="h-4 w-4 shrink-0 text-[#B83B28] dark:text-[#F28473]" aria-hidden="true" />
          <span>
            <strong>
              {conflictCount} conflicting {conflictCount === 1 ? 'detail' : 'details'} found.
            </strong>{' '}
            Ask the client which applies before confirming dates or scope.
          </span>
        </div>
      )}

      {/* Out-of-date warning when original text changed */}
      {isOutOfDate && (
        <div
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300/80 bg-amber-50/75 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-100"
          role="status"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <span>
              This brief is out of date because the original request was edited. Your manual edits are preserved until you choose to reanalyse.
            </span>
          </div>
          <button
            type="button"
            onClick={onRequestReanalyse}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reanalyse
          </button>
        </div>
      )}

      {/* Mobile quick navigation between Original request & Brief */}
      <div className="mb-4 flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 lg:hidden dark:bg-slate-800" role="tablist" aria-label="Review panel switcher">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'brief'}
          onClick={() => setMobilePane('brief')}
          className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
            mobilePane === 'brief'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-[#131D31] dark:text-slate-50'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Editable brief
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'source'}
          onClick={() => setMobilePane('source')}
          className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
            mobilePane === 'source'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-[#131D31] dark:text-slate-50'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Original request
        </button>
      </div>

      {/* Split-screen desktop workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT: Original request verbatim */}
        <div
          className={`${
            mobilePane === 'source' ? 'block' : 'hidden'
          } lg:sticky lg:top-6 lg:col-span-5 lg:block lg:max-h-[calc(100dvh-10rem)] lg:overflow-hidden`}
        >
          <SourceHighlightPane
            originalRequest={draft.originalRequest}
            activeSpans={activeSpans}
            tone={highlightTone}
            onEditRequest={onEditRequest}
          />
        </div>

        {/* RIGHT: Editable 5-section brief (+ Needs review if triggered) */}
        <div className={`${mobilePane === 'brief' ? 'block' : 'hidden'} space-y-4 lg:col-span-7 lg:block`}>
          {/* A. Confirmed requirements */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131D31]">
            {renderSectionHeader(
              'confirmed',
              'A',
              'Confirmed requirements',
              draft.confirmed.length,
              <CheckCircle2 className="h-4.5 w-4.5" />,
              'text-emerald-700 dark:text-emerald-400',
              'Explicitly stated items with exact source quotes. Exclusions are marked separately.'
            )}

            {openSections.confirmed && (
              <div className="border-t border-slate-200/80 px-5 pb-5 pt-3 dark:border-slate-800">
                {draft.confirmed.length === 0 ? (
                  <p className="py-2 text-sm text-slate-500 dark:text-slate-400">
                    No explicit requirements extracted yet. Add one below if verified with the client.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {draft.confirmed.map((item: ConfirmedRequirement) => {
                      const isEditing = editConfId === item.id;
                      const isExcluded = item.polarity === 'excluded';
                      const isReviewerAdded = item.status === 'reviewer_added' && !item.confirmedWithClient;

                      return (
                        <li key={item.id} className="py-3.5 first:pt-1">
                          {isEditing ? (
                            <div className="flex items-start gap-2">
                              <textarea
                                value={editConfText}
                                rows={2}
                                autoFocus
                                aria-label="Edit requirement"
                                onChange={(e) => setEditConfText(e.target.value)}
                                className="min-w-0 flex-1 rounded-lg border border-indigo-500 bg-white px-3 py-2 text-sm text-slate-900 outline-none dark:bg-[#0B1120] dark:text-slate-100"
                              />
                              <div className="flex shrink-0 flex-col gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (editConfText.trim()) {
                                      onUpdateConfirmed(item.id, editConfText.trim());
                                    }
                                    setEditConfId(null);
                                  }}
                                  aria-label="Save requirement"
                                  className="rounded-md bg-emerald-700 p-1.5 text-white hover:bg-emerald-800"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditConfId(null)}
                                  aria-label="Cancel edit"
                                  className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                  {isExcluded ? (
                                    <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                      Explicitly excluded
                                    </span>
                                  ) : isReviewerAdded ? (
                                    <span className="inline-flex items-center gap-1 font-medium text-amber-800 dark:text-amber-300">
                                      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                      Added by reviewer
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-medium text-emerald-800 dark:text-emerald-400">
                                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                      {item.confirmedWithClient ? 'Confirmed with client' : 'Confirmed'}
                                    </span>
                                  )}
                                  {item.source && (
                                    <>
                                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                                      <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                        Line {item.source.line}
                                      </span>
                                    </>
                                  )}
                                </div>

                                <p className="mt-1 text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                                  {item.text}
                                </p>

                                {item.source?.quote && (
                                  <button
                                    type="button"
                                    onClick={() => highlightQuote([item.source!], 'green')}
                                    className="mt-1.5 inline-flex max-w-full items-start gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-600 transition-colors hover:bg-emerald-50 hover:text-emerald-950 dark:bg-[#0B1120]/80 dark:text-slate-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-100"
                                  >
                                    <Quote className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                                    <span className="line-clamp-2">&ldquo;{item.source.quote}&rdquo;</span>
                                  </button>
                                )}

                                {item.status === 'reviewer_added' && (
                                  <div className="mt-2">
                                    <button
                                      type="button"
                                      onClick={() => onToggleConfirmedWithClient(item.id)}
                                      className="text-xs font-medium text-indigo-700 underline-offset-4 hover:underline dark:text-indigo-300"
                                    >
                                      {item.confirmedWithClient
                                        ? 'Revert to "Added by reviewer"'
                                        : 'Mark confirmed with client'}
                                    </button>
                                  </div>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditConfId(item.id);
                                    setEditConfText(item.text);
                                  }}
                                  aria-label="Edit requirement"
                                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveConfirmed(item.id)}
                                  aria-label="Remove requirement"
                                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#C94A38] dark:hover:bg-red-950/40 dark:hover:text-[#F48371]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newConfText.trim()) return;
                    onAddConfirmed(newConfText.trim(), newConfPolarity);
                    setNewConfText('');
                  }}
                  className="mt-4 flex flex-col gap-2 border-t border-slate-200/80 pt-4 sm:flex-row dark:border-slate-800"
                >
                  <input
                    type="text"
                    value={newConfText}
                    onChange={(e) => setNewConfText(e.target.value)}
                    placeholder="Add a requirement (labeled 'Added by reviewer')…"
                    aria-label="Add requirement"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  <select
                    value={newConfPolarity}
                    onChange={(e) => setNewConfPolarity(e.target.value as 'included' | 'excluded')}
                    aria-label="Requirement type"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200"
                  >
                    <option value="included">Requirement</option>
                    <option value="excluded">Exclusion</option>
                  </select>
                  <button
                    type="submit"
                    disabled={!newConfText.trim()}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                </form>
              </div>
            )}
          </section>

          {/* B. Unclear wording */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131D31]">
            {renderSectionHeader(
              'unclear',
              'B',
              'Unclear wording',
              draft.unclear.length,
              <AlertTriangle className="h-4.5 w-4.5" />,
              'text-amber-700 dark:text-amber-400',
              'Vague phrases that should be clarified without guessing dates, styles, or targets.'
            )}

            {openSections.unclear && (
              <div className="border-t border-slate-200/80 px-5 pb-5 pt-3 dark:border-slate-800">
                {draft.unclear.length === 0 ? (
                  <p className="py-2 text-sm text-slate-500 dark:text-slate-400">
                    No vague terms were flagged automatically.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {draft.unclear.map((item: UnclearItem) => {
                      const isEditing = editUncId === item.id;

                      return (
                        <li key={item.id} className="py-3.5 first:pt-1">
                          {isEditing ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={editUncTerm}
                                onChange={(e) => setEditUncTerm(e.target.value)}
                                placeholder="Quoted phrase"
                                aria-label="Edit unclear phrase"
                                className="w-full rounded-lg border border-indigo-500 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none dark:bg-[#0B1120] dark:text-slate-100"
                              />
                              <input
                                type="text"
                                value={editUncText}
                                onChange={(e) => setEditUncText(e.target.value)}
                                placeholder="Why it is unclear"
                                aria-label="Edit explanation"
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                              />
                              <input
                                type="text"
                                value={editUncQ}
                                onChange={(e) => setEditUncQ(e.target.value)}
                                placeholder="Suggested clarification question"
                                aria-label="Edit clarification question"
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditUncId(null)}
                                  className="rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateUnclear(item.id, {
                                      term: editUncTerm.trim() || item.term,
                                      text: editUncText.trim() || item.text,
                                      suggestedQuestion: editUncQ.trim(),
                                    });
                                    setEditUncId(null);
                                  }}
                                  className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                  <span className="inline-flex items-center gap-1 font-medium text-amber-800 dark:text-amber-400">
                                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                    {item.status === 'reviewer_added' ? 'Added by reviewer' : 'Unclear'}
                                  </span>
                                  {item.source?.quote && (
                                    <>
                                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                                      <button
                                        type="button"
                                        onClick={() => highlightQuote([item.source], 'amber')}
                                        className="font-mono text-[11px] text-slate-500 underline-offset-2 hover:text-amber-800 hover:underline tabular-nums dark:text-slate-400 dark:hover:text-amber-300"
                                      >
                                        Line {item.source.line}
                                      </button>
                                    </>
                                  )}
                                </div>

                                <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                                  <button
                                    type="button"
                                    onClick={() => highlightQuote([item.source], 'amber')}
                                    className="font-semibold underline decoration-amber-400/80 decoration-2 underline-offset-2 hover:text-amber-900 dark:hover:text-amber-200"
                                  >
                                    &ldquo;{item.term}&rdquo;
                                  </button>
                                  <span className="text-slate-600 dark:text-slate-300"> — {item.text}</span>
                                </p>

                                {item.suggestedQuestion && (
                                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    Ask: {item.suggestedQuestion}
                                  </p>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditUncId(item.id);
                                    setEditUncTerm(item.term);
                                    setEditUncText(item.text);
                                    setEditUncQ(item.suggestedQuestion);
                                  }}
                                  aria-label="Edit unclear item"
                                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveUnclear(item.id)}
                                  aria-label="Remove unclear item"
                                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#C94A38] dark:hover:bg-red-950/40 dark:hover:text-[#F48371]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="mt-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                  {!showAddUnclear ? (
                    <button
                      type="button"
                      onClick={() => setShowAddUnclear(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline dark:text-indigo-300"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Flag another phrase
                    </button>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newUncTerm.trim()) return;
                        onAddUnclear(
                          newUncTerm.trim(),
                          newUncText.trim() || 'Needs clarification before quoting or building.',
                          `What specifically do you mean by "${newUncTerm.trim()}"?`
                        );
                        setNewUncTerm('');
                        setNewUncText('');
                        setShowAddUnclear(false);
                      }}
                      className="space-y-2"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={newUncTerm}
                          onChange={(e) => setNewUncTerm(e.target.value)}
                          placeholder="Phrase to flag"
                          aria-label="Phrase to flag"
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                        />
                        <input
                          type="text"
                          value={newUncText}
                          onChange={(e) => setNewUncText(e.target.value)}
                          placeholder="What is unclear?"
                          aria-label="Why the phrase is unclear"
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddUnclear(false)}
                          className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={!newUncTerm.trim()}
                          className="rounded-md bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 dark:bg-indigo-500"
                        >
                          Add phrase
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* C. Missing decisions */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131D31]">
            {renderSectionHeader(
              'missing',
              'C',
              'Missing decisions',
              draft.missing.length,
              <AlertCircle className="h-4.5 w-4.5" />,
              'text-[#C94A38] dark:text-[#F48371]',
              'Open scope questions, conflicts, and explicit exclusions. Reviewer answers stay separate from the original request.'
            )}

            {openSections.missing && (
              <div className="border-t border-slate-200/80 px-5 pb-5 pt-3 dark:border-slate-800">
                {draft.missing.length === 0 ? (
                  <p className="py-2 text-sm text-slate-500 dark:text-slate-400">
                    No open decisions recorded.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {draft.missing.map((item: MissingDecision) => {
                      const isResolving = resolvingId === item.id;
                      const isConflict = item.state === 'conflict';
                      const isExcluded = item.state === 'explicitly_excluded';
                      const isResolved = item.state === 'resolved';

                      return (
                        <li key={item.id} className="py-3.5 first:pt-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                {isConflict ? (
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#C94A38] dark:text-[#F48371]">
                                    <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                                    Conflict
                                  </span>
                                ) : isExcluded ? (
                                  <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                    Explicitly excluded
                                  </span>
                                ) : isResolved ? (
                                  <span className="inline-flex items-center gap-1 font-medium text-emerald-800 dark:text-emerald-400">
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Resolved
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-medium text-[#C94A38] dark:text-[#F48371]">
                                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    Not specified
                                  </span>
                                )}
                              </div>

                              <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {item.topic}
                              </h3>
                              <p className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                {item.text}
                              </p>

                              {/* Conflict quotes */}
                              {item.conflictSources && item.conflictSources.length > 0 && (
                                <div className="mt-2 space-y-1">
                                  {item.conflictSources.map((cs, i) => (
                                    <button
                                      key={i}
                                      type="button"
                                      onClick={() => highlightQuote(item.conflictSources!, 'coral')}
                                      className="flex w-full items-start gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-600 transition-colors hover:bg-[#FDF3F1] hover:text-[#7A2318] dark:bg-[#0B1120]/80 dark:text-slate-300 dark:hover:bg-[#3A1915]"
                                    >
                                      <Quote className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                                      <span>
                                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">L{cs.line}:</span>{' '}
                                        &ldquo;{cs.quote}&rdquo;
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}

                              {!item.conflictSources && item.source?.quote && (
                                <button
                                  type="button"
                                  onClick={() => highlightQuote([item.source!], 'coral')}
                                  className="mt-1.5 inline-flex max-w-full items-start gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-100 dark:bg-[#0B1120]/80 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                  <Quote className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                                  <span className="line-clamp-2">&ldquo;{item.source.quote}&rdquo;</span>
                                </button>
                              )}

                              {/* Separate reviewer-entered answer */}
                              {item.reviewerAnswer && !isResolving && (
                                <div className="mt-2 rounded-lg border border-emerald-200/80 bg-emerald-50/50 px-3 py-2 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/25">
                                  <span className="font-medium text-emerald-900 dark:text-emerald-300">
                                    Reviewer answer (separate from client request):
                                  </span>{' '}
                                  <span className="text-slate-800 dark:text-slate-100">
                                    {item.reviewerAnswer}
                                  </span>
                                </div>
                              )}

                              {isResolving ? (
                                <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-[#0B1120]">
                                  {item.conflictOptions && item.conflictOptions.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Client confirmed:
                                      </span>
                                      {item.conflictOptions.map((opt) => (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() => setAnswerDraft(`Confirmed with client: ${opt}`)}
                                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-500 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                                        >
                                          {opt}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  <textarea
                                    value={answerDraft}
                                    rows={2}
                                    autoFocus
                                    placeholder="Record the agreed answer (kept separate from the original client text)…"
                                    aria-label="Reviewer answer"
                                    onChange={(e) => setAnswerDraft(e.target.value)}
                                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-[#131D31] dark:text-slate-100"
                                  />
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setResolvingId(null);
                                        setAnswerDraft('');
                                      }}
                                      className="rounded-md px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!answerDraft.trim()}
                                      onClick={() => {
                                        onUpdateDecision(item.id, {
                                          state: 'resolved',
                                          status: 'resolved',
                                          reviewerAnswer: answerDraft.trim(),
                                        });
                                        setResolvingId(null);
                                        setAnswerDraft('');
                                      }}
                                      className="rounded-md bg-emerald-700 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-40"
                                    >
                                      Mark resolved
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                !isExcluded && (
                                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setResolvingId(item.id);
                                        setAnswerDraft(item.reviewerAnswer ?? '');
                                      }}
                                      className="font-medium text-indigo-700 underline-offset-4 hover:underline dark:text-indigo-300"
                                    >
                                      {isResolved ? 'Edit answer' : 'Mark resolved & record answer'}
                                    </button>
                                    {isResolved && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateDecision(item.id, {
                                            state: item.conflictOptions?.length ? 'conflict' : 'not_specified',
                                            status: 'needs_clarification',
                                          })
                                        }
                                        className="font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                                      >
                                        Reopen
                                      </button>
                                    )}
                                  </div>
                                )
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => onRemoveDecision(item.id)}
                              aria-label={`Remove ${item.topic}`}
                              className="shrink-0 rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#C94A38] dark:hover:bg-red-950/40 dark:hover:text-[#F48371]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="mt-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                  {!showAddDecision ? (
                    <button
                      type="button"
                      onClick={() => setShowAddDecision(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline dark:text-indigo-300"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add open decision
                    </button>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newDecTopic.trim()) return;
                        onAddDecision(
                          newDecTopic.trim(),
                          newDecText.trim() || 'Needs confirmation from the client.'
                        );
                        setNewDecTopic('');
                        setNewDecText('');
                        setShowAddDecision(false);
                      }}
                      className="space-y-2"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={newDecTopic}
                          onChange={(e) => setNewDecTopic(e.target.value)}
                          placeholder="Decision topic (e.g., Hosting)"
                          aria-label="Decision topic"
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                        />
                        <input
                          type="text"
                          value={newDecText}
                          onChange={(e) => setNewDecText(e.target.value)}
                          placeholder="What needs to be decided?"
                          aria-label="Decision detail"
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddDecision(false)}
                          className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={!newDecTopic.trim()}
                          className="rounded-md bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 dark:bg-indigo-500"
                        >
                          Add decision
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Needs review (only shown when the engine couldn't confidently classify statements) */}
          {draft.needsReview.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131D31]">
              {renderSectionHeader(
                'needsReview',
                '',
                'Needs review',
                draft.needsReview.length,
                <HelpCircle className="h-4.5 w-4.5" />,
                'text-slate-600 dark:text-slate-300',
                'Lines that were not clear enough to sort automatically. Review them yourself so nothing is missed.'
              )}
              {openSections.needsReview && (
                <div className="border-t border-slate-200/80 px-5 pb-4 pt-3 dark:border-slate-800">
                  <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {draft.needsReview.map((item) => (
                      <li key={item.id} className="py-3 first:pt-1">
                        <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          Line {item.source.line}
                        </p>
                        <p className="mt-1 break-words text-sm text-slate-900 dark:text-slate-100">
                          {item.text}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {item.reason}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => highlightQuote([item.source], 'slate')}
                            className="font-medium text-slate-600 hover:text-slate-900 hover:underline dark:text-slate-300"
                          >
                            Locate quote
                          </button>
                          <button
                            type="button"
                            onClick={() => onPromoteNeedsReview(item)}
                            className="font-medium text-indigo-700 hover:underline dark:text-indigo-300"
                          >
                            Move to confirmed (as reviewer-added)
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissNeedsReview(item.id)}
                            className="font-medium text-slate-500 hover:text-[#C94A38] dark:text-slate-400 dark:hover:text-[#F48371]"
                          >
                            Dismiss
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* D. Proposed deliverables */}
          <section className="overflow-hidden rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] dark:border-[#262C38] dark:bg-[#151922]">
            {renderSectionHeader(
              'deliverables',
              'D',
              'Planned deliverables',
              draft.deliverables.length,
              <CheckCircle2 className="h-4.5 w-4.5" />,
              'text-[#1E40AF] dark:text-[#60A5FA]',
              'Checklist built from the message, with extra suggestions kept separate.'
            )}
            {openSections.deliverables && (
              <div className="border-t border-[#E2E0D8] px-5 pb-5 pt-4 dark:border-[#262C38]">
                <DeliverablesPanel
                  items={draft.deliverables}
                  onToggle={onToggleDeliverable}
                  onUpdate={onUpdateDeliverable}
                  onRemove={onRemoveDeliverable}
                  onAdd={onAddDeliverable}
                />
              </div>
            )}
          </section>

          {/* E. Client questions */}
          <section className="overflow-hidden rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] dark:border-[#262C38] dark:bg-[#151922]">
            {renderSectionHeader(
              'questions',
              'E',
              'Client questions',
              draft.questions.length,
              <HelpCircle className="h-4.5 w-4.5" />,
              'text-slate-700 dark:text-slate-300',
              'Ready-to-send list of questions for the client.'
            )}
            {openSections.questions && (
              <div className="border-t border-[#E2E0D8] px-5 pb-5 pt-4 dark:border-[#262C38]">
                <QuestionsPanel
                  questions={draft.questions}
                  onAdd={onAddQuestion}
                  onUpdate={onUpdateQuestion}
                  onDelete={onDeleteQuestion}
                  onMove={onMoveQuestion}
                  onCopyQuestions={onCopyQuestions}
                />
              </div>
            )}
          </section>

          {/* Final review and next-step bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] px-5 py-4 dark:border-[#262C38] dark:bg-[#151922]">
            <div className="text-sm">
              <p className="font-semibold text-[#14181F] dark:text-[#F1F3F5]">
                {readiness.conflictCount > 0
                  ? `${readiness.conflictCount} conflicting ${readiness.conflictCount === 1 ? 'detail needs' : 'details need'} confirmation`
                  : readiness.label}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                When you are happy with this brief, move on to copy, download, or save a PDF.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onComposeEmail}
                className="rounded-md border border-[#E2E0D8] bg-[#F7F6F2] px-3.5 py-2 text-xs font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] dark:border-[#262C38] dark:bg-[#1C2230] dark:text-[#F1F3F5] dark:hover:bg-[#262C38]"
              >
                Draft email
              </button>
              <button
                type="button"
                onClick={onGoToExport}
                className="rounded-md bg-[#1E40AF] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
              >
                Continue to export
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
