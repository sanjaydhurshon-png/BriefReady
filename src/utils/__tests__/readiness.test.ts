import { describe, expect, it } from 'vitest';
import { calculateScopeReadiness } from '../readiness';
import { createEmptyDraft } from '../../storage/draftStorage';

describe('calculateScopeReadiness', () => {
  it('returns score 0 before analysis', () => {
    const draft = createEmptyDraft();
    const result = calculateScopeReadiness(draft);
    expect(result.score).toBe(0);
    expect(result.label).toBe('Needs clarification');
  });

  it('marks draft as Blocked by conflicts when any conflict exists', () => {
    const draft = createEmptyDraft('Conflict brief', 'Launch June 5. Launch June 12.');
    draft.hasAnalyzed = true;
    draft.missing = [
      {
        id: 'm1',
        category: 'missing',
        topic: 'Launch date',
        text: 'Conflicting dates',
        state: 'conflict',
        status: 'needs_clarification',
        source: null,
      },
    ];
    const result = calculateScopeReadiness(draft);
    expect(result.label).toBe('Blocked by conflicts');
    expect(result.tone).toBe('coral');
    expect(result.conflictCount).toBe(1);
  });

  it('marks a clean brief with no conflicts/open decisions as Ready to quote', () => {
    const draft = createEmptyDraft('Clean brief', '5 pages. No login.');
    draft.hasAnalyzed = true;
    draft.confirmed = [
      { id: '1', category: 'confirmed', text: 'Home', polarity: 'included', status: 'extracted', source: null },
      { id: '2', category: 'confirmed', text: 'About', polarity: 'included', status: 'extracted', source: null },
      { id: '3', category: 'confirmed', text: 'Contact', polarity: 'included', status: 'extracted', source: null },
      { id: '4', category: 'confirmed', text: 'Pricing', polarity: 'included', status: 'extracted', source: null },
      { id: '5', category: 'confirmed', text: 'No login', polarity: 'excluded', status: 'extracted', source: null },
    ];
    const result = calculateScopeReadiness(draft);
    expect(result.label).toBe('Ready to quote');
    expect(result.tone).toBe('green');
    expect(result.score).toBeGreaterThanOrEqual(82);
  });
});
