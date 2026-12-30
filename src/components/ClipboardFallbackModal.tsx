import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ClipboardFallbackModalProps {
  open: boolean;
  title: string;
  text: string;
  onClose: () => void;
}

export function ClipboardFallbackModal({ open, title, text, onClose }: ClipboardFallbackModalProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const el = textareaRef.current;
    if (el) {
      el.focus();
      el.select();
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clipboard-fallback-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#131D31]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="clipboard-fallback-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              {title}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Automatic clipboard access was blocked by your browser. Select and copy the text below using Ctrl+C or Cmd+C.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manual copy dialog"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <textarea
          ref={textareaRef}
          readOnly
          value={text}
          aria-label="Selectable text to copy"
          className="mt-4 h-64 w-full resize-y rounded-md border border-[#E2E0D8] bg-[#F7F6F2] p-3 font-mono text-xs leading-relaxed text-[#14181F] dark:border-[#262C38] dark:bg-[#0E1116] dark:text-[#F1F3F5]"
          onFocus={(e) => e.currentTarget.select()}
        />

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              textareaRef.current?.focus();
              textareaRef.current?.select();
            }}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#1E40AF] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E3A8A] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
