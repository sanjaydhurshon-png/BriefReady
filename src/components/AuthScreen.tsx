import { useState } from 'react';
import { signInWithPopup, User } from 'firebase/auth';
import { CheckCircle2, Loader2, Lock, Moon, Sun } from 'lucide-react';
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
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSignedIn(false);
    setIsSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setSignedIn(true);
      await onGoogleAuthenticated(result.user);
    } catch (err: unknown) {
      setSignedIn(false);
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(null);
      } else if (code === 'auth/popup-blocked') {
        setError('Sign-in popup was blocked. Please allow popups or continue without signing in.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('Sign-in is not enabled on this address yet. You can continue without signing in.');
      } else {
        setError('Could not complete Google sign-in. Please try again or continue without signing in.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F7F6F2] text-[#14181F] dark:bg-[#0E1116] dark:text-[#F1F3F5]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <BrandMark />
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="rounded-md p-2 text-slate-600 transition-colors hover:bg-[#EFEDE6] hover:text-[#14181F] dark:text-slate-300 dark:hover:bg-[#1C2230] dark:hover:text-[#F1F3F5]"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 pb-20">
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-[#14181F] sm:text-4xl dark:text-[#F1F3F5]">
          Turn client messages into clear briefs.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
          Paste any request to see what is confirmed, what is unclear, and what to ask before starting work.
        </p>

        <div className="mt-8 space-y-3">
          {onTryLiveDemo && (
            <button
              type="button"
              onClick={onTryLiveDemo}
              className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#1E40AF] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
            >
              Try an example
            </button>
          )}

          <button
            type="button"
            disabled={isSigningIn || signedIn}
            onClick={handleGoogleSignIn}
            className="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-md border border-[#E2E0D8] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#262C38] dark:bg-[#151922] dark:text-[#F1F3F5] dark:hover:bg-[#1C2230]"
          >
            {signedIn ? (
              <CheckCircle2 className="h-4 w-4 text-[#166534] dark:text-[#4ADE80]" aria-hidden="true" />
            ) : isSigningIn ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
            ) : (
              <GoogleIcon />
            )}
            <span>
              {signedIn
                ? 'Signed in — opening workspace…'
                : isSigningIn
                ? 'Signing in…'
                : 'Sign in with Google'}
            </span>
          </button>

          {error && (
            <p className="text-xs leading-relaxed text-[#B83B28] dark:text-[#F28473]" role="alert">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={onContinueGuest}
            className="flex min-h-[40px] w-full items-center justify-center py-2 text-sm font-medium text-slate-600 transition-colors hover:text-[#14181F] dark:text-slate-400 dark:hover:text-[#F1F3F5]"
          >
            Continue without signing in
          </button>
        </div>

        <p className="mt-8 flex items-start gap-2 border-t border-[#E2E0D8] pt-5 text-xs leading-relaxed text-slate-500 dark:border-[#262C38] dark:text-slate-400">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Guest drafts are saved locally on this device. Sign in with Google to save them to your account.</span>
        </p>
      </main>
    </div>
  );
}
