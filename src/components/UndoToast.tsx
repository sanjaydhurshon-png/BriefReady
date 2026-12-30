import { Check, RotateCcw, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface UndoToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function UndoToast({ toast, onDismiss }: UndoToastProps) {
  if (!toast) return null;

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-slate-700/80 bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg dark:border-slate-600 dark:bg-slate-100 dark:text-slate-900"
      role="status"
      aria-live="polite"
    >
      {!toast.onUndo && (
        <Check className="h-4 w-4 shrink-0 text-emerald-400 dark:text-emerald-700" aria-hidden="true" />
      )}
      <span className="flex-1 leading-snug">{toast.text}</span>
      {toast.onUndo && (
        <button
          type="button"
          onClick={() => {
            toast.onUndo?.();
            onDismiss();
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-white/25 dark:bg-slate-900/10 dark:text-slate-900 dark:hover:bg-slate-900/20"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {toast.undoLabel ?? 'Undo'}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white dark:text-slate-600 dark:hover:bg-slate-900/10 dark:hover:text-slate-900"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
