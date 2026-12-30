import { SourceSpan } from '../types/brief';

const MAX_QUOTE_CHARS = 2000;
const MAX_FLEX_TOKENS = 200;

function getLineNumber(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

/**
 * Verifies a candidate quote against the original client request.
 * Always returns the ACTUAL verbatim slice from `originalRequest` so the invariant
 * `originalRequest.slice(span.start, span.end) === span.quote` holds strictly.
 * Returns `null` if the quote cannot be grounded in the source text or exceeds safe bounds.
 */
export function verifyQuoteAgainstSource(
  originalRequest: string,
  candidateQuote: string | null | undefined,
  preferredStart?: number
): SourceSpan | null {
  if (!originalRequest || typeof candidateQuote !== 'string') return null;

  const trimmed = candidateQuote.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_QUOTE_CHARS) return null;

  // 1. Check preferred offset first if valid
  if (typeof preferredStart === 'number' && preferredStart >= 0) {
    const slice = originalRequest.slice(preferredStart, preferredStart + trimmed.length);
    if (slice === trimmed) {
      return {
        quote: slice,
        start: preferredStart,
        end: preferredStart + slice.length,
        line: getLineNumber(originalRequest, preferredStart),
      };
    }
  }

  // 2. Exact match
  const exactIdx = originalRequest.indexOf(trimmed);
  if (exactIdx !== -1) {
    return {
      quote: originalRequest.slice(exactIdx, exactIdx + trimmed.length),
      start: exactIdx,
      end: exactIdx + trimmed.length,
      line: getLineNumber(originalRequest, exactIdx),
    };
  }

  // 3. Case-insensitive exact length match (returns original casing)
  const lowerSource = originalRequest.toLowerCase();
  const lowerQuote = trimmed.toLowerCase();
  const ciIdx = lowerSource.indexOf(lowerQuote);
  if (ciIdx !== -1) {
    return {
      quote: originalRequest.slice(ciIdx, ciIdx + trimmed.length),
      start: ciIdx,
      end: ciIdx + trimmed.length,
      line: getLineNumber(originalRequest, ciIdx),
    };
  }

  // 4. Flexible whitespace match (bounded to prevent expensive dynamic regex backtracking)
  const rawTokens = trimmed.split(/\s+/).filter(Boolean);
  if (rawTokens.length === 0 || rawTokens.length > MAX_FLEX_TOKENS) return null;

  const escapedTokens = rawTokens.map((token) =>
    token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );

  try {
    const flexRegex = new RegExp(escapedTokens.join('\\s+'), 'i');
    const match = flexRegex.exec(originalRequest);
    if (match && match[0].length > 0 && match[0].length <= MAX_QUOTE_CHARS * 2) {
      const start = match.index;
      const end = start + match[0].length;
      return {
        quote: originalRequest.slice(start, end),
        start,
        end,
        line: getLineNumber(originalRequest, start),
      };
    }
  } catch {
    return null;
  }

  return null;
}
