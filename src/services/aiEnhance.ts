import {
  ClientQuestion,
  ConfirmedRequirement,
  MissingDecision,
  UnclearItem,
} from '../types/brief';
import { verifyQuoteAgainstSource } from '../utils/quoteVerifier';

export interface AiHealthStatus {
  available: boolean;
  model: string | null;
}

export interface AiEnhanceSuggestions {
  model: string;
  confirmed: ConfirmedRequirement[];
  unclear: UnclearItem[];
  missing: MissingDecision[];
  questions: ClientQuestion[];
  rejectedCount: number;
}

interface RawAiItem {
  text?: string;
  quote?: string;
  polarity?: 'included' | 'excluded';
  term?: string;
  suggestedQuestion?: string;
  topic?: string;
  state?: 'not_specified' | 'explicitly_excluded' | 'conflict';
  conflictQuotes?: string[];
}

interface RawAiResponse {
  model?: string;
  confirmed?: RawAiItem[];
  unclear?: RawAiItem[];
  missing?: RawAiItem[];
  questions?: Array<{ text?: string; quote?: string; origin?: 'unclear' | 'missing' | 'conflict' }>;
}

function makeAiId(prefix: string, idx: number): string {
  return `${prefix}_ai_${Date.now().toString(36)}_${idx}`;
}

const API_BASE = ((import.meta.env?.VITE_API_BASE_URL as string | undefined) || '').replace(/\/+$/, '');

export async function checkAiHealth(): Promise<AiHealthStatus> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, { method: 'GET' });
    if (!res.ok) return { available: false, model: null };
    const data = (await res.json()) as { aiAvailable?: boolean; model?: string | null };
    return {
      available: Boolean(data.aiAvailable),
      model: typeof data.model === 'string' ? data.model : null,
    };
  } catch {
    return { available: false, model: null };
  }
}

/**
 * Calls the optional Express Gemini endpoint and verifies EVERY returned quote
 * strictly against `originalRequest` on the client side as well.
 * Any AI item whose quote cannot be grounded verbatim is rejected.
 */
export async function requestAiEnhancement(originalRequest: string): Promise<AiEnhanceSuggestions> {
  const res = await fetch(`${API_BASE}/api/enhance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ originalRequest }),
  });

  if (!res.ok) {
    let message = 'AI enhancement is unavailable right now.';
    try {
      const errBody = (await res.json()) as { error?: string };
      if (typeof errBody.error === 'string' && errBody.error.trim().length > 0) {
        message = errBody.error;
      }
    } catch {
      // keep default error message
    }
    throw new Error(message);
  }

  const raw = (await res.json()) as RawAiResponse;
  let rejectedCount = 0;

  const confirmed: ConfirmedRequirement[] = [];
  (raw.confirmed ?? []).forEach((item, idx) => {
    const text = item.text?.trim();
    const span = verifyQuoteAgainstSource(originalRequest, item.quote);
    if (!text || !span) {
      rejectedCount += 1;
      return;
    }
    confirmed.push({
      id: makeAiId('conf', idx),
      category: 'confirmed',
      text,
      source: span,
      status: 'extracted',
      polarity: item.polarity === 'excluded' ? 'excluded' : 'included',
    });
  });

  const unclear: UnclearItem[] = [];
  (raw.unclear ?? []).forEach((item, idx) => {
    const term = item.term?.trim();
    const text = item.text?.trim();
    const span = verifyQuoteAgainstSource(originalRequest, item.quote);
    if (!term || !text || !span) {
      rejectedCount += 1;
      return;
    }
    unclear.push({
      id: makeAiId('unc', idx),
      category: 'unclear',
      term,
      text,
      suggestedQuestion: item.suggestedQuestion?.trim() || `Could you clarify what "${term}" means?`,
      source: span,
      status: 'needs_clarification',
    });
  });

  const missing: MissingDecision[] = [];
  (raw.missing ?? []).forEach((item, idx) => {
    const topic = item.topic?.trim();
    const text = item.text?.trim();
    if (!topic || !text) {
      rejectedCount += 1;
      return;
    }
    const state =
      item.state === 'conflict' || item.state === 'explicitly_excluded'
        ? item.state
        : 'not_specified';
    const verifiedConflicts = (item.conflictQuotes ?? [])
      .map((q) => verifyQuoteAgainstSource(originalRequest, q))
      .filter((s): s is NonNullable<typeof s> => s !== null);
    const primarySpan = verifyQuoteAgainstSource(originalRequest, item.quote);

    if (state === 'conflict' && verifiedConflicts.length < 2) {
      rejectedCount += 1;
      return;
    }

    missing.push({
      id: makeAiId('miss', idx),
      category: 'missing',
      topic,
      text,
      state,
      status: 'needs_clarification',
      source: primarySpan ?? verifiedConflicts[0] ?? null,
      conflictSources: verifiedConflicts.length > 0 ? verifiedConflicts : undefined,
    });
  });

  const questions: ClientQuestion[] = [];
  (raw.questions ?? []).forEach((item, idx) => {
    const text = item.text?.trim();
    if (!text) return;
    const span = item.quote ? verifyQuoteAgainstSource(originalRequest, item.quote) : null;
    questions.push({
      id: makeAiId('q', idx),
      category: 'question',
      text,
      origin:
        item.origin === 'conflict' || item.origin === 'missing' ? item.origin : 'unclear',
      source: span,
      status: 'needs_clarification',
    });
  });

  return {
    model: typeof raw.model === 'string' ? raw.model : 'gemini',
    confirmed,
    unclear,
    missing,
    questions,
    rejectedCount,
  };
}
