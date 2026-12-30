import { describe, expect, it, vi } from 'vitest';
import { verifyQuoteAgainstSource } from '../quoteVerifier';
import { formatBriefAsMarkdown } from '../exportBrief';
import { createEmptyDraft } from '../../storage/draftStorage';
import { handleFirestoreError, OperationType } from '../../firebase/errors';

describe('security hardening invariants', () => {
  it('rejects oversized quotes to prevent expensive regex matching', () => {
    const source = 'a '.repeat(3000);
    const oversized = 'a '.repeat(1200);
    expect(verifyQuoteAgainstSource(source, oversized)).toBeNull();
  });

  it('rejects excessive token counts in flexible quote matching', () => {
    const source = Array.from({ length: 260 }, (_, i) => `tok${i}`).join(' ');
    const query = Array.from({ length: 220 }, (_, i) => `tok${i}`).join('  ');
    expect(verifyQuoteAgainstSource(source, query)).toBeNull();
  });

  it('dynamically widens Markdown code fences to prevent breakout', () => {
    const request = 'Hello\n```markdown\nInjected heading\n```\nEnd';
    const draft = createEmptyDraft('Fence test', request);
    const md = formatBriefAsMarkdown(draft);
    expect(md).toContain('````text');
    expect(md).toContain('````\n');
  });

  it('strips raw PII and stack details from thrown Firestore error messages', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() =>
        handleFirestoreError(
          { code: 'permission-denied', message: 'secret@example.com leaked' },
          OperationType.UPDATE,
          'users/u1/briefs/b1'
        )
      ).toThrow(/Cloud sync update failed \(permission-denied\)/);

      expect(spy).toHaveBeenCalled();
      const logged = spy.mock.calls.flat().join(' ');
      expect(logged).not.toContain('secret@example.com');
    } finally {
      spy.mockRestore();
    }
  });
});

