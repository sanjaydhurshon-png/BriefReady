export interface ThreadMessage {
  id: string;
  sender: string;
  timestamp: string;
  body: string;
}

export function createEmptyThreadMessage(index: number): ThreadMessage {
  return {
    id: `msg_${Date.now().toString(36)}_${index}_${Math.random().toString(36).slice(2, 5)}`,
    sender: 'Client',
    timestamp: '',
    body: '',
  };
}

/**
 * Formats multiple pasted client messages into a single verbatim text block.
 * Each message preserves its exact line breaks so downstream source quotes
 * remain 100% verifiable with exact character offsets and line numbers.
 */
export function formatThreadMessages(messages: ThreadMessage[]): string {
  const nonEmpty = messages.filter((m) => m.body.trim().length > 0);
  if (nonEmpty.length === 0) return '';

  return nonEmpty
    .map((msg, idx) => {
      const sender = msg.sender.trim() || `Message ${idx + 1}`;
      const stamp = msg.timestamp.trim();
      const header = stamp ? `[${sender} · ${stamp}]` : `[${sender}]`;
      return `${header}\n${msg.body.trim()}`;
    })
    .join('\n\n');
}
