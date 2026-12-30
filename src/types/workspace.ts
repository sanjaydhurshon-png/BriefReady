export interface BriefSnapshot {
  id: string;
  label: string;
  createdAt: string;
  readinessScore: number;
  confirmedCount: number;
  unclearCount: number;
  openDecisionsCount: number;
  conflictCount: number;
  data: {
    title: string;
    originalRequest: string;
    analyzedRequest: string;
    confirmed: import('./brief').ConfirmedRequirement[];
    unclear: import('./brief').UnclearItem[];
    missing: import('./brief').MissingDecision[];
    needsReview: import('./brief').NeedsReviewItem[];
    deliverables: import('./brief').DeliverableItem[];
    questions: import('./brief').ClientQuestion[];
  };
}

export interface LocalUserSession {
  id: string;
  name: string;
  email: string;
  provider: 'local' | 'google_pending';
  signedInAt: string;
  notificationEmail: string;
}
