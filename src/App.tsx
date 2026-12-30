import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  BriefDraft,
  ExportSectionPrefs,
  MissingDecision,
  NeedsReviewItem,
  UnclearItem,
  WorkflowStep,
} from './types/brief';
import { BriefSnapshot, LocalUserSession } from './types/workspace';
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
import {
  DEFAULT_NOTIFICATION_EMAIL,
  loadSnapshotsByDraft,
  saveSnapshotsByDraft,
} from './storage/workspaceExtras';
import { auth } from './firebase/config';
import {
  deleteCloudBrief,
  deleteCloudSnapshot,
  listBriefSnapshots,
  listUserBriefs,
  saveCloudBrief,
  saveCloudSnapshot,
  upsertUserProfile,
} from './firebase/firestoreService';
import { calculateScopeReadiness } from './utils/readiness';
import {
  copyTextSafely,
  downloadTextFile,
  formatBriefAsText,
  formatQuestionsAsText,
} from './utils/exportBrief';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { StepBar } from './components/StepBar';
import { WelcomePanel } from './components/WelcomePanel';
import { AuthScreen } from './components/AuthScreen';
import { RequestInputStep } from './components/RequestInputStep';
import { ReviewBriefStep } from './components/ReviewBriefStep';
import { ExportStep } from './components/ExportStep';
import { ConfirmModal } from './components/ConfirmModal';
import { ClipboardFallbackModal } from './components/ClipboardFallbackModal';
import { EmailComposerModal } from './components/EmailComposerModal';
import { SnapshotsModal } from './components/SnapshotsModal';
import { CommandItem, CommandPalette } from './components/CommandPalette';
import { PresentationModal } from './components/PresentationModal';
import { ToastMessage, UndoToast } from './components/UndoToast';
import { GuestImportBanner } from './components/GuestImportBanner';
import { AiEnhanceSuggestions, AiHealthStatus, checkAiHealth } from './services/aiEnhance';

function makeItemId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const STEP_TRANSITION = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
};

function userToSession(user: User): LocalUserSession {
  return {
    id: user.uid,
    name: user.displayName?.trim() || user.email?.split('@')[0] || 'Workspace Member',
    email: user.email || '',
    provider: 'local',
    signedInAt: new Date().toISOString(),
    notificationEmail: DEFAULT_NOTIFICATION_EMAIL,
  };
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [session, setSession] = useState<LocalUserSession | null>(null);
  const [guestMode, setGuestMode] = useState<boolean>(() => loadHasSeenWelcome());
  const [showAuthScreen, setShowAuthScreen] = useState<boolean>(false);

  const [drafts, setDrafts] = useState<BriefDraft[]>(() => loadDrafts());
  const [activeDraftId, setActiveDraftId] = useState<string | null>(() => {
    const existing = loadDrafts();
    const savedId = loadActiveDraftId();
    if (savedId && existing.some((d) => d.id === savedId)) return savedId;
    return existing[0]?.id ?? null;
  });
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [showWelcome, setShowWelcome] = useState<boolean>(false);
  const [aiHealth, setAiHealth] = useState<AiHealthStatus | null>(null);
  const [guestDraftsToImport, setGuestDraftsToImport] = useState<BriefDraft[]>([]);
  const [importingGuests, setImportingGuests] = useState(false);

  const [snapshotsByDraft, setSnapshotsByDraft] = useState<Record<string, BriefSnapshot[]>>(() =>
    loadSnapshotsByDraft()
  );

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'error'>('saved');

  // Interactive modals & palettes
  const [pendingDeleteDraft, setPendingDeleteDraft] = useState<BriefDraft | null>(null);
  const [confirmReanalyseOpen, setConfirmReanalyseOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [snapshotsOpen, setSnapshotsOpen] = useState(false);
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [emailModal, setEmailModal] = useState<{ open: boolean; tab: 'client' | 'login' }>({
    open: false,
    tab: 'client',
  });

  // Manual copy fallback
  const [fallbackModal, setFallbackModal] = useState<{ open: boolean; title: string; text: string }>({
    open: false,
    title: '',
    text: '',
  });

  // Toast with undo
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const localSaveTimerRef = useRef<number | null>(null);
  const cloudDirtyIdsRef = useRef<Set<string>>(new Set());
  const cloudSaveTimerRef = useRef<number | null>(null);
  const loadedUidRef = useRef<string | null>(null);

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
    }, undo ? 6500 : 3200);
  }, []);

  // Load cloud workspace briefs for an authenticated Firebase user
  const hydrateCloudWorkspace = useCallback(async (user: User) => {
    if (loadedUidRef.current === user.uid) return;
    loadedUidRef.current = user.uid;
    setIsLoadingCloud(true);
    try {
      await upsertUserProfile(user);
      const cloudBriefs = await listUserBriefs(user.uid);
      setDrafts(cloudBriefs);
      const savedActive = loadActiveDraftId();
      const nextActive =
        savedActive && cloudBriefs.some((b) => b.id === savedActive)
          ? savedActive
          : cloudBriefs[0]?.id ?? null;
      setActiveDraftId(nextActive);
      setShowWelcome(cloudBriefs.length === 0);
      setShowAuthScreen(false);
      // Offer non-destructive import if local guest drafts exist and are not already in cloud
      const localGuests = loadDrafts();
      const cloudIds = new Set(cloudBriefs.map((b) => b.id));
      const importable = localGuests.filter((g) => !cloudIds.has(g.id));
      setGuestDraftsToImport(importable);
    } catch {
      showToast('Could not load cloud briefs right now. Please try refreshing.');
    } finally {
      setIsLoadingCloud(false);
    }
  }, [showToast]);

  // Real Firebase Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        setSession(userToSession(user));
        setGuestMode(false);
        void hydrateCloudWorkspace(user);
      } else {
        loadedUidRef.current = null;
        setSession(null);
        // Load guest drafts if the user previously entered guest mode
        const local = loadDrafts();
        setDrafts(local);
        setActiveDraftId(local[0]?.id ?? null);
        if (!loadHasSeenWelcome() && local.length === 0) {
          setShowAuthScreen(true);
        }
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [hydrateCloudWorkspace]);

  // Sync Tailwind v4 dark class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  // Check optional Gemini AI backend availability once on mount
  useEffect(() => {
    void checkAiHealth().then(setAiHealth);
  }, []);

  // Global Cmd/Ctrl + K command palette shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Debounced persistence: Firestore when signed in, localStorage when guest
  const isFirstRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    if (firebaseUser) {
      if (cloudDirtyIdsRef.current.size === 0) return;
      setSaveState('saving');
      if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = window.setTimeout(() => {
        const idsToSave = Array.from(cloudDirtyIdsRef.current);
        cloudDirtyIdsRef.current.clear();
        const uid = firebaseUser.uid;
        void Promise.all(
          idsToSave.map((id) => {
            const target = drafts.find((d) => d.id === id);
            return target ? saveCloudBrief(uid, target) : Promise.resolve();
          })
        )
          .then(() => setSaveState('saved'))
          .catch(() => setSaveState('error'));
      }, 1200);
      return () => {
        if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
      };
    }

    // Guest local autosave
    setSaveState('saving');
    if (localSaveTimerRef.current) window.clearTimeout(localSaveTimerRef.current);
    localSaveTimerRef.current = window.setTimeout(() => {
      const ok = saveDrafts(drafts);
      setSaveState(ok ? 'saved' : 'error');
    }, 240);
    return () => {
      if (localSaveTimerRef.current) window.clearTimeout(localSaveTimerRef.current);
    };
  }, [drafts, firebaseUser]);

  useEffect(() => {
    saveActiveDraftId(activeDraftId);
  }, [activeDraftId]);

  // Persist guest snapshots locally
  useEffect(() => {
    if (!firebaseUser) {
      saveSnapshotsByDraft(snapshotsByDraft);
    }
  }, [snapshotsByDraft, firebaseUser]);

  // Fetch cloud snapshots when opening Snapshots modal
  useEffect(() => {
    if (!snapshotsOpen || !firebaseUser || !activeDraftId) return;
    let cancelled = false;
    void listBriefSnapshots(firebaseUser.uid, activeDraftId)
      .then((snaps) => {
        if (!cancelled) {
          setSnapshotsByDraft((prev) => ({ ...prev, [activeDraftId]: snaps }));
        }
      })
      .catch(() => {
        if (!cancelled) showToast('Could not load cloud snapshots.');
      });
    return () => {
      cancelled = true;
    };
  }, [snapshotsOpen, firebaseUser, activeDraftId, showToast]);

  const activeDraft = useMemo(() => {
    if (!activeDraftId) return null;
    return drafts.find((d) => d.id === activeDraftId) ?? null;
  }, [drafts, activeDraftId]);

  const readiness = useMemo(
    () => (activeDraft ? calculateScopeReadiness(activeDraft) : null),
    [activeDraft]
  );

  const activeSnapshots = activeDraft ? snapshotsByDraft[activeDraft.id] ?? [] : [];

  const markDirty = useCallback((draftId: string) => {
    if (firebaseUser) {
      cloudDirtyIdsRef.current.add(draftId);
    }
  }, [firebaseUser]);

  const updateActiveDraft = useCallback(
    (updater: (draft: BriefDraft) => BriefDraft) => {
      if (!activeDraftId) return;
      markDirty(activeDraftId);
      setDrafts((prev) =>
        prev.map((d) =>
          d.id === activeDraftId
            ? { ...updater(d), updatedAt: new Date().toISOString() }
            : d
        )
      );
    },
    [activeDraftId, markDirty]
  );

  const isOutOfDate = Boolean(
    activeDraft && activeDraft.hasAnalyzed && activeDraft.originalRequest !== activeDraft.analyzedRequest
  );

  // Auth actions
  const handleGoogleAuthenticated = async (user: User) => {
    saveHasSeenWelcome();
    setGuestMode(false);
    setSession(userToSession(user));
    setFirebaseUser(user);
    await hydrateCloudWorkspace(user);
    showToast(`Signed in as ${user.displayName || user.email || 'Google user'}.`);
  };

  const handleContinueGuest = () => {
    saveHasSeenWelcome();
    setGuestMode(true);
    setShowAuthScreen(false);
    const local = loadDrafts();
    setDrafts(local);
    setActiveDraftId(local[0]?.id ?? null);
    if (local.length === 0) {
      setShowWelcome(true);
    }
  };

  const handleTryLiveDemo = () => {
    saveHasSeenWelcome();
    setGuestMode(true);
    setShowAuthScreen(false);
    setShowWelcome(false);
    const sample =
      SAMPLE_REQUESTS.find((s) => s.id === 'conflicting-deadlines') ?? SAMPLE_REQUESTS[0];
    const analysis = analyzeClientRequest(sample.text);
    const demoDraft: BriefDraft = {
      ...createEmptyDraft(sample.suggestedTitle, sample.text),
      analyzedRequest: sample.text,
      hasAnalyzed: true,
      activeStep: 2,
      ...analysis,
    };
    setDrafts((prev) => [demoDraft, ...prev]);
    setActiveDraftId(demoDraft.id);
    if (firebaseUser) {
      setSaveState('saving');
      void saveCloudBrief(firebaseUser.uid, demoDraft, true)
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('error'));
    }
    showToast('Loaded live demo: conflicting deadlines flagged with exact source quotes.');
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out failure
    }
    loadedUidRef.current = null;
    setFirebaseUser(null);
    setSession(null);
    setGuestMode(false);
    setShowWelcome(false);
    setShowAuthScreen(true);
  };

  // Brief creation helper (persists to Firestore immediately when signed in)
  const createAndActivateDraft = useCallback(
    (draft: BriefDraft) => {
      setDrafts((prev) => [draft, ...prev]);
      setActiveDraftId(draft.id);
      if (firebaseUser) {
        setSaveState('saving');
        void saveCloudBrief(firebaseUser.uid, draft, true)
          .then(() => setSaveState('saved'))
          .catch(() => {
            setSaveState('error');
            showToast('Could not save new brief to the cloud.');
          });
      }
    },
    [firebaseUser, showToast]
  );

  const handleStartBrief = () => {
    saveHasSeenWelcome();
    setShowWelcome(false);
    createAndActivateDraft(createEmptyDraft('Untitled brief'));
  };

  const handleTryExample = () => {
    saveHasSeenWelcome();
    setShowWelcome(false);
    const sample = SAMPLE_REQUESTS[2];
    const result = analyzeClientRequest(sample.text);
    const next: BriefDraft = {
      ...createEmptyDraft(sample.suggestedTitle, sample.text),
      ...result,
      analyzedRequest: sample.text,
      hasAnalyzed: true,
      hasUserEdits: false,
      activeStep: 2,
    };
    createAndActivateDraft(next);
  };

  const handleNewBrief = () => {
    saveHasSeenWelcome();
    setShowWelcome(false);
    setShowAuthScreen(false);
    createAndActivateDraft(createEmptyDraft('Untitled brief'));
  };

  const handleRenameDraft = (id: string, title: string) => {
    markDirty(id);
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, title, updatedAt: new Date().toISOString() } : d))
    );
  };

  const handleConfirmDeleteDraft = () => {
    if (!pendingDeleteDraft) return;
    const deleted = pendingDeleteDraft;
    const prevDrafts = drafts;
    const prevActive = activeDraftId;
    const remaining = drafts.filter((d) => d.id !== deleted.id);

    cloudDirtyIdsRef.current.delete(deleted.id);
    setDrafts(remaining);
    if (activeDraftId === deleted.id) setActiveDraftId(remaining[0]?.id ?? null);
    setPendingDeleteDraft(null);

    if (firebaseUser) {
      void deleteCloudBrief(firebaseUser.uid, deleted.id).catch(() =>
        showToast('Could not delete brief from cloud.')
      );
    }

    showToast(`Deleted "${deleted.title || 'Untitled brief'}".`, {
      label: 'Undo',
      onUndo: () => {
        setDrafts(prevDrafts);
        setActiveDraftId(prevActive);
        if (firebaseUser) {
          void saveCloudBrief(firebaseUser.uid, deleted, true).catch(() =>
            showToast('Could not restore brief to cloud.')
          );
        }
      },
    });
  };

  const runAnalysis = useCallback(
    (draft: BriefDraft, switchToReview = true) => {
      if (!draft.originalRequest.trim()) return;
      const result = analyzeClientRequest(draft.originalRequest);
      markDirty(draft.id);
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
      showToast('Draft analysed. Review quotes before sharing.');
    },
    [markDirty, showToast]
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

  const handleCopyWithFallback = async (
    text: string,
    label: string,
    modalTitle = 'Copy text'
  ): Promise<boolean> => {
    const ok = await copyTextSafely(text);
    if (ok) {
      showToast(`${label} copied to clipboard.`);
      return true;
    }
    setFallbackModal({ open: true, title: modalTitle, text });
    return false;
  };

  // Snapshot handlers (Firestore when signed in, localStorage when guest)
  const handleSaveSnapshot = (label: string) => {
    if (!activeDraft || !readiness) return;
    const snap: BriefSnapshot = {
      id: makeItemId('snap'),
      label,
      createdAt: new Date().toISOString(),
      readinessScore: readiness.score,
      confirmedCount: readiness.confirmedCount,
      unclearCount: readiness.unclearCount,
      openDecisionsCount: readiness.openCount + readiness.conflictCount,
      conflictCount: readiness.conflictCount,
      data: {
        title: activeDraft.title,
        originalRequest: activeDraft.originalRequest,
        analyzedRequest: activeDraft.analyzedRequest,
        confirmed: activeDraft.confirmed,
        unclear: activeDraft.unclear,
        missing: activeDraft.missing,
        needsReview: activeDraft.needsReview,
        deliverables: activeDraft.deliverables,
        questions: activeDraft.questions,
      },
    };
    setSnapshotsByDraft((prev) => ({
      ...prev,
      [activeDraft.id]: [snap, ...(prev[activeDraft.id] ?? [])],
    }));

    if (firebaseUser) {
      void saveCloudSnapshot(firebaseUser.uid, activeDraft.id, snap)
        .then(() => showToast(`Saved snapshot "${label}" to cloud.`))
        .catch(() => showToast('Could not save snapshot to cloud.'));
    } else {
      showToast(`Saved snapshot "${label}".`);
    }
  };

  const handleRestoreSnapshot = (snap: BriefSnapshot) => {
    if (!activeDraft) return;
    updateActiveDraft((d) => ({
      ...d,
      ...snap.data,
      hasAnalyzed: true,
      hasUserEdits: true,
    }));
    setSnapshotsOpen(false);
    showToast(`Restored snapshot "${snap.label}".`);
  };

  const handleDeleteSnapshot = (id: string) => {
    if (!activeDraft) return;
    setSnapshotsByDraft((prev) => ({
      ...prev,
      [activeDraft.id]: (prev[activeDraft.id] ?? []).filter((s) => s.id !== id),
    }));
    if (firebaseUser) {
      void deleteCloudSnapshot(firebaseUser.uid, activeDraft.id, id).catch(() =>
        showToast('Could not delete snapshot from cloud.')
      );
    }
    showToast('Snapshot deleted.');
  };

  const commands: CommandItem[] = [
    { id: 'new', label: 'Create new brief', group: 'Workspace', onRun: handleNewBrief },
    {
      id: 'step1',
      label: 'Go to 01 — Paste request',
      group: 'Navigate',
      disabled: !activeDraft,
      onRun: () => handleSetStep(1),
    },
    {
      id: 'step2',
      label: 'Go to 02 — Review brief',
      group: 'Navigate',
      disabled: !activeDraft || !activeDraft.hasAnalyzed,
      onRun: () => handleSetStep(2),
    },
    {
      id: 'step3',
      label: 'Go to 03 — Copy and share',
      group: 'Navigate',
      disabled: !activeDraft || !activeDraft.hasAnalyzed,
      onRun: () => handleSetStep(3),
    },
    {
      id: 'present',
      label: 'Open client presentation mode',
      group: 'Review',
      disabled: !activeDraft || !activeDraft.hasAnalyzed,
      onRun: () => setPresentationOpen(true),
    },
    {
      id: 'email-client',
      label: 'Draft client clarification email',
      group: 'Email',
      disabled: !activeDraft || !activeDraft.hasAnalyzed,
      onRun: () => setEmailModal({ open: true, tab: 'client' }),
    },
    {
      id: 'email-login',
      label: 'Open login notice email',
      group: 'Email',
      onRun: () => setEmailModal({ open: true, tab: 'login' }),
    },
    {
      id: 'snapshots',
      label: 'Open brief version snapshots',
      group: 'History',
      disabled: !activeDraft || !activeDraft.hasAnalyzed,
      onRun: () => setSnapshotsOpen(true),
    },
    {
      id: 'copy-brief',
      label: 'Copy full brief to clipboard',
      group: 'Export',
      disabled: !activeDraft || !activeDraft.hasAnalyzed,
      onRun: () => {
        if (activeDraft) {
          void handleCopyWithFallback(formatBriefAsText(activeDraft), 'Full brief', 'Copy full brief');
        }
      },
    },
    {
      id: 'download-brief',
      label: 'Download brief as plain text (.txt)',
      group: 'Export',
      disabled: !activeDraft || !activeDraft.hasAnalyzed,
      onRun: () => {
        if (activeDraft) {
          downloadTextFile(activeDraft.title || 'project-brief', formatBriefAsText(activeDraft));
        }
      },
    },
    {
      id: 'theme',
      label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
      group: 'Appearance',
      onRun: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    },
    {
      id: 'auth',
      label: session ? 'Sign out' : 'Sign in with Google',
      group: 'Account',
      onRun: () => {
        if (session) void handleSignOut();
        else setShowAuthScreen(true);
      },
    },
  ];

  const getPrimaryAction = () => {
    if (!activeDraft) return { label: 'New brief', disabled: false, onClick: handleNewBrief };
    if (activeDraft.activeStep === 1) {
      return {
        label: activeDraft.hasAnalyzed ? 'Reanalyse request' : 'Analyse request',
        disabled: activeDraft.originalRequest.trim().length === 0,
        onClick: handleGenerateOrReanalyse,
      };
    }
    if (activeDraft.activeStep === 2) {
      return { label: 'Copy and share', disabled: false, onClick: () => handleSetStep(3) };
    }
    return {
      label: 'Copy full brief',
      disabled: false,
      onClick: () =>
        void handleCopyWithFallback(
          formatBriefAsText(activeDraft),
          'Full brief',
          'Copy full brief'
        ),
    };
  };

  const primaryAction = getPrimaryAction();

  // Brief loading state during initial auth/cloud hydration
  if (!authReady || isLoadingCloud) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] text-slate-700 dark:bg-[#0B1120] dark:text-slate-200">
        <div className="flex items-center gap-3 text-sm">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent dark:border-indigo-400" />
          <span>{isLoadingCloud ? 'Loading your cloud workspace…' : 'Starting BriefReady…'}</span>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {showAuthScreen || (!firebaseUser && !guestMode) ? (
        <AuthScreen
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onGoogleAuthenticated={handleGoogleAuthenticated}
          onContinueGuest={handleContinueGuest}
          onTryLiveDemo={handleTryLiveDemo}
        />
      ) : showWelcome ? (
        <div className="min-h-screen bg-[#F7F6F2] text-[#14181F] dark:bg-[#0E1116] dark:text-[#F1F3F5]">
          <div className="absolute right-4 top-4 flex items-center gap-2">
            {session ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthScreen(true)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Sign in with Google
              </button>
            )}
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
          </div>
          <WelcomePanel
            onStartBrief={handleStartBrief}
            onTryExample={handleTryExample}
            onTryLiveDemo={handleTryLiveDemo}
          />
        </div>
      ) : (
        <div className="flex h-[100dvh] overflow-hidden bg-[#F7F6F2] text-[#14181F] dark:bg-[#0E1116] dark:text-[#F1F3F5]">
          <Sidebar
            drafts={drafts}
            activeDraftId={activeDraftId}
            session={session}
            mobileOpen={mobileSidebarOpen}
            collapsed={sidebarCollapsed}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            onNewBrief={handleNewBrief}
            onSelectDraft={(id) => setActiveDraftId(id)}
            onRenameDraft={handleRenameDraft}
            onRequestDeleteDraft={(draft) => setPendingDeleteDraft(draft)}
            onGoToCurrentBrief={() => {
              if (activeDraft && activeDraft.hasAnalyzed) handleSetStep(2);
            }}
            onOpenAuth={() => setShowAuthScreen(true)}
            onSignOut={() => void handleSignOut()}
            onOpenLoginNotice={() => setEmailModal({ open: true, tab: 'login' })}
          />

          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <TopBar
              title={activeDraft?.title ?? 'BriefReady'}
              saveState={saveState}
              theme={theme}
              primaryLabel={primaryAction.label}
              primaryDisabled={primaryAction.disabled}
              canSnapshot={Boolean(activeDraft && activeDraft.hasAnalyzed)}
              onPrimaryAction={primaryAction.onClick}
              onToggleSidebar={() => {
                if (window.innerWidth < 1024) setMobileSidebarOpen((v) => !v);
                else setSidebarCollapsed((v) => !v);
              }}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              onRenameTitle={(nextTitle) => {
                if (activeDraft) handleRenameDraft(activeDraft.id, nextTitle);
              }}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
              onOpenSnapshots={() => setSnapshotsOpen(true)}
            />

            {activeDraft && (
              <StepBar
                activeStep={activeDraft.activeStep}
                hasAnalyzed={activeDraft.hasAnalyzed}
                onSelectStep={handleSetStep}
              />
            )}

            {firebaseUser && guestDraftsToImport.length > 0 && (
              <div className="px-4 sm:px-6 no-print">
                <GuestImportBanner
                  guestDraftCount={guestDraftsToImport.length}
                  importing={importingGuests}
                  onDismiss={() => setGuestDraftsToImport([])}
                  onImport={() => {
                    if (!firebaseUser || importingGuests) return;
                    setImportingGuests(true);
                    const toImport = guestDraftsToImport;
                    void Promise.all(
                      toImport.map((d) => saveCloudBrief(firebaseUser.uid, d, true))
                    )
                      .then(() => {
                        setDrafts((prev) => {
                          const existingIds = new Set(prev.map((p) => p.id));
                          const fresh = toImport.filter((d) => !existingIds.has(d.id));
                          return [...fresh, ...prev];
                        });
                        setActiveDraftId((curr) => curr ?? toImport[0]?.id ?? null);
                        setShowWelcome(false);
                        setGuestDraftsToImport([]);
                        showToast(
                          `Imported ${toImport.length} local guest ${toImport.length === 1 ? 'draft' : 'drafts'} into your cloud account.`
                        );
                      })
                      .catch(() => {
                        showToast('Could not import local drafts right now. Please try again.');
                      })
                      .finally(() => setImportingGuests(false));
                  }}
                />
              </div>
            )}

            <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
              <AnimatePresence mode="wait">
                {!activeDraft ? (
                  <motion.div
                    key="empty"
                    {...STEP_TRANSITION}
                    className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-24 text-center"
                  >
                    <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
                      No active brief
                    </h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                      {firebaseUser
                        ? 'Create your first cloud-synced brief to get started.'
                        : 'Create a new brief to paste a client request, or press ⌘K / Ctrl+K for quick actions.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleNewBrief}
                      className="mt-6 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      Start a brief
                    </button>
                  </motion.div>
                ) : activeDraft.activeStep === 1 ? (
                  <motion.div key={`step1-${activeDraft.id}`} {...STEP_TRANSITION}>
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
                  </motion.div>
                ) : activeDraft.activeStep === 2 && readiness ? (
                  <motion.div key={`step2-${activeDraft.id}`} {...STEP_TRANSITION}>
                    <ReviewBriefStep
                      draft={activeDraft}
                      readiness={readiness}
                      isOutOfDate={isOutOfDate}
                      onEditRequest={() => handleSetStep(1)}
                      onRequestReanalyse={handleGenerateOrReanalyse}
                      onGoToExport={() => handleSetStep(3)}
                      onComposeEmail={() => setEmailModal({ open: true, tab: 'client' })}
                      onOpenPresentation={() => setPresentationOpen(true)}
                      aiHealth={aiHealth}
                      onApplyAiSuggestions={(suggestions: AiEnhanceSuggestions) => {
                        const prev = activeDraft;
                        updateActiveDraft((d) => {
                          const existingConf = new Set(d.confirmed.map((c) => c.text.toLowerCase()));
                          const existingUnc = new Set(d.unclear.map((u) => u.term.toLowerCase()));
                          const existingMiss = new Set(d.missing.map((m) => m.topic.toLowerCase()));
                          const existingQ = new Set(d.questions.map((q) => q.text.toLowerCase()));

                          return {
                            ...d,
                            hasUserEdits: true,
                            confirmed: [
                              ...d.confirmed,
                              ...suggestions.confirmed.filter(
                                (c) => !existingConf.has(c.text.toLowerCase())
                              ),
                            ],
                            unclear: [
                              ...d.unclear,
                              ...suggestions.unclear.filter(
                                (u) => !existingUnc.has(u.term.toLowerCase())
                              ),
                            ],
                            missing: [
                              ...d.missing,
                              ...suggestions.missing.filter(
                                (m) => !existingMiss.has(m.topic.toLowerCase())
                              ),
                            ],
                            questions: [
                              ...d.questions,
                              ...suggestions.questions.filter(
                                (q) => !existingQ.has(q.text.toLowerCase())
                              ),
                            ],
                          };
                        });
                        showToast('Merged verified AI suggestions into your brief.', {
                          onUndo: () => updateActiveDraft(() => prev),
                        });
                      }}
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
                      onUpdateUnclear={(
                        id,
                        patch: Partial<Pick<UnclearItem, 'term' | 'text' | 'suggestedQuestion'>>
                      ) =>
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
                      onCopyQuestions={() =>
                        void handleCopyWithFallback(
                          formatQuestionsAsText(activeDraft.questions),
                          'Client questions',
                          'Copy client questions'
                        )
                      }
                    />
                  </motion.div>
                ) : (
                  <motion.div key={`step3-${activeDraft.id}`} {...STEP_TRANSITION}>
                    <ExportStep
                      draft={activeDraft}
                      onComposeEmail={() => setEmailModal({ open: true, tab: 'client' })}
                      onOpenPresentation={() => setPresentationOpen(true)}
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
                  </motion.div>
                )}
              </AnimatePresence>
            </main>
          </div>

          <CommandPalette
            open={commandPaletteOpen}
            commands={commands}
            onClose={() => setCommandPaletteOpen(false)}
          />

          {activeDraft && readiness && (
            <>
              <SnapshotsModal
                open={snapshotsOpen}
                snapshots={activeSnapshots}
                currentReadiness={readiness}
                onClose={() => setSnapshotsOpen(false)}
                onSaveSnapshot={handleSaveSnapshot}
                onRestoreSnapshot={handleRestoreSnapshot}
                onDeleteSnapshot={handleDeleteSnapshot}
              />

              <PresentationModal
                open={presentationOpen}
                draft={activeDraft}
                readiness={readiness}
                onClose={() => setPresentationOpen(false)}
              />
            </>
          )}

          <EmailComposerModal
            open={emailModal.open}
            initialTab={emailModal.tab}
            draft={activeDraft}
            session={session}
            onClose={() => setEmailModal((prev) => ({ ...prev, open: false }))}
            onCopy={(text, label) => handleCopyWithFallback(text, label, label)}
          />

          <ConfirmModal
            open={Boolean(pendingDeleteDraft)}
            title="Delete draft?"
            description={`Delete "${pendingDeleteDraft?.title || 'Untitled brief'}"${
              firebaseUser ? ' from your cloud workspace' : ' from this browser'
            }? You will have a moment to undo after deleting.`}
            confirmLabel="Delete draft"
            destructive
            onConfirm={handleConfirmDeleteDraft}
            onCancel={() => setPendingDeleteDraft(null)}
          />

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

          <ClipboardFallbackModal
            open={fallbackModal.open}
            title={fallbackModal.title}
            text={fallbackModal.text}
            onClose={() => setFallbackModal((prev) => ({ ...prev, open: false }))}
          />
        </div>
      )}

      <UndoToast toast={toast} onDismiss={() => setToast(null)} />
    </MotionConfig>
  );
}
