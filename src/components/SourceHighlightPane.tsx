import { useEffect, useMemo, useRef } from 'react';
import { FileEdit } from 'lucide-react';
import { SourceSpan } from '../types/brief';

interface SourceHighlightPaneProps {
  originalRequest: string;
  activeSpans: SourceSpan[];
  tone?: 'green' | 'amber' | 'coral' | 'slate';
  onEditRequest: () => void;
}

interface TextRun {
  text: string;
  highlighted: boolean;
  isFirstHighlight: boolean;
}

function buildHighlightedRuns(text: string, spans: SourceSpan[]): TextRun[] {
  const valid = spans
    .filter(
      (s) =>
        s.start >= 0 &&
        s.end > s.start &&
        s.end <= text.length &&
        text.slice(s.start, s.end) === s.quote
    )
    .sort((a, b) => a.start - b.start);

  if (valid.length === 0) {
    return [{ text, highlighted: false, isFirstHighlight: false }];
  }

  // Merge overlapping spans cleanly
  const merged: Array<{ start: number; end: number }> = [];
  for (const s of valid) {
    const prev = merged[merged.length - 1];
    if (!prev || s.start > prev.end) {
      merged.push({ start: s.start, end: s.end });
    } else if (s.end > prev.end) {
      prev.end = s.end;
    }
  }

  const runs: TextRun[] = [];
  let cursor = 0;
  merged.forEach((m, idx) => {
    if (m.start > cursor) {
      runs.push({ text: text.slice(cursor, m.start), highlighted: false, isFirstHighlight: false });
    }
    runs.push({ text: text.slice(m.start, m.end), highlighted: true, isFirstHighlight: idx === 0 });
    cursor = m.end;
  });
  if (cursor < text.length) {
    runs.push({ text: text.slice(cursor), highlighted: false, isFirstHighlight: false });
  }
  return runs;
}

const MARK_STYLES = {
  green: 'bg-emerald-100 text-emerald-950 ring-1 ring-emerald-400/70 dark:bg-emerald-900/50 dark:text-emerald-50 dark:ring-emerald-500/60',
  amber: 'bg-amber-100 text-amber-950 ring-1 ring-amber-400/80 dark:bg-amber-900/50 dark:text-amber-50 dark:ring-amber-500/60',
  coral: 'bg-[#FDE6E2] text-[#7A2318] ring-1 ring-[#E07A6A]/80 dark:bg-[#4A1D17] dark:text-[#FFE4DE] dark:ring-[#F48371]/60',
  slate: 'bg-indigo-100 text-indigo-950 ring-1 ring-indigo-400/70 dark:bg-indigo-900/50 dark:text-indigo-50 dark:ring-indigo-400/60',
};

export function SourceHighlightPane({
  originalRequest,
  activeSpans,
  tone = 'slate',
  onEditRequest,
}: SourceHighlightPaneProps) {
  const firstMarkRef = useRef<HTMLElement | null>(null);

  const runs = useMemo(
    () => buildHighlightedRuns(originalRequest, activeSpans),
    [originalRequest, activeSpans]
  );

  useEffect(() => {
    if (activeSpans.length > 0 && firstMarkRef.current) {
      firstMarkRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeSpans]);

  const lines = originalRequest.split('\n');

  return (
    <div className="flex h-full flex-col rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] dark:border-[#262C38] dark:bg-[#151922]">
      <div className="flex items-center justify-between gap-3 border-b border-[#E2E0D8] px-4 py-3 dark:border-[#262C38]">
        <div>
          <h2 className="text-sm font-semibold text-[#14181F] dark:text-[#F1F3F5]">
            Original client request
          </h2>
          <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Original message · {lines.length} {lines.length === 1 ? 'line' : 'lines'}
          </p>
        </div>
        <button
          type="button"
          onClick={onEditRequest}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
          Edit text
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="max-w-[65ch] whitespace-pre-wrap break-words font-sans text-[15px] leading-[1.75] text-[#14181F] dark:text-slate-200">
          {runs.map((run, idx) =>
            run.highlighted ? (
              <mark
                key={idx}
                ref={run.isFirstHighlight ? firstMarkRef : null}
                className={`rounded-[4px] px-0.5 transition-colors ${MARK_STYLES[tone]}`}
              >
                {run.text}
              </mark>
            ) : (
              <span key={idx}>{run.text}</span>
            )
          )}
        </div>
      </div>

      <div className="border-t border-[#E2E0D8] px-4 py-2.5 text-xs text-slate-500 dark:border-[#262C38] dark:text-slate-400">
        {activeSpans.length > 0 ? (
          <span>
            Highlighting exact quote from line {activeSpans[0].line}
            {activeSpans.length > 1 ? ` (+${activeSpans.length - 1} related)` : ''}.
          </span>
        ) : (
          <span>Select any quoted item on the right to locate it here.</span>
        )}
      </div>
    </div>
  );
}
