export type ItemStatus =
  | 'extracted'
  | 'needs_clarification'
  | 'reviewer_added'
  | 'resolved';

export type ItemCategory =
  | 'confirmed'
  | 'unclear'
  | 'missing'
  | 'needs_review'
  | 'deliverable'
  | 'question';

export type RequirementPolarity = 'included' | 'excluded';

export interface SourceSpan {
  /** Exact substring from originalRequest: originalRequest.slice(start, end) === quote */
  quote: string;
  /** 0-based inclusive start character offset in originalRequest */
  start: number;
  /** 0-based exclusive end character offset in originalRequest */
  end: number;
  /** 1-based starting line number in originalRequest */
  line: number;
}

export interface ConfirmedRequirement {
  id: string;
  category: 'confirmed';
  text: string;
  source: SourceSpan | null;
  status: ItemStatus;
  polarity: RequirementPolarity;
  /** Reviewer confirmed a reviewer-added item with the client */
  confirmedWithClient?: boolean;
}

export interface UnclearItem {
  id: string;
  category: 'unclear';
  term: string;
  text: string;
  suggestedQuestion: string;
  source: SourceSpan;
  status: ItemStatus;
}

export type DecisionState =
  | 'not_specified'
  | 'explicitly_excluded'
  | 'conflict'
  | 'resolved';

export interface MissingDecision {
  id: string;
  category: 'missing';
  topic: string;
  text: string;
  state: DecisionState;
  status: ItemStatus;
  source: SourceSpan | null;
  /** Additional quotes when two statements conflict */
  conflictSources?: SourceSpan[];
  conflictOptions?: string[];
  /** Reviewer-recorded answer kept separate from original client wording */
  reviewerAnswer?: string;
}

export interface NeedsReviewItem {
  id: string;
  category: 'needs_review';
  text: string;
  reason: string;
  source: SourceSpan;
  status: ItemStatus;
}

export interface DeliverableItem {
  id: string;
  category: 'deliverable';
  text: string;
  group: 'stated' | 'proposed';
  checked: boolean;
  note?: string;
  source: SourceSpan | null;
  status: ItemStatus;
}

export interface ClientQuestion {
  id: string;
  category: 'question';
  text: string;
  origin: 'unclear' | 'missing' | 'conflict' | 'reviewer';
  source: SourceSpan | null;
  status: ItemStatus;
}

export interface ExportSectionPrefs {
  originalRequest: boolean;
  confirmed: boolean;
  unclear: boolean;
  missing: boolean;
  deliverables: boolean;
  questions: boolean;
}

export type WorkflowStep = 1 | 2 | 3;

export interface BriefDraft {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  /** Exact verbatim pasted client text */
  originalRequest: string;
  /** Snapshot of the text that the current generated sections were derived from */
  analyzedRequest: string;
  hasAnalyzed: boolean;
  /** True once the user manually edits any generated section after analysis */
  hasUserEdits: boolean;
  confirmed: ConfirmedRequirement[];
  unclear: UnclearItem[];
  missing: MissingDecision[];
  needsReview: NeedsReviewItem[];
  deliverables: DeliverableItem[];
  questions: ClientQuestion[];
  exportSections: ExportSectionPrefs;
  activeStep: WorkflowStep;
}

export interface AnalysisResult {
  confirmed: ConfirmedRequirement[];
  unclear: UnclearItem[];
  missing: MissingDecision[];
  needsReview: NeedsReviewItem[];
  deliverables: DeliverableItem[];
  questions: ClientQuestion[];
}
