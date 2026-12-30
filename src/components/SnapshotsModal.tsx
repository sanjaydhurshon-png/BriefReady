import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { History, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { BriefSnapshot } from '../types/workspace';
import { ScopeReadinessResult } from '../utils/readiness';

interface SnapshotsModalProps {
  open: boolean;
  snapshots: BriefSnapshot[];
  currentReadiness: ScopeReadinessResult;
  onClose: () => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (snap: BriefSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
}

export function SnapshotsModal({
  open,
  snapshots,
  currentReadiness,
  onClose,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
}: SnapshotsModalProps) {
  const [label, setLabel] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSnapshot(label.trim() || `Snapshot ${snapshots.length + 1}`);
    setLabel('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="snapshots-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#131D31]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <History className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <div>
                  <h2 id="snapshots-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                    Brief version snapshots
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Save checkpoints before client calls and compare readiness changes over time.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close snapshots"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 flex gap-2">
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Checkpoint name (e.g., Before kickoff call)"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E293B] dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Save snapshot
              </button>
            </form>

            <div className="mt-4 max-h-80 overflow-y-auto">
              {snapshots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No snapshots saved yet. Save one above to track revisions.
                </div>
              ) : (
                <ul className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {snapshots.map((snap) => {
                    const delta = currentReadiness.score - snap.readinessScore;
                    return (
                      <li key={snap.id} className="flex items-center justify-between gap-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {snap.label}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                            Score {snap.readinessScore} · {snap.confirmedCount} confirmed · {snap.openDecisionsCount} open
                            {delta !== 0 ? ` · Now ${delta > 0 ? `+${delta}` : delta}` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRestoreSnapshot(snap)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSnapshot(snap.id)}
                            aria-label={`Delete snapshot ${snap.label}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#C94A38] dark:hover:bg-red-950/40 dark:hover:text-[#F48371]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
