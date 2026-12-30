import { describe, expect, it } from 'vitest';
import { verifyQuoteAgainstSource } from '../quoteVerifier';

describe('verifyQuoteAgainstSource', () => {
  const source = 'We need a 5-page marketing website.\nTarget launch date is November 15.';

  it('matches exact substrings with correct offsets and line number', () => {
    const span = verifyQuoteAgainstSource(source, 'Target launch date is November 15.');
    expect(span).not.toBeNull();
    expect(source.slice(span!.start, span!.end)).toBe(span!.quote);
    expect(span!.line).toBe(2);
  });

  it('matches case-insensitively while returning original casing', () => {
    const span = verifyQuoteAgainstSource(source, 'target launch date');
    expect(span).not.toBeNull();
    expect(span!.quote).toBe('Target launch date');
    expect(source.slice(span!.start, span!.end)).toBe('Target launch date');
  });

  it('matches across collapsed whitespace/newlines', () => {
    const span = verifyQuoteAgainstSource(source, 'website. Target launch');
    expect(span).not.toBeNull();
    expect(span!.quote).toBe('website.\nTarget launch');
    expect(source.slice(span!.start, span!.end)).toBe(span!.quote);
  });

  it('rejects fabricated quotes not present in source', () => {
    const span = verifyQuoteAgainstSource(source, 'Budget is $25,000 USD');
    expect(span).toBeNull();
  });

  it('rejects empty or blank quotes', () => {
    expect(verifyQuoteAgainstSource(source, '')).toBeNull();
    expect(verifyQuoteAgainstSource(source, '   ')).toBeNull();
  });
});
