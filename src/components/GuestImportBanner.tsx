import { CloudUpload, X } from 'lucide-react';

interface GuestImportBannerProps {
  guestDraftCount: number;
  importing: boolean;
  onImport: () => void;
  onDismiss: () => void;
}

export function GuestImportBanner({
  guestDraftCount,
  importing,
  onImport,
  onDismiss,
}: GuestImportBannerProps) {
  if (guestDraftCount <= 0) return null;

  return (
    <div
      role="status"
      className="mx-auto mt-4 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-sm text-indigo-950 dark:border-indigo-800/70 dark:bg-indigo-950/40 dark:text-indigo-100"
    >
      <div className="flex items-start gap-2.5">
        <CloudUpload className="mt-0.5 h-4 w-4 shrink-0 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
        <span>
          You have{' '}
          <strong>
            {guestDraftCount} local guest {guestDraftCount === 1 ? 'draft' : 'drafts'}
          </strong>{' '}
          on this device. Import them into your cloud account? Your local copies stay untouched until you remove them.
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onImport}
          disabled={importing}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#1E40AF] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1E3A8A] disabled:opacity-50 dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
        >
          {importing ? 'Importing…' : `Import ${guestDraftCount} ${guestDraftCount === 1 ? 'draft' : 'drafts'}`}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          disabled={importing}
          aria-label="Dismiss local draft import prompt"
          className="inline-flex items-center rounded-lg p-1.5 text-indigo-700 hover:bg-indigo-100 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
