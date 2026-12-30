import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { signInWithPopup, User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  GitCompareArrows,
  Loader2,
  Lock,
  Moon,
  Sun,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase/config';
import { BrandMark } from './BrandMark';
import { ThemeMode } from '../storage/draftStorage';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onGoogleAuthenticated: (user: User) => Promise<void>;
  onContinueGuest: () => void;
  onTryLiveDemo?: () => void;
}

const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 34 };

const DEMO_CARDS = [
  {
    id: 'vague',
    label: 'Vague request',
    quote: 'Build a modern website quickly.',
    score: 33,
    findings: [
      { kind: 'green' as const, text: 'Confirmed: A website is requested' },
      { kind: 'amber' as const, text: 'Unclear: “modern”, “quickly”' },
      { kind: 'coral' as const, text: '5 missing decisions flagged' },
    ],
  },
  {
    id: 'conflict',
    label: 'Conflict catch',
    quote: 'Launch Friday, June 12 … live before June 5.',
    score: 41,
    findings: [
      { kind: 'coral' as const, text: 'Conflict: June 12 vs. June 5' },
      { kind: 'green' as const, text: 'Excluded: Blog not needed' },
      { kind: 'amber' as const, text: 'Unclear: “sleek”, “simple”' },
    ],
  },
  {
    id: 'clear',
    label: 'Clear brief',
    quote: '5 pages, contact form, no login required. Launch Nov 15.',
    score: 100,
    findings: [
      { kind: 'green' as const, text: 'Confirmed: 5 named pages + launch date' },
      { kind: 'green' as const, text: 'Excluded: Login explicitly out of scope' },
      { kind: 'green' as const, text: 'Ready to draft final proposal' },
    ],
  },
];

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function AuthScreen({
  theme,
  onToggleTheme,
  onGoogleAuthenticated,
  onContinueGuest,
  onTryLiveDemo,
}: AuthScreenProps) {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoIdx, setDemoIdx] = useState(0);

  // Subtle Framer pointer-tracked 3D tilt on desktop showcase
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 180, damping: 22 });
  const smoothY = useSpring(pointerY, { stiffness: 180, damping: 22 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-5.5, 5.5]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4.5, -4.5]);

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerX.set((e.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleStageLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const activeDemo = DEMO_CARDS[demoIdx];

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await onGoogleAuthenticated(result.user);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in popup was closed. Click the button again to sign in.');
      } else if (code === 'auth/popup-blocked') {
        setError('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else {
        setError('Could not complete Google sign-in. Please try again or continue as guest.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FAF9F6] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(100,116,139,0.22) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <BrandMark />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onContinueGuest}
            className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 sm:text-sm dark:text-slate-300 dark:hover:text-white"
          >
            Continue locally
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="rounded-lg border border-slate-200/90 bg-white/80 p-2 text-slate-600 backdrop-blur-sm transition-colors hover:bg-white hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:text-white"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 pb-14 pt-6 lg:grid-cols-12 lg:gap-12 lg:pt-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SNAPPY}
          className="mx-auto w-full max-w-md lg:col-span-5 lg:mx-0"
        >
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
            Turn client chaos into clear scope.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
            Sign in with Google to save your project briefs, version snapshots, and readiness checks to your private cloud workspace.
          </p>

          <div className="mt-7 rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-[#111A2E]/95">
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_SNAPPY}
              type="button"
              disabled={isSigningIn}
              onClick={handleGoogleSignIn}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {isSigningIn ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              ) : (
                <GoogleIcon />
              )}
              <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
            </motion.button>

            {error && (
              <p className="mt-3 text-xs leading-relaxed text-[#C94A38] dark:text-[#F48371]" role="alert">
                {error}
              </p>
            )}

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span>or</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            <div className="space-y-2.5">
              {onTryLiveDemo && (
                <button
                  type="button"
                  onClick={onTryLiveDemo}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[#1E40AF] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
                >
                  <GitCompareArrows className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Try live demo (conflict catch)
                </button>
              )}
              <button
                type="button"
                onClick={onContinueGuest}
                className="flex w-full items-center justify-center rounded-md border border-[#E2E0D8] bg-[#F7F6F2] px-4 py-2.5 text-sm font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] dark:border-[#262C38] dark:bg-[#1C2230] dark:text-[#F1F3F5] dark:hover:bg-[#262C38]"
              >
                Try workspace locally as guest
              </button>
            </div>

            <div className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <p>
                Cloud briefs and snapshots are private to your Google account and protected by strict per-user database rules.
              </p>
            </div>
          </div>
        </motion.div>

        <div
          ref={stageRef}
          onMouseMove={handleStageMove}
          onMouseLeave={handleStageLeave}
          className="hidden lg:col-span-7 lg:flex lg:flex-col lg:items-center lg:justify-center"
          style={{ perspective: 1100 }}
        >
          <motion.div
            style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 24, delay: 0.08 }}
            className="w-full max-w-xl rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xl backdrop-blur-md dark:border-slate-700/80 dark:bg-[#121C30]/95"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0B1120]">
                {DEMO_CARDS.map((card, i) => {
                  const active = i === demoIdx;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setDemoIdx(i)}
                      className={`relative z-10 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'text-slate-900 dark:text-slate-50'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="showcase-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 -z-10 rounded-md bg-white shadow-xs dark:bg-[#1E2C47]"
                        />
                      )}
                      {card.label}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Readiness {activeDemo.score}/100
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeDemo.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="mt-5"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Client message
                </p>
                <div className="mt-2 rounded-xl border border-slate-200/90 bg-slate-50 px-4 py-3.5 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200">
                  &ldquo;{activeDemo.quote}&rdquo;
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>Scope readiness</span>
                    <span className="font-mono font-semibold tabular-nums">{activeDemo.score}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${activeDemo.score}%` }}
                      transition={{ type: 'spring', stiffness: 140, damping: 20 }}
                      className={`h-full rounded-full ${
                        activeDemo.score >= 80
                          ? 'bg-emerald-600 dark:bg-emerald-400'
                          : activeDemo.score >= 50
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : 'bg-[#C94A38] dark:bg-[#F48371]'
                      }`}
                    />
                  </div>
                </div>

                <ul className="mt-5 space-y-2.5">
                  {activeDemo.findings.map((f, idx) => (
                    <motion.li
                      key={f.text}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.06, ...SPRING_SNAPPY }}
                      className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200"
                    >
                      {f.kind === 'green' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      ) : f.kind === 'amber' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <GitCompareArrows className="h-4 w-4 shrink-0 text-[#C94A38] dark:text-[#F48371]" />
                      )}
                      <span>{f.text}</span>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200/80 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>Live cloud sync with Firestore &amp; Google Sign-In</span>
              <span className="font-mono">⌘K</span>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
