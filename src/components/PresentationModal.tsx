import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  GitCompareArrows,
  X,
} from 'lucide-react';
import { BriefDraft } from '../types/brief';
import { ScopeReadinessResult } from '../utils/readiness';

interface PresentationModalProps {
  open: boolean;
  draft: BriefDraft;
  readiness: ScopeReadinessResult;
  onClose: () => void;
}

const SLIDES = ['Overview', 'Confirmed & Excluded', 'Risks & Clarifications', 'Deliverables', 'Client Questions'];

export function PresentationModal({ open, draft, readiness, onClose }: PresentationModalProps) {
  const [slide, setSlide] = useState(0);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    if (!open) return;
    setSlide(0);
  }, [open]);

  const go = (next: number) => {
    if (next < 0 || next >= SLIDES.length) return;
    setDir(next > slide ? 1 : -1);
    setSlide(next);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(slide + 1);
      if (e.key === 'ArrowLeft') go(slide - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col bg-[#0E1116] text-[#F1F3F5]"
          role="dialog"
          aria-modal="true"
          aria-label="Brief presentation mode"
        >
          {/* Top chrome */}
          <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-white">
                {draft.title || 'Project brief'}
              </p>
              <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                Slide {slide + 1} of {SLIDES.length} · {SLIDES[slide]}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit presentation mode"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Exit
            </button>
          </div>

          {/* Animated slide stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-y-auto px-6 py-10">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={slide}
                custom={dir}
                initial={{ opacity: 0, x: dir * 36 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -36 }}
                transition={{ type: 'spring', stiffness: 280, damping: 30 }}
                className="w-full max-w-3xl"
              >
                {slide === 0 && (
                  <div className="text-center">
                    <p className="font-mono text-xs text-indigo-300 tabular-nums">
                      Scope Readiness: {readiness.score} / 100
                    </p>
                    <h2 className="mt-3 text-balance font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                      {readiness.label}
                    </h2>
                    <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                      {readiness.summary}
                    </p>
                    <div className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-800 pt-8">
                      <div>
                        <p className="font-mono text-3xl font-semibold text-emerald-400 tabular-nums">
                          {readiness.confirmedCount}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">Confirmed</p>
                      </div>
                      <div>
                        <p className="font-mono text-3xl font-semibold text-amber-400 tabular-nums">
                          {readiness.unclearCount}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">Unclear terms</p>
                      </div>
                      <div>
                        <p className="font-mono text-3xl font-semibold text-[#F48371] tabular-nums">
                          {readiness.openCount + readiness.conflictCount}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">Open / Conflicts</p>
                      </div>
                    </div>
                  </div>
                )}

                {slide === 1 && (
                  <div>
                    <h2 className="font-display text-3xl font-semibold text-white">
                      Confirmed requirements &amp; exclusions
                    </h2>
                    <ul className="mt-6 space-y-3">
                      {draft.confirmed.length === 0 ? (
                        <li className="text-slate-400">No confirmed items recorded yet.</li>
                      ) : (
                        draft.confirmed.map((c) => (
                          <li
                            key={c.id}
                            className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                          >
                            {c.polarity === 'excluded' ? (
                              <Ban className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                            ) : (
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                            )}
                            <div>
                              <p className="text-base text-white">{c.text}</p>
                              {c.source?.quote && (
                                <p className="mt-1 text-xs text-slate-400">
                                  &ldquo;{c.source.quote}&rdquo;
                                </p>
                              )}
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                )}

                {slide === 2 && (
                  <div>
                    <h2 className="font-display text-3xl font-semibold text-white">
                      Ambiguities, conflicts &amp; open decisions
                    </h2>
                    <div className="mt-6 space-y-3">
                      {draft.missing
                        .filter((m) => m.state === 'conflict' || m.state === 'not_specified')
                        .map((m) => (
                          <div
                            key={m.id}
                            className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                          >
                            {m.state === 'conflict' ? (
                              <GitCompareArrows className="mt-0.5 h-5 w-5 shrink-0 text-[#F48371]" />
                            ) : (
                              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#F48371]" />
                            )}
                            <div>
                              <p className="text-base font-medium text-white">{m.topic}</p>
                              <p className="mt-0.5 text-sm text-slate-300">{m.text}</p>
                            </div>
                          </div>
                        ))}
                      {draft.unclear.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                        >
                          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                          <div>
                            <p className="text-base text-white">
                              &ldquo;{u.term}&rdquo; — <span className="text-slate-300">{u.text}</span>
                            </p>
                          </div>
                        </div>
                      ))}
                      {draft.missing.filter((m) => m.state === 'conflict' || m.state === 'not_specified').length === 0 &&
                        draft.unclear.length === 0 && (
                          <p className="text-slate-400">No unresolved risks or unclear phrases remaining.</p>
                        )}
                    </div>
                  </div>
                )}

                {slide === 3 && (
                  <div>
                    <h2 className="font-display text-3xl font-semibold text-white">
                      Deliverables checklist
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Checked items track task progress, not client approval.
                    </p>
                    <ul className="mt-6 space-y-2.5">
                      {draft.deliverables.map((d) => (
                        <li
                          key={d.id}
                          className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3"
                        >
                          <span className={d.checked ? 'text-slate-400 line-through' : 'text-white'}>
                            {d.text}
                          </span>
                          <span className="shrink-0 text-xs text-slate-400">
                            {d.group === 'proposed' ? 'Proposed — needs approval' : 'Stated'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {slide === 4 && (
                  <div>
                    <h2 className="font-display text-3xl font-semibold text-white">
                      Questions for the client
                    </h2>
                    <ol className="mt-6 space-y-3">
                      {draft.questions.length === 0 ? (
                        <li className="text-slate-400">No open client questions.</li>
                      ) : (
                        draft.questions.map((q, idx) => (
                          <li
                            key={q.id}
                            className="flex items-start gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                          >
                            <span className="font-mono text-sm text-indigo-300 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-base text-white">{q.text}</span>
                          </li>
                        ))
                      )}
                    </ol>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom nav */}
          <div className="flex items-center justify-between border-t border-slate-800 px-6 py-4">
            <button
              type="button"
              onClick={() => go(slide - 1)}
              disabled={slide === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>

            <div className="hidden items-center gap-1.5 sm:flex">
              {SLIDES.map((s, i) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Go to slide ${i + 1}: ${s}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === slide ? 'w-7 bg-indigo-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => (slide === SLIDES.length - 1 ? onClose() : go(slide + 1))}
              className="inline-flex items-center gap-2 rounded-md bg-[#3B82F6] px-4 py-2 text-sm font-medium text-[#0E1116] hover:bg-[#60A5FA]"
            >
              {slide === SLIDES.length - 1 ? 'Done' : 'Next'}
              {slide < SLIDES.length - 1 && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
