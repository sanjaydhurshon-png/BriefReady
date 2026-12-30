import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Download, Info, Printer } from 'lucide-react';
import { BriefDraft, ExportSectionPrefs } from '../types/brief';
import {
  downloadFile,
  formatBriefAsJson,
  formatBriefAsMarkdown,
  formatBriefAsText,
} from '../utils/exportBrief';

type ExportFormat = 'txt' | 'md' | 'json';

interface ExportStepProps {
  draft: BriefDraft;
  onToggleSection: (key: keyof ExportSectionPrefs) => void;
  onBackToReview: () => void;
  onCopyFullBrief: (formatted: string) => Promise<boolean>;
}

const FORMAT_META: Record<ExportFormat, { label: string; ext: ExportFormat; mime: string }> = {
  txt: { label: 'Plain text', ext: 'txt', mime: 'text/plain;charset=utf-8' },
  md: { label: 'Markdown', ext: 'md', mime: 'text/markdown;charset=utf-8' },
  json: { label: 'JSON', ext: 'json', mime: 'application/json;charset=utf-8' },
};

const SECTION_LABELS: Array<{ key: keyof ExportSectionPrefs; label: string; hint: string }> = [
  { key: 'originalRequest', label: 'Original client request', hint: 'Verbatim message' },
  { key: 'confirmed', label: 'Confirmed requirements', hint: 'With source quotes & exclusions' },
  { key: 'unclear', label: 'Unclear wording', hint: 'Flagged vague phrases' },
  { key: 'missing', label: 'Unresolved & missing decisions', hint: 'Conflicts, exclusions, reviewer answers' },
  { key: 'deliverables', label: 'Proposed deliverables', hint: 'With approval caveat' },
  { key: 'questions', label: 'Client questions', hint: 'Numbered list' },
];

export function ExportStep({
  draft,
  onToggleSection,
  onBackToReview,
  onCopyFullBrief,
}: ExportStepProps) {
  const [copiedJustNow, setCopiedJustNow] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('txt');

  const previewText = useMemo(() => {
    if (format === 'md') return formatBriefAsMarkdown(draft);
    if (format === 'json') return formatBriefAsJson(draft);
    return formatBriefAsText(draft);
  }, [draft, format]);

  const handleCopy = async () => {
    const ok = await onCopyFullBrief(previewText);
    if (ok) {
      setCopiedJustNow(true);
      window.setTimeout(() => setCopiedJustNow(false), 2600);
    }
  };

  return (
    <div className="br-step-enter mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            03 — Copy and share
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            Preview and export brief
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Select sections and format, then copy, download as `.txt`, `.md`, or `.json`, or print to PDF.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToReview}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to review
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Controls sidebar */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-[#131D31] no-print">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Export format
          </h2>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {(['txt', 'md', 'json'] as ExportFormat[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFormat(key)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                  format === key
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                .{key}
              </button>
            ))}
          </div>

          <h2 className="mt-5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Sections to include
          </h2>
          <ul className="mt-3 space-y-2.5">
            {SECTION_LABELS.map(({ key, label, hint }) => (
              <li key={key}>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={draft.exportSections[key]}
                    onChange={() => onToggleSection(key)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-indigo-600 dark:border-slate-600"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                      {label}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {hint}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-2.5 border-t border-slate-200/80 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {copiedJustNow ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Copied to clipboard
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy {FORMAT_META[format].label.toLowerCase()}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                downloadFile(
                  draft.title || 'project-brief',
                  previewText,
                  FORMAT_META[format].ext,
                  FORMAT_META[format].mime
                )
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download .{FORMAT_META[format].ext}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print / Save PDF
            </button>
          </div>

          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            If your browser blocks clipboard access, selectable plain text will open so you can copy manually.
          </p>
        </div>

        {/* Live preview */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-8 dark:border-slate-800 dark:bg-[#131D31]">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3 dark:border-slate-800 no-print">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {FORMAT_META[format].label} preview
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {previewText.length.toLocaleString()} chars
            </span>
          </div>
          <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words px-5 py-5 font-mono text-[13px] leading-relaxed text-slate-800 dark:text-slate-200">
            {previewText}
          </pre>
        </div>
      </div>
    </div>
  );
}
