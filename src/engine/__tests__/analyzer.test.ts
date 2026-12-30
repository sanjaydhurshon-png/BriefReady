import { describe, expect, it, beforeEach } from 'vitest';
import { analyzeClientRequest, resetAnalyzerIdCounter } from '../analyzer';
import { SAMPLE_REQUESTS } from '../../data/samples';

function assertAllQuotesVerbatim(source: string, result: ReturnType<typeof analyzeClientRequest>) {
  for (const item of result.confirmed) {
    if (item.source) {
      expect(source.slice(item.source.start, item.source.end)).toBe(item.source.quote);
      expect(item.source.line).toBeGreaterThanOrEqual(1);
    }
  }
  for (const item of result.unclear) {
    expect(source.slice(item.source.start, item.source.end)).toBe(item.source.quote);
    expect(item.source.line).toBeGreaterThanOrEqual(1);
  }
  for (const item of result.missing) {
    if (item.source) {
      expect(source.slice(item.source.start, item.source.end)).toBe(item.source.quote);
    }
    if (item.conflictSources) {
      for (const cs of item.conflictSources) {
        expect(source.slice(cs.start, cs.end)).toBe(cs.quote);
      }
    }
  }
  for (const item of result.needsReview) {
    expect(source.slice(item.source.start, item.source.end)).toBe(item.source.quote);
  }
}

describe('analyzeClientRequest', () => {
  beforeEach(() => {
    resetAnalyzerIdCounter();
  });

  it('flags vague adjectives and keeps every quote verbatim', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'vague-website')!;
    const result = analyzeClientRequest(sample.text);

    assertAllQuotesVerbatim(sample.text, result);
    expect(result.unclear.some((u) => u.term.toLowerCase() === 'modern')).toBe(true);
    expect(result.unclear.some((u) => u.term.toLowerCase() === 'quickly')).toBe(true);
    expect(result.questions.length).toBeGreaterThan(0);
  });

  it('extracts pages, features, and explicit exclusions from detailed request', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'detailed-request')!;
    const result = analyzeClientRequest(sample.text);

    assertAllQuotesVerbatim(sample.text, result);
    expect(result.confirmed.some((c) => c.polarity === 'included')).toBe(true);
    expect(result.confirmed.some((c) => c.polarity === 'excluded')).toBe(true);
  });

  it('detects conflicting launch deadlines', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'conflicting-deadlines')!;
    const result = analyzeClientRequest(sample.text);

    assertAllQuotesVerbatim(sample.text, result);
    const conflicts = result.missing.filter((m) => m.state === 'conflict');
    expect(conflicts.length).toBeGreaterThan(0);
    expect(conflicts[0].conflictSources?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  it('keeps HTML or script-like text in needsReview as plain text', () => {
    const input = 'Please add <script>alert("xss")</script> to the landing page header.';
    const result = analyzeClientRequest(input);

    assertAllQuotesVerbatim(input, result);
    expect(result.needsReview.length).toBeGreaterThan(0);
  });

  it('handles blank input gracefully', () => {
    const result = analyzeClientRequest('   \n  ');
    expect(result.confirmed).toEqual([]);
    expect(result.unclear).toEqual([]);
    expect(result.missing).toEqual([]);
    expect(result.needsReview).toEqual([]);
    expect(result.deliverables).toEqual([]);
    expect(result.questions).toEqual([]);
  });
});
