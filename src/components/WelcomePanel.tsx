import { ArrowRight, Lock } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface WelcomePanelProps {
  onStartBrief: () => void;
  onTryExample: () => void;
  onTryLiveDemo?: () => void;
}

export function WelcomePanel({
  onStartBrief,
  onTryExample,
  onTryLiveDemo,
}: WelcomePanelProps) {
  return (
    <div className="br-step-enter mx-auto flex min-h-[calc(100vh-3rem)] max-w-3xl flex-col justify-center px-6 py-12">
      <div className="mb-10">
        <BrandMark />
      </div>

      <h1 className="text-balance text-3xl font-semibold tracking-tight text-[#14181F] sm:text-5xl dark:text-[#F1F3F5]">
        Turn a client request into a clear project brief.
      </h1>

      <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
        Paste an email or message. See what is confirmed, what is unclear, and what to ask before you start.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onStartBrief}
          className="inline-flex items-center gap-2 rounded-md bg-[#1E40AF] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
        >
          Start a brief
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onTryLiveDemo ?? onTryExample}
          className="inline-flex items-center gap-2 rounded-md border border-[#E2E0D8] bg-[#FFFFFF] px-5 py-2.5 text-sm font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] dark:border-[#262C38] dark:bg-[#151922] dark:text-[#F1F3F5] dark:hover:bg-[#1C2230]"
        >
          Try an example
        </button>
      </div>

      <div className="mt-14 grid grid-cols-1 gap-8 border-t border-[#E2E0D8] pt-8 sm:grid-cols-3 dark:border-[#262C38]">
        <div>
          <h2 className="text-sm font-semibold text-[#14181F] dark:text-[#F1F3F5]">
            1. Paste request
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Drop in the message exactly as you received it.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-[#14181F] dark:text-[#F1F3F5]">
            2. Review brief
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Check each point next to its exact line in the message.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-[#14181F] dark:text-[#F1F3F5]">
            3. Share
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Copy, download, or save a clean PDF when ready.
          </p>
        </div>
      </div>

      <p className="mt-10 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Stays private on your device. No sign-up required.
      </p>
    </div>
  );
}
