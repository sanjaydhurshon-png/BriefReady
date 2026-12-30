import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Download, Info, Mail, Presentation, Printer } from 'lucide-react';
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
  onComposeEmail?: () => void;
  onOpenPresentation?: () => void;
}

const FORMAT_META: Record<ExportFormat, { label: string; short: string; ext: ExportFormat; mime: string }> = {
  txt: { label: 'Text file', short: 'Text', ext: 'txt', mime: 'text/plain;charset=utf-8' },
  md: { label: 'Formatted notes', short: 'Notes', ext: 'md', mime: 'text/markdown;charset=utf-8' },
  json: { label: 'Data file', short: 'Data', ext: 'json', mime: 'application/json;charset=utf-8' },
};

const SECTION_LABELS: Array<{ key: keyof ExportSectionPrefs; label: string; hint: string }> = [
  { key: 'originalRequest', label: 'Original client request', hint: 'Exact message you pasted' },
  { key: 'confirmed', label: 'Confirmed requirements', hint: 'Includes exact quotes & exclusions' },
  { key: 'unclear', label: 'Unclear wording', hint: 'Words that need clarification' },
  { key: 'missing', label: 'Open decisions & exclusions', hint: 'Conflicts, what is out, and your notes' },
  { key: 'deliverables', label: 'Planned deliverables', hint: 'Checklist with approval note' },
  { key: 'questions', label: 'Client questions', hint: 'Numbered list ready to send' },
];

export function ExportStep({
  draft,
  onToggleSection,
  onBackToReview,
  onCopyFullBrief,
  onComposeEmail,
  onOpenPresentation,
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
          <h1 className="text-2xl font-semibold tracking-tight text-[#14181F] sm:text-3xl dark:text-[#F1F3F5]">
            Preview and export brief
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Pick what to include, then copy, download, or save as a PDF.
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
        <div className="rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] p-5 lg:sticky lg:top-6 lg:col-span-4 dark:border-[#262C38] dark:bg-[#151922] no-print">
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
                {FORMAT_META[key].short}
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
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#1E40AF] dark:border-slate-600"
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
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1E40AF] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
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
              Download {FORMAT_META[format].short.toLowerCase()}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#E2E0D8] bg-[#F7F6F2] px-4 py-2 text-xs font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] dark:border-[#262C38] dark:bg-[#1C2230] dark:text-[#F1F3F5] dark:hover:bg-[#262C38]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>

            {(onComposeEmail || onOpenPresentation) && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                {onComposeEmail && (
                  <button
                    type="button"
                    onClick={onComposeEmail}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E2E0D8] bg-white px-2.5 py-2 text-xs font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] dark:border-[#262C38] dark:bg-[#151922] dark:text-[#F1F3F5] dark:hover:bg-[#1C2230]"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Draft email
                  </button>
                )}
                {onOpenPresentation && (
                  <button
                    type="button"
                    onClick={onOpenPresentation}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E2E0D8] bg-white px-2.5 py-2 text-xs font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] dark:border-[#262C38] dark:bg-[#151922] dark:text-[#F1F3F5] dark:hover:bg-[#1C2230]"
                  >
                    <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
                    Present
                  </button>
                )}
              </div>
            )}
          </div>

          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            If your browser blocks clipboard access, selectable plain text will open so you can copy manually.
          </p>
        </div>

        {/* Live preview */}
        <div className="overflow-hidden rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] lg:col-span-8 dark:border-[#262C38] dark:bg-[#151922]">
          <div className="flex items-center justify-between border-b border-[#E2E0D8] px-5 py-3 dark:border-[#262C38] no-print">
            <h2 className="text-sm font-semibold text-[#14181F] dark:text-[#F1F3F5]">
              Preview
            </h2>
          </div>
          <pre className="whitespace-pre-wrap break-words px-5 py-5 font-mono text-[13px] leading-relaxed text-[#14181F] dark:text-slate-200">
            {previewText}
          </pre>
        </div>
      </div>
    </div>
  );
}
