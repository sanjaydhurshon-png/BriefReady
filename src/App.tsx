import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BriefDraft,
  ExportSectionPrefs,
  MissingDecision,
  NeedsReviewItem,
  UnclearItem,
  WorkflowStep,
} from './types/brief';
import { analyzeClientRequest } from './engine/analyzer';
import { SAMPLE_REQUESTS, SampleRequest } from './data/samples';
import {
  createEmptyDraft,
  loadActiveDraftId,
  loadDrafts,
  loadHasSeenWelcome,
  loadTheme,
  saveActiveDraftId,
  saveDrafts,
  saveHasSeenWelcome,
  saveTheme,
  ThemeMode,
} from './storage/draftStorage';
import { copyTextSafely, formatBriefAsText, formatQuestionsAsText } from './utils/exportBrief';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { StepBar } from './components/StepBar';
import { WelcomePanel } from './components/WelcomePanel';
import { RequestInputStep } from './components/RequestInputStep';
import { ReviewBriefStep } from './components/ReviewBriefStep';
import { ExportStep } from './components/ExportStep';
import { ConfirmModal } from './components/ConfirmModal';
import { ClipboardFallbackModal } from './components/ClipboardFallbackModal';
import { ToastMessage, UndoToast } from './components/UndoToast';

function makeItemId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [drafts, setDrafts] = useState<BriefDraft[]>(() => loadDrafts());
  const [activeDraftId, setActiveDraftId] = useState<string | null>(() => {
    const existing = loadDrafts();
    const savedId = loadActiveDraftId();
    if (savedId && existing.some((d) => d.id === savedId)) return savedId;
    return existing[0]?.id ?? null;
  });
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    const seen = loadHasSeenWelcome();
    const existing = loadDrafts();
    return !seen && existing.length === 0;
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'error'>('saved');

  // Confirmation dialogs
  const [pendingDeleteDraft, setPendingDeleteDraft] = useState<BriefDraft | null>(null);
  const [confirmReanalyseOpen, setConfirmReanalyseOpen] = useState(false);

  // Manual copy fallback
  const [fallbackModal, setFallbackModal] = useState<{ open: boolean; title: string; text: string }>({
    open: false,
    title: '',
    text: '',
  });

  // Toast with undo
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, undo?: { label?: string; onUndo: () => void }) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({
      id: Date.now(),
      text,
      undoLabel: undo?.label,
      onUndo: undo?.onUndo,
    });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, undo ? 6500 : 3000);
  }, []);

  // Sync Tailwind v4 dark class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Autosave drafts to localStorage with Saving… / Saved indicator
  const isFirstRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const ok = saveDrafts(drafts);
      setSaveState(ok ? 'saved' : 'error');
    }, 240);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [drafts]);

  useEffect(() => {
    saveActiveDraftId(activeDraftId);
  }, [activeDraftId]);

  // Active draft (never crashes if empty)
  const activeDraft = useMemo(() => {
    if (!activeDraftId) return null;
    return drafts.find((d) => d.id === activeDraftId) ?? null;
  }, [drafts, activeDraftId]);

  const updateActiveDraft = useCallback(
    (updater: (draft: BriefDraft) => BriefDraft) => {
      if (!activeDraftId) return;
      setDrafts((prev) =>
        prev.map((d) => {
          if (d.id !== activeDraftId) return d;
          return {
            ...updater(d),
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    [activeDraftId]
  );

  const isOutOfDate = Boolean(
    activeDraft && activeDraft.hasAnalyzed && activeDraft.originalRequest !== activeDraft.analyzedRequest
  );

  // Welcome actions
  const handleStartBrief = () => {
    saveHasSeenWelcome();
    setShowWelcome(false);
    const next = createEmptyDraft('Untitled brief');
    setDrafts((prev) => [next, ...prev]);
    setActiveDraftId(next.id);
  };

  const handleTryExample = () => {
    saveHasSeenWelcome();
    setShowWelcome(false);
    const sample = SAMPLE_REQUESTS[0];
    const result = analyzeClientRequest(sample.text);
    const next: BriefDraft = {
      ...createEmptyDraft(sample.suggestedTitle, sample.text),
      ...result,
      analyzedRequest: sample.text,
      hasAnalyzed: true,
      hasUserEdits: false,
      activeStep: 2,
    };
    setDrafts((prev) => [next, ...prev]);
    setActiveDraftId(next.id);
  };

  const handleNewBrief = () => {
    saveHasSeenWelcome();
    setShowWelcome(false);
    const next = createEmptyDraft('Untitled brief');
    setDrafts((prev) => [next, ...prev]);
    setActiveDraftId(next.id);
  };

  const handleRenameDraft = (id: string, title: string) => {
    setDrafts((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, title, updatedAt: new Date().toISOString() } : d
      )
    );
  };

  const handleConfirmDeleteDraft = () => {
    if (!pendingDeleteDraft) return;
    const deleted = pendingDeleteDraft;
    const prevDrafts = drafts;
    const prevActive = activeDraftId;
    const remaining = drafts.filter((d) => d.id !== deleted.id);

    setDrafts(remaining);
    if (activeDraftId === deleted.id) {
      setActiveDraftId(remaining[0]?.id ?? null);
    }
    setPendingDeleteDraft(null);

    showToast(`Deleted "${deleted.title || 'Untitled brief'}".`, {
      label: 'Undo',
      onUndo: () => {
        setDrafts(prevDrafts);
        setActiveDraftId(prevActive);
      },
    });
  };

  const runAnalysis = useCallback(
    (draft: BriefDraft, switchToReview = true) => {
      if (!draft.originalRequest.trim()) return;
      const result = analyzeClientRequest(draft.originalRequest);
      setDrafts((prev) =>
        prev.map((d) =>
          d.id === draft.id
            ? {
                ...d,
                ...result,
                analyzedRequest: draft.originalRequest,
                hasAnalyzed: true,
                hasUserEdits: false,
                activeStep: switchToReview ? 2 : d.activeStep,
                updatedAt: new Date().toISOString(),
              }
            : d
        )
      );
      showToast('Draft analysed locally. Review quotes before sharing.');
    },
    [showToast]
  );

  const handleGenerateOrReanalyse = () => {
    if (!activeDraft || !activeDraft.originalRequest.trim()) return;
    if (activeDraft.hasAnalyzed && activeDraft.hasUserEdits) {
      setConfirmReanalyseOpen(true);
      return;
    }
    runAnalysis(activeDraft, true);
  };

  const handleLoadSample = (sample: SampleRequest) => {
    if (!activeDraft) return;
    updateActiveDraft((d) => ({
      ...d,
      title: !d.title || d.title === 'Untitled brief' ? sample.suggestedTitle : d.title,
      originalRequest: sample.text,
    }));
  };

  const handleSetStep = (step: WorkflowStep) => {
    if (!activeDraft) return;
    if (!activeDraft.hasAnalyzed && step !== 1) return;
    updateActiveDraft((d) => ({ ...d, activeStep: step }));
  };

  const handleCopyWithFallback = async (text: string, label: string, modalTitle: string): Promise<boolean> => {
    const ok = await copyTextSafely(text);
    if (ok) {
      showToast(`${label} copied to clipboard.`);
      return true;
    }
    setFallbackModal({ open: true, title: modalTitle, text });
    return false;
  };

  // Top bar primary action follows current step
  const getPrimaryAction = () => {
    if (!activeDraft) {
      return { label: 'New brief', disabled: false, onClick: handleNewBrief };
    }
    if (activeDraft.activeStep === 1) {
      return {
        label: activeDraft.hasAnalyzed ? 'Reanalyse draft' : 'Generate draft',
        disabled: activeDraft.originalRequest.trim().length === 0,
        onClick: handleGenerateOrReanalyse,
      };
    }
    if (activeDraft.activeStep === 2) {
      return {
        label: 'Copy and share',
        disabled: false,
        onClick: () => handleSetStep(3),
      };
    }
    return {
      label: 'Copy full brief',
      disabled: false,
      onClick: () => {
        const text = formatBriefAsText(activeDraft);
        void handleCopyWithFallback(text, 'Full brief', 'Copy full brief');
      },
    };
  };

  const primaryAction = getPrimaryAction();

  // First-visit welcome screen
  if (showWelcome) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
        <div className="absolute right-4 top-4">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
        <WelcomePanel onStartBrief={handleStartBrief} onTryExample={handleTryExample} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Sidebar
        drafts={drafts}
        activeDraftId={activeDraftId}
        mobileOpen={mobileSidebarOpen}
        collapsed={sidebarCollapsed}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNewBrief={handleNewBrief}
        onSelectDraft={(id) => setActiveDraftId(id)}
        onRenameDraft={handleRenameDraft}
        onRequestDeleteDraft={(draft) => setPendingDeleteDraft(draft)}
        onGoToCurrentBrief={() => {
          if (activeDraft && activeDraft.hasAnalyzed) {
            handleSetStep(2);
          }
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={activeDraft?.title ?? 'BriefReady'}
          saveState={saveState}
          theme={theme}
          primaryLabel={primaryAction.label}
          primaryDisabled={primaryAction.disabled}
          onPrimaryAction={primaryAction.onClick}
          onToggleSidebar={() => {
            if (window.innerWidth < 1024) {
              setMobileSidebarOpen((v) => !v);
            } else {
              setSidebarCollapsed((v) => !v);
            }
          }}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onRenameTitle={(nextTitle) => {
            if (activeDraft) handleRenameDraft(activeDraft.id, nextTitle);
          }}
        />

        {activeDraft && (
          <StepBar
            activeStep={activeDraft.activeStep}
            hasAnalyzed={activeDraft.hasAnalyzed}
            onSelectStep={handleSetStep}
          />
        )}

        <main className="flex-1">
          {!activeDraft ? (
            <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
                No active brief
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Create a new brief to paste a client request, or restore a recently deleted draft from the notification below.
              </p>
              <button
                type="button"
                onClick={handleNewBrief}
                className="mt-6 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                Start a brief
              </button>
            </div>
          ) : activeDraft.activeStep === 1 ? (
            <RequestInputStep
              originalRequest={activeDraft.originalRequest}
              hasAnalyzed={activeDraft.hasAnalyzed}
              isOutOfDate={isOutOfDate}
              onChangeRequest={(text) =>
                updateActiveDraft((d) => ({ ...d, originalRequest: text }))
              }
              onLoadSample={handleLoadSample}
              onClearRequest={() =>
                updateActiveDraft((d) => ({ ...d, originalRequest: '' }))
              }
              onGenerate={handleGenerateOrReanalyse}
              onGoToReview={() => handleSetStep(2)}
            />
          ) : activeDraft.activeStep === 2 ? (
            <ReviewBriefStep
              draft={activeDraft}
              isOutOfDate={isOutOfDate}
              onEditRequest={() => handleSetStep(1)}
              onRequestReanalyse={handleGenerateOrReanalyse}
              onGoToExport={() => handleSetStep(3)}
              onAddConfirmed={(text, polarity) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  confirmed: [
                    ...d.confirmed,
                    {
                      id: makeItemId('conf'),
                      category: 'confirmed',
                      text,
                      source: null,
                      status: 'reviewer_added',
                      polarity,
                      confirmedWithClient: false,
                    },
                  ],
                }))
              }
              onUpdateConfirmed={(id, text) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  confirmed: d.confirmed.map((c) => (c.id === id ? { ...c, text } : c)),
                }))
              }
              onRemoveConfirmed={(id) => {
                const removed = activeDraft.confirmed.find((c) => c.id === id);
                if (!removed) return;
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  confirmed: d.confirmed.filter((c) => c.id !== id),
                }));
                showToast('Requirement removed.', {
                  onUndo: () =>
                    updateActiveDraft((d) => ({
                      ...d,
                      confirmed: [...d.confirmed, removed],
                    })),
                });
              }}
              onToggleConfirmedWithClient={(id) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  confirmed: d.confirmed.map((c) =>
                    c.id === id ? { ...c, confirmedWithClient: !c.confirmedWithClient } : c
                  ),
                }))
              }
              onAddUnclear={(term, text, suggestedQuestion) => {
                const idx = activeDraft.originalRequest.toLowerCase().indexOf(term.toLowerCase());
                const source =
                  idx >= 0
                    ? {
                        quote: activeDraft.originalRequest.slice(idx, idx + term.length),
                        start: idx,
                        end: idx + term.length,
                        line: activeDraft.originalRequest.slice(0, idx).split('\n').length,
                      }
                    : { quote: '', start: 0, end: 0, line: 1 };
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  unclear: [
                    ...d.unclear,
                    {
                      id: makeItemId('unc'),
                      category: 'unclear',
                      term,
                      text,
                      suggestedQuestion,
                      source,
                      status: 'reviewer_added',
                    },
                  ],
                }));
              }}
              onUpdateUnclear={(id, patch: Partial<Pick<UnclearItem, 'term' | 'text' | 'suggestedQuestion'>>) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  unclear: d.unclear.map((u) => (u.id === id ? { ...u, ...patch } : u)),
                }))
              }
              onRemoveUnclear={(id) => {
                const removed = activeDraft.unclear.find((u) => u.id === id);
                if (!removed) return;
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  unclear: d.unclear.filter((u) => u.id !== id),
                }));
                showToast('Flagged phrase removed.', {
                  onUndo: () =>
                    updateActiveDraft((d) => ({
                      ...d,
                      unclear: [...d.unclear, removed],
                    })),
                });
              }}
              onUpdateDecision={(id, patch: Partial<MissingDecision>) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  missing: d.missing.map((m) => (m.id === id ? { ...m, ...patch } : m)),
                }))
              }
              onRemoveDecision={(id) => {
                const removed = activeDraft.missing.find((m) => m.id === id);
                if (!removed) return;
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  missing: d.missing.filter((m) => m.id !== id),
                }));
                showToast('Decision removed.', {
                  onUndo: () =>
                    updateActiveDraft((d) => ({
                      ...d,
                      missing: [...d.missing, removed],
                    })),
                });
              }}
              onAddDecision={(topic, text) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  missing: [
                    ...d.missing,
                    {
                      id: makeItemId('miss'),
                      category: 'missing',
                      topic,
                      text,
                      state: 'not_specified',
                      status: 'reviewer_added',
                      source: null,
                    },
                  ],
                }))
              }
              onPromoteNeedsReview={(item: NeedsReviewItem) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  needsReview: d.needsReview.filter((n) => n.id !== item.id),
                  confirmed: [
                    ...d.confirmed,
                    {
                      id: makeItemId('conf'),
                      category: 'confirmed',
                      text: item.text,
                      source: item.source,
                      status: 'reviewer_added',
                      polarity: 'included',
                      confirmedWithClient: false,
                    },
                  ],
                }))
              }
              onDismissNeedsReview={(id) => {
                const removed = activeDraft.needsReview.find((n) => n.id === id);
                if (!removed) return;
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  needsReview: d.needsReview.filter((n) => n.id !== id),
                }));
                showToast('Item dismissed.', {
                  onUndo: () =>
                    updateActiveDraft((d) => ({
                      ...d,
                      needsReview: [...d.needsReview, removed],
                    })),
                });
              }}
              onToggleDeliverable={(id) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  deliverables: d.deliverables.map((del) =>
                    del.id === id ? { ...del, checked: !del.checked } : del
                  ),
                }))
              }
              onUpdateDeliverable={(id, text) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  deliverables: d.deliverables.map((del) =>
                    del.id === id ? { ...del, text } : del
                  ),
                }))
              }
              onRemoveDeliverable={(id) => {
                const removed = activeDraft.deliverables.find((del) => del.id === id);
                if (!removed) return;
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  deliverables: d.deliverables.filter((del) => del.id !== id),
                }));
                showToast('Deliverable removed.', {
                  onUndo: () =>
                    updateActiveDraft((d) => ({
                      ...d,
                      deliverables: [...d.deliverables, removed],
                    })),
                });
              }}
              onAddDeliverable={(text, group) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  deliverables: [
                    ...d.deliverables,
                    {
                      id: makeItemId('del'),
                      category: 'deliverable',
                      text,
                      group,
                      checked: false,
                      source: null,
                      status: 'reviewer_added',
                    },
                  ],
                }))
              }
              onAddQuestion={(text) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  questions: [
                    ...d.questions,
                    {
                      id: makeItemId('q'),
                      category: 'question',
                      text,
                      origin: 'reviewer',
                      source: null,
                      status: 'reviewer_added',
                    },
                  ],
                }))
              }
              onUpdateQuestion={(id, text) =>
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  questions: d.questions.map((q) => (q.id === id ? { ...q, text } : q)),
                }))
              }
              onDeleteQuestion={(id) => {
                const idx = activeDraft.questions.findIndex((q) => q.id === id);
                if (idx === -1) return;
                const removed = activeDraft.questions[idx];
                updateActiveDraft((d) => ({
                  ...d,
                  hasUserEdits: true,
                  questions: d.questions.filter((q) => q.id !== id),
                }));
                showToast('Question deleted.', {
                  onUndo: () =>
                    updateActiveDraft((d) => {
                      const next = [...d.questions];
                      next.splice(idx, 0, removed);
                      return { ...d, questions: next };
                    }),
                });
              }}
              onMoveQuestion={(id, direction) =>
                updateActiveDraft((d) => {
                  const list = [...d.questions];
                  const idx = list.findIndex((q) => q.id === id);
                  if (idx === -1) return d;
                  const target = direction === 'up' ? idx - 1 : idx + 1;
                  if (target < 0 || target >= list.length) return d;
                  const [moved] = list.splice(idx, 1);
                  list.splice(target, 0, moved);
                  return { ...d, hasUserEdits: true, questions: list };
                })
              }
              onCopyQuestions={() => {
                const text = formatQuestionsAsText(activeDraft.questions);
                void handleCopyWithFallback(text, 'Client questions', 'Copy client questions');
              }}
            />
          ) : (
            <ExportStep
              draft={activeDraft}
              onToggleSection={(key: keyof ExportSectionPrefs) =>
                updateActiveDraft((d) => ({
                  ...d,
                  exportSections: {
                    ...d.exportSections,
                    [key]: !d.exportSections[key],
                  },
                }))
              }
              onBackToReview={() => handleSetStep(2)}
              onCopyFullBrief={(formatted) =>
                handleCopyWithFallback(formatted, 'Full brief', 'Copy full brief')
              }
            />
          )}
        </main>
      </div>

      {/* Delete draft confirmation */}
      <ConfirmModal
        open={Boolean(pendingDeleteDraft)}
        title="Delete draft?"
        description={`Delete "${pendingDeleteDraft?.title || 'Untitled brief'}" from this browser? You will have a moment to undo after deleting.`}
        confirmLabel="Delete draft"
        destructive
        onConfirm={handleConfirmDeleteDraft}
        onCancel={() => setPendingDeleteDraft(null)}
      />

      {/* Reanalyse confirmation to protect manual edits */}
      <ConfirmModal
        open={confirmReanalyseOpen}
        title="Replace current edits with a fresh analysis?"
        description="You have edited this brief. Running a fresh rule-based analysis will replace your manual edits, resolved answers, and checklist updates."
        confirmLabel="Replace edits"
        onConfirm={() => {
          setConfirmReanalyseOpen(false);
          if (activeDraft) runAnalysis(activeDraft, true);
        }}
        onCancel={() => setConfirmReanalyseOpen(false)}
      />

      {/* Clipboard denied fallback */}
      <ClipboardFallbackModal
        open={fallbackModal.open}
        title={fallbackModal.title}
        text={fallbackModal.text}
        onClose={() => setFallbackModal((prev) => ({ ...prev, open: false }))}
      />

      <UndoToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
