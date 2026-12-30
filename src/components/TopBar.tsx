import { useState } from 'react';
import { Check, Command, History, Loader2, Moon, PanelLeft, Sun } from 'lucide-react';
import { ThemeMode } from '../storage/draftStorage';

interface TopBarProps {
  title: string;
  saveState: 'saving' | 'saved' | 'error';
  theme: ThemeMode;
  primaryLabel: string;
  primaryDisabled?: boolean;
  canSnapshot?: boolean;
  onPrimaryAction: () => void;
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
  onRenameTitle: (nextTitle: string) => void;
  onOpenCommandPalette: () => void;
  onOpenSnapshots: () => void;
}

export function TopBar({
  title,
  saveState,
  theme,
  primaryLabel,
  primaryDisabled = false,
  canSnapshot = false,
  onPrimaryAction,
  onToggleSidebar,
  onToggleTheme,
  onRenameTitle,
  onOpenCommandPalette,
  onOpenSnapshots,
}: TopBarProps) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);

  const commit = () => {
    const cleaned = draftTitle.trim();
    onRenameTitle(cleaned || 'Untitled brief');
    setEditing(false);
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200/90 bg-[#FAF9F6]/95 px-4 backdrop-blur-sm sm:px-6 dark:border-slate-800 dark:bg-[#0B1120]/95">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle drafts sidebar"
          className="shrink-0 rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {editing ? (
          <input
            type="text"
            value={draftTitle}
            autoFocus
            aria-label="Project title"
            onChange={(e) => setDraftTitle(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setDraftTitle(title);
                setEditing(false);
              }
            }}
            className="min-w-0 max-w-xs flex-1 rounded-md border border-indigo-500 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 outline-none dark:bg-[#131D31] dark:text-slate-50"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftTitle(title);
              setEditing(true);
            }}
            title="Click to rename project"
            className="truncate rounded-md px-1.5 py-1 text-left font-display text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-200/60 sm:text-[15px] dark:text-slate-50 dark:hover:bg-slate-800"
          >
            {title || 'Untitled brief'}
          </button>
        )}

        <span
          className="hidden shrink-0 items-center gap-1.5 text-xs text-slate-500 md:inline-flex dark:text-slate-400"
          aria-live="polite"
        >
          <span aria-hidden="true">·</span>
          {saveState === 'saving' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : saveState === 'error' ? (
            <span className="text-[#C94A38] dark:text-[#F48371]">Storage full</span>
          ) : (
            <>
              <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              Saved
            </>
          )}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Open command palette"
          title="Command palette (Ctrl/Cmd + K)"
          className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Command className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono text-[11px]">K</span>
        </button>

        {canSnapshot && (
          <button
            type="button"
            onClick={onOpenSnapshots}
            aria-label="Open version snapshots"
            title="Brief version snapshots"
            className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50"
          >
            <History className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onPrimaryAction}
          disabled={primaryDisabled}
          className="whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45 sm:px-4 sm:text-sm dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {primaryLabel}
        </button>
      </div>
    </header>
  );
}
