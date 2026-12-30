import { describe, expect, it } from 'vitest';
import { formatThreadMessages } from '../threadFormatter';

describe('formatThreadMessages', () => {
  it('combines non-empty messages with sender and timestamp headers', () => {
    const formatted = formatThreadMessages([
      { id: '1', sender: 'Maya', timestamp: 'Mon 9:10am', body: 'Need a 5-page site.' },
      { id: '2', sender: 'Client', timestamp: '', body: '   ' },
      { id: '3', sender: 'Maya', timestamp: '', body: 'No blog needed.' },
    ]);
    expect(formatted).toBe('[Maya · Mon 9:10am]\nNeed a 5-page site.\n\n[Maya]\nNo blog needed.');
  });

  it('returns empty string when all messages are blank', () => {
    expect(formatThreadMessages([{ id: '1', sender: 'Client', timestamp: '', body: '' }])).toBe('');
  });
});
