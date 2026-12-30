import { ArrowRight, FileCheck2, Lock } from 'lucide-react';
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
    <div className="br-step-enter mx-auto flex min-h-[calc(100vh-3rem)] max-w-4xl flex-col justify-center px-6 py-12">
      <div className="mb-10">
        <BrandMark />
      </div>

      <h1 className="text-balance max-w-2xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl dark:text-slate-50">
        Turn a client request into a clear project brief.
      </h1>

      <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
        Paste an email or chat message. Inspect exactly what the client stated, see vague wording and open decisions separated from facts, and copy a structured brief ready for review.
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
        {onTryLiveDemo && (
          <button
            type="button"
            onClick={onTryLiveDemo}
            className="inline-flex items-center gap-2 rounded-md border border-[#1E40AF]/30 bg-white px-5 py-2.5 text-sm font-medium text-[#1E40AF] transition-colors hover:bg-blue-50/60 dark:border-[#60A5FA]/40 dark:bg-[#151922] dark:text-[#60A5FA] dark:hover:bg-[#1C2230]"
          >
            Try live demo (conflict catch)
          </button>
        )}
        <button
          type="button"
          onClick={onTryExample}
          className="inline-flex items-center gap-2 rounded-md border border-[#E2E0D8] bg-white px-5 py-2.5 text-sm font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] dark:border-[#262C38] dark:bg-[#151922] dark:text-[#F1F3F5] dark:hover:bg-[#1C2230]"
        >
          Try an example
        </button>
      </div>

      <div className="mt-14 grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 sm:grid-cols-3 dark:border-slate-800">
        <div>
          <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">01</p>
          <h2 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Paste request
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Keep the client&apos;s exact wording and line breaks intact while working locally.
          </p>
        </div>
        <div>
          <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">02</p>
          <h2 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Review brief
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Trace every extracted point to its source quote. Ambiguities and conflicts stay flagged.
          </p>
        </div>
        <div>
          <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">03</p>
          <h2 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Copy and share
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Choose the sections you need and export clean plain text or a downloadable file.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Processed locally on this device — nothing is uploaded
        </span>
        <span className="inline-flex items-center gap-1.5">
          <FileCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          No account, API key, or external service required
        </span>
      </div>
    </div>
  );
}
