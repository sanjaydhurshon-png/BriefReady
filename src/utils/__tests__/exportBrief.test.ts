import { describe, expect, it } from 'vitest';
import {
  formatBriefAsJson,
  formatBriefAsMarkdown,
  formatBriefAsText,
} from '../exportBrief';
import { createEmptyDraft } from '../../storage/draftStorage';

function makeSampleDraft() {
  const draft = createEmptyDraft('Northwind Launch', 'Build a modern site.\nNo blog needed.');
  draft.hasAnalyzed = true;
  draft.confirmed = [
    {
      id: 'c1',
      category: 'confirmed',
      text: 'Build a site',
      polarity: 'included',
      status: 'extracted',
      source: { quote: 'Build a modern site.', start: 0, end: 20, line: 1 },
    },
    {
      id: 'c2',
      category: 'confirmed',
      text: 'No blog required',
      polarity: 'excluded',
      status: 'extracted',
      source: { quote: 'No blog needed.', start: 21, end: 36, line: 2 },
    },
  ];
  draft.unclear = [
    {
      id: 'u1',
      category: 'unclear',
      term: 'modern',
      text: 'Visual direction is unspecified.',
      suggestedQuestion: 'Do you have brand guidelines?',
      status: 'needs_clarification',
      source: { quote: 'Build a modern site.', start: 0, end: 20, line: 1 },
    },
  ];
  draft.questions = [
    {
      id: 'q1',
      category: 'question',
      text: 'Do you have brand guidelines?',
      origin: 'unclear',
      status: 'needs_clarification',
      source: null,
    },
  ];
  return draft;
}

describe('exportBrief formatters', () => {
  it('formats plain text with included sections and excludes disabled ones', () => {
    const draft = makeSampleDraft();
    const full = formatBriefAsText(draft);
    expect(full).toContain('Northwind Launch');
    expect(full).toContain('CONFIRMED REQUIREMENTS');
    expect(full).toContain('[Excluded] No blog required');

    draft.exportSections.originalRequest = false;
    const filtered = formatBriefAsText(draft);
    expect(filtered).not.toContain('ORIGINAL CLIENT REQUEST');
  });

  it('formats valid Markdown with headings, quotes, and numbered questions', () => {
    const draft = makeSampleDraft();
    const md = formatBriefAsMarkdown(draft);
    expect(md).toContain('# Northwind Launch');
    expect(md).toContain('## Confirmed requirements');
    expect(md).toContain('> Line 1: "Build a modern site."');
    expect(md).toContain('1. Do you have brand guidelines?');
  });

  it('formats valid JSON respecting export section toggles', () => {
    const draft = makeSampleDraft();
    draft.exportSections.unclear = false;
    const parsed = JSON.parse(formatBriefAsJson(draft));
    expect(parsed.schemaVersion).toBe('1.0');
    expect(parsed.title).toBe('Northwind Launch');
    expect(parsed.confirmed).toHaveLength(2);
    expect(parsed.unclear).toBeUndefined();
  });
});
