import { useState } from 'react';
import { Check, FileText, Lock, LogIn, LogOut, Mail, Pencil, Plus, Trash2, X } from 'lucide-react';
import { BriefDraft } from '../types/brief';
import { LocalUserSession } from '../types/workspace';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  drafts: BriefDraft[];
  activeDraftId: string | null;
  session: LocalUserSession | null;
  mobileOpen: boolean;
  collapsed: boolean;
  onCloseMobile: () => void;
  onNewBrief: () => void;
  onSelectDraft: (id: string) => void;
  onRenameDraft: (id: string, title: string) => void;
  onRequestDeleteDraft: (draft: BriefDraft) => void;
  onGoToCurrentBrief: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenLoginNotice: () => void;
}

function formatShortDate(iso: string): string {
  try {
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (diffMs < 60_000) return 'Just now';
    if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)}m ago`;
    if (diffMs < 86_400_000) return `${Math.floor(diffMs / 3_600_000)}h ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function Sidebar({
  drafts,
  activeDraftId,
  session,
  mobileOpen,
  collapsed,
  onCloseMobile,
  onNewBrief,
  onSelectDraft,
  onRenameDraft,
  onRequestDeleteDraft,
  onGoToCurrentBrief,
  onOpenAuth,
  onSignOut,
  onOpenLoginNotice,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const startRename = (draft: BriefDraft) => {
    setEditingId(draft.id);
    setEditValue(draft.title);
  };

  const commitRename = () => {
    if (editingId && editValue.trim()) {
      onRenameDraft(editingId, editValue.trim());
    }
    setEditingId(null);
    setEditValue('');
  };

  const recentDrafts = [...drafts].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const activeDraft = drafts.find((d) => d.id === activeDraftId) ?? null;

  const content = (
    <div className="flex h-full flex-col bg-[#F5F3EE] text-slate-800 dark:bg-[#0D1526] dark:text-slate-200">
      <div className="flex h-14 items-center justify-between border-b border-slate-200/90 px-4 dark:border-slate-800">
        <BrandMark />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3">
        <button
          type="button"
          onClick={() => {
            onNewBrief();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New brief
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Workspace drafts">
        {activeDraft && (
          <div className="mb-5">
            <p className="px-2 pb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              Current brief
            </p>
            <button
              type="button"
              onClick={() => {
                onGoToCurrentBrief();
                onCloseMobile();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg bg-white px-2.5 py-2 text-left text-sm font-medium text-slate-900 shadow-xs ring-1 ring-slate-200/90 transition-colors dark:bg-[#162036] dark:text-slate-50 dark:ring-slate-700/80"
            >
              <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span className="truncate">{activeDraft.title || 'Untitled brief'}</span>
            </button>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between px-2 pb-1.5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Recent drafts
            </p>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {recentDrafts.length}
            </span>
          </div>

          {recentDrafts.length === 0 ? (
            <div className="px-2 py-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              No saved drafts yet. Start a brief to save it on this device.
            </div>
          ) : (
            <ul className="space-y-0.5">
              {recentDrafts.map((draft) => {
                const isActive = draft.id === activeDraftId;
                const isEditing = editingId === draft.id;

                return (
                  <li key={draft.id} className="group relative">
                    {isEditing ? (
                      <div className="flex items-center gap-1 rounded-lg bg-white px-2 py-1.5 ring-1 ring-indigo-500 dark:bg-[#162036]">
                        <input
                          type="text"
                          value={editValue}
                          autoFocus
                          aria-label="Rename draft"
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename();
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={commitRename}
                          aria-label="Save draft name"
                          className="rounded p-1 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors ${
                          isActive
                            ? 'bg-slate-200/75 text-slate-950 dark:bg-slate-800/90 dark:text-slate-50'
                            : 'text-slate-700 hover:bg-slate-200/50 dark:text-slate-300 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDraft(draft.id);
                            onCloseMobile();
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate text-sm font-medium">
                            {draft.title || 'Untitled brief'}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                            {formatShortDate(draft.updatedAt)}
                            {draft.hasAnalyzed ? ` · ${draft.confirmed.length} confirmed` : ' · Draft'}
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => startRename(draft)}
                            aria-label={`Rename ${draft.title || 'Untitled brief'}`}
                            className="rounded p-1 text-slate-500 hover:bg-slate-300/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteDraft(draft)}
                            aria-label={`Delete ${draft.title || 'Untitled brief'}`}
                            className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-[#C94A38] dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-[#F48371]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </nav>

      {/* Account & privacy footer */}
      <div className="space-y-3 border-t border-slate-200/90 px-3 py-3 dark:border-slate-800">
        {session ? (
          <div className="rounded-lg bg-white/80 p-2.5 ring-1 ring-slate-200/80 dark:bg-[#131D31] dark:ring-slate-800">
            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
              {session.name}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {session.email}
            </p>
            <div className="mt-2 flex items-center gap-2 border-t border-slate-200/70 pt-2 text-[11px] dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onOpenLoginNotice();
                  onCloseMobile();
                }}
                className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline dark:text-indigo-300"
              >
                <Mail className="h-3 w-3" aria-hidden="true" />
                Login notice
              </button>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onCloseMobile();
                }}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#C94A38] dark:text-slate-400 dark:hover:text-[#F48371]"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onOpenAuth();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Sign in / Google login
          </button>
        )}

        <div className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          <Lock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          <p>
            {session
              ? 'Drafts sync privately to your Google account in Firestore.'
              : 'Guest drafts stay on this device and can be deleted anytime.'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-slate-200/90 transition-[width] duration-200 lg:block dark:border-slate-800 ${
          collapsed ? 'w-0 overflow-hidden border-r-0' : 'w-64'
        }`}
        aria-hidden={collapsed}
      >
        <div className="sticky top-0 h-screen w-64">{content}</div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Drafts sidebar"
        >
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 shadow-xl dark:border-slate-800">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
