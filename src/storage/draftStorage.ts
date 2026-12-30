import { BriefDraft, ExportSectionPrefs } from '../types/brief';

const DRAFTS_KEY = 'briefready.drafts.v1';
const ACTIVE_ID_KEY = 'briefready.activeDraftId.v1';
const THEME_KEY = 'briefready.theme.v1';
const WELCOMED_KEY = 'briefready.welcomed.v1';

export type ThemeMode = 'light' | 'dark';

export const DEFAULT_EXPORT_SECTIONS: ExportSectionPrefs = {
  originalRequest: true,
  confirmed: true,
  unclear: true,
  missing: true,
  deliverables: true,
  questions: true,
};

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyDraft(title = 'Untitled brief', initialRequest = ''): BriefDraft {
  const now = new Date().toISOString();
  return {
    id: createId('draft'),
    title,
    createdAt: now,
    updatedAt: now,
    originalRequest: initialRequest,
    analyzedRequest: '',
    hasAnalyzed: false,
    hasUserEdits: false,
    confirmed: [],
    unclear: [],
    missing: [],
    needsReview: [],
    deliverables: [],
    questions: [],
    exportSections: { ...DEFAULT_EXPORT_SECTIONS },
    activeStep: 1,
  };
}

function isValidDraft(value: unknown): value is BriefDraft {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.title === 'string' &&
    typeof obj.originalRequest === 'string' &&
    Array.isArray(obj.confirmed) &&
    Array.isArray(obj.unclear) &&
    Array.isArray(obj.missing) &&
    Array.isArray(obj.deliverables) &&
    Array.isArray(obj.questions)
  );
}

export function loadDrafts(): BriefDraft[] {
  try {
    const raw = window.localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidDraft)
      .map((d) => ({
        ...d,
        needsReview: Array.isArray(d.needsReview) ? d.needsReview : [],
        exportSections: { ...DEFAULT_EXPORT_SECTIONS, ...(d.exportSections ?? {}) },
        activeStep: d.activeStep === 2 || d.activeStep === 3 ? d.activeStep : 1,
        hasUserEdits: Boolean(d.hasUserEdits),
        hasAnalyzed: Boolean(d.hasAnalyzed),
        analyzedRequest: typeof d.analyzedRequest === 'string' ? d.analyzedRequest : '',
      }));
  } catch {
    return [];
  }
}

export function saveDrafts(drafts: BriefDraft[]): boolean {
  try {
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveDraftId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveDraftId(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_ID_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // Ignore storage errors silently
  }
}

export function loadTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Default to light
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors silently
  }
}

export function loadHasSeenWelcome(): boolean {
  try {
    return window.localStorage.getItem(WELCOMED_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveHasSeenWelcome(): void {
  try {
    window.localStorage.setItem(WELCOMED_KEY, '1');
  } catch {
    // Ignore storage errors silently
  }
}
