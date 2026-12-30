import { BriefDraft, ClientQuestion } from '../types/brief';

export function formatBriefAsText(draft: BriefDraft): string {
  const { exportSections: inc } = draft;
  const lines: string[] = [];

  lines.push(draft.title || 'Project Brief');
  lines.push('='.repeat(Math.max(12, (draft.title || 'Project Brief').length)));
  lines.push('Please review before sharing.');
  lines.push('');

  if (inc.originalRequest && draft.originalRequest.trim().length > 0) {
    lines.push('ORIGINAL CLIENT REQUEST');
    lines.push('-----------------------');
    lines.push(draft.originalRequest);
    lines.push('');
  }

  if (inc.confirmed && draft.confirmed.length > 0) {
    lines.push('CONFIRMED REQUIREMENTS');
    lines.push('----------------------');
    draft.confirmed.forEach((item) => {
      const prefix = item.polarity === 'excluded' ? '[Excluded]' : '[Confirmed]';
      const tag =
        item.status === 'reviewer_added' && !item.confirmedWithClient
          ? ' (Added — confirm with client)'
          : '';
      lines.push(`- ${prefix} ${item.text}${tag}`);
      if (item.source?.quote) {
        lines.push(`  Source (line ${item.source.line}): "${item.source.quote}"`);
      }
    });
    lines.push('');
  }

  if (inc.unclear && draft.unclear.length > 0) {
    lines.push('UNCLEAR WORDING');
    lines.push('---------------');
    draft.unclear.forEach((item) => {
      lines.push(`- "${item.term}" — ${item.text}`);
      if (item.source?.quote) {
        lines.push(`  Source (line ${item.source.line}): "${item.source.quote}"`);
      }
      if (item.suggestedQuestion) {
        lines.push(`  Clarify: ${item.suggestedQuestion}`);
      }
    });
    lines.push('');
  }

  if (inc.missing && draft.missing.length > 0) {
    lines.push('OPEN DECISIONS & CONFLICTS');
    lines.push('--------------------------');
    draft.missing.forEach((item) => {
      const label =
        item.state === 'conflict'
          ? '[Conflict]'
          : item.state === 'explicitly_excluded'
          ? '[Explicitly excluded]'
          : item.state === 'resolved'
          ? '[Resolved]'
          : '[Not specified]';
      lines.push(`- ${label} ${item.topic}: ${item.text}`);
      if (item.conflictSources && item.conflictSources.length > 0) {
        item.conflictSources.forEach((cs) => {
          lines.push(`  Source (line ${cs.line}): "${cs.quote}"`);
        });
      } else if (item.source?.quote) {
        lines.push(`  Source (line ${item.source.line}): "${item.source.quote}"`);
      }
      if (item.reviewerAnswer) {
        lines.push(`  Note: ${item.reviewerAnswer}`);
      }
    });
    lines.push('');
  }

  if (inc.deliverables && draft.deliverables.length > 0) {
    lines.push('PLANNED DELIVERABLES');
    lines.push('--------------------');
    const stated = draft.deliverables.filter((d) => d.group === 'stated');
    const proposed = draft.deliverables.filter((d) => d.group === 'proposed');

    stated.forEach((d) => {
      lines.push(`- [${d.checked ? 'x' : ' '}] ${d.text}`);
    });
    if (proposed.length > 0) {
      if (stated.length > 0) lines.push('');
      lines.push('Proposed — needs client approval:');
      proposed.forEach((d) => {
        lines.push(`- [${d.checked ? 'x' : ' '}] ${d.text}`);
      });
    }
    lines.push('');
  }

  if (inc.questions && draft.questions.length > 0) {
    lines.push('CLIENT QUESTIONS');
    lines.push('----------------');
    draft.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.text}`);
    });
    lines.push('');
  }

  return lines.join('\n').trimEnd() + '\n';
}

export function formatBriefAsMarkdown(draft: BriefDraft): string {
  const { exportSections: inc } = draft;
  const lines: string[] = [];

  lines.push(`# ${draft.title || 'Project Brief'}`);
  lines.push('');
  lines.push('> Please review before sharing.');
  lines.push('');

  if (inc.originalRequest && draft.originalRequest.trim().length > 0) {
    const content = draft.originalRequest;
    // Dynamic fence length prevents embedded backtick runs from breaking out of the code block
    const backtickRuns = content.match(/`+/g);
    const maxRun = backtickRuns ? Math.max(...backtickRuns.map((r) => r.length)) : 0;
    const fence = '`'.repeat(Math.max(3, maxRun + 1));
    lines.push('## Original client request');
    lines.push('');
    lines.push(`${fence}text`);
    lines.push(content);
    lines.push(fence);
    lines.push('');
  }

  if (inc.confirmed && draft.confirmed.length > 0) {
    lines.push('## Confirmed requirements');
    lines.push('');
    draft.confirmed.forEach((item) => {
      const badge = item.polarity === 'excluded' ? '**[Excluded]**' : '**[Confirmed]**';
      const tag =
        item.status === 'reviewer_added' && !item.confirmedWithClient
          ? ' _(Added — confirm with client)_'
          : '';
      lines.push(`- ${badge} ${item.text}${tag}`);
      if (item.source?.quote) {
        lines.push(`  > Line ${item.source.line}: "${item.source.quote}"`);
      }
    });
    lines.push('');
  }

  if (inc.unclear && draft.unclear.length > 0) {
    lines.push('## Unclear wording');
    lines.push('');
    draft.unclear.forEach((item) => {
      lines.push(`- **"${item.term}"** — ${item.text}`);
      if (item.source?.quote) {
        lines.push(`  > Line ${item.source.line}: "${item.source.quote}"`);
      }
      if (item.suggestedQuestion) {
        lines.push(`  - _Clarify:_ ${item.suggestedQuestion}`);
      }
    });
    lines.push('');
  }

  if (inc.missing && draft.missing.length > 0) {
    lines.push('## Open decisions & conflicts');
    lines.push('');
    draft.missing.forEach((item) => {
      const badge =
        item.state === 'conflict'
          ? '**[Conflict]**'
          : item.state === 'explicitly_excluded'
          ? '**[Explicitly excluded]**'
          : item.state === 'resolved'
          ? '**[Resolved]**'
          : '**[Not specified]**';
      lines.push(`- ${badge} **${item.topic}:** ${item.text}`);
      if (item.conflictSources && item.conflictSources.length > 0) {
        item.conflictSources.forEach((cs) => {
          lines.push(`  > Line ${cs.line}: "${cs.quote}"`);
        });
      } else if (item.source?.quote) {
        lines.push(`  > Line ${item.source.line}: "${item.source.quote}"`);
      }
      if (item.reviewerAnswer) {
        lines.push(`  - _Note:_ ${item.reviewerAnswer}`);
      }
    });
    lines.push('');
  }

  if (inc.deliverables && draft.deliverables.length > 0) {
    lines.push('## Planned deliverables');
    lines.push('');
    const stated = draft.deliverables.filter((d) => d.group === 'stated');
    const proposed = draft.deliverables.filter((d) => d.group === 'proposed');

    stated.forEach((d) => {
      lines.push(`- [${d.checked ? 'x' : ' '}] ${d.text}`);
    });
    if (proposed.length > 0) {
      if (stated.length > 0) lines.push('');
      lines.push('### Proposed — needs client approval');
      lines.push('');
      proposed.forEach((d) => {
        lines.push(`- [${d.checked ? 'x' : ' '}] ${d.text}`);
      });
    }
    lines.push('');
  }

  if (inc.questions && draft.questions.length > 0) {
    lines.push('## Client questions');
    lines.push('');
    draft.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.text}`);
    });
    lines.push('');
  }

  return lines.join('\n').trimEnd() + '\n';
}

export function formatBriefAsJson(draft: BriefDraft): string {
  const { exportSections: inc } = draft;
  const payload: Record<string, unknown> = {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    title: draft.title || 'Project Brief',
    updatedAt: draft.updatedAt,
    hasAnalyzed: draft.hasAnalyzed,
    hasUserEdits: draft.hasUserEdits,
  };

  if (inc.originalRequest) payload.originalRequest = draft.originalRequest;
  if (inc.confirmed) payload.confirmed = draft.confirmed;
  if (inc.unclear) payload.unclear = draft.unclear;
  if (inc.missing) payload.missing = draft.missing;
  if (inc.deliverables) payload.deliverables = draft.deliverables;
  if (inc.questions) payload.questions = draft.questions;

  return JSON.stringify(payload, null, 2) + '\n';
}

export function formatQuestionsAsText(questions: ClientQuestion[]): string {
  if (questions.length === 0) return '';
  return questions.map((q, idx) => `${idx + 1}. ${q.text}`).join('\n');
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy execCommand attempt
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadFile(
  filename: string,
  content: string,
  extension: 'txt' | 'md' | 'json',
  mimeType: string
): void {
  const safeName = filename
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project-brief';
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.${extension}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(filename: string, content: string): void {
  downloadFile(filename, content, 'txt', 'text/plain;charset=utf-8');
}
