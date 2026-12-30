import { motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Mail, Presentation } from 'lucide-react';
import { ScopeReadinessResult } from '../utils/readiness';

interface ReadinessPanelProps {
  readiness: ScopeReadinessResult;
  onComposeEmail: () => void;
  onOpenPresentation: () => void;
}

export function ReadinessPanel({
  readiness,
  onComposeEmail,
  onOpenPresentation,
}: ReadinessPanelProps) {
  const barColor =
    readiness.tone === 'green'
      ? 'bg-[#166534] dark:bg-[#4ADE80]'
      : readiness.tone === 'amber'
      ? 'bg-[#B45309] dark:bg-[#F0B45A]'
      : 'bg-[#B83B28] dark:bg-[#F28473]';

  const statusColor =
    readiness.tone === 'green'
      ? 'text-[#166534] dark:text-[#4ADE80]'
      : readiness.tone === 'amber'
      ? 'text-[#9A5B13] dark:text-[#F0B45A]'
      : 'text-[#B83B28] dark:text-[#F28473]';

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="mb-5 border border-[#E2E0D8] bg-[#FFFFFF] dark:border-[#262C38] dark:bg-[#151922]"
      aria-label="Scope readiness summary"
    >
      <div className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          {/* Score readout + horizontal progress meter */}
          <div className="w-full shrink-0 sm:w-44">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-bold leading-none text-[#14181F] tabular-nums dark:text-[#F1F3F5]">
                {readiness.score}
                <span className="ml-0.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                  / 100
                </span>
              </span>
              <span className={`text-xs font-semibold ${statusColor}`}>
                {readiness.label}
              </span>
            </div>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden bg-[#EFEDE6] dark:bg-[#262C38]"
              role="progressbar"
              aria-valuenow={readiness.score}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Scope readiness score"
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${readiness.score}%` }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className={`h-full ${barColor}`}
              />
            </div>
          </div>

          <div className="hidden h-10 w-px shrink-0 bg-[#E2E0D8] sm:block dark:bg-[#262C38]" aria-hidden="true" />

          <div className="min-w-0">
            <p className="max-w-2xl text-sm leading-snug text-[#14181F] dark:text-[#F1F3F5]">
              {readiness.summary}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {readiness.formulaNote}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onComposeEmail}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E0D8] bg-[#F7F6F2] px-3.5 py-2 text-xs font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] dark:border-[#262C38] dark:bg-[#1C2230] dark:text-[#F1F3F5] dark:hover:bg-[#262C38]"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Draft client email
          </button>
          <button
            type="button"
            onClick={onOpenPresentation}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#14181F] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#262C38] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
          >
            <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
            Present brief
          </button>
        </div>
      </div>

      {readiness.signals.length > 0 && (
        <div className="grid grid-cols-1 gap-3 border-t border-[#E2E0D8] bg-[#F7F6F2]/60 px-5 py-3 sm:grid-cols-2 lg:grid-cols-3 dark:border-[#262C38] dark:bg-[#0E1116]/40">
          {readiness.signals.slice(0, 3).map((sig) => (
            <div key={sig.id} className="flex items-start gap-2 text-xs">
              {sig.severity === 'green' ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#166534] dark:text-[#4ADE80]" aria-hidden="true" />
              ) : sig.severity === 'amber' ? (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A5B13] dark:text-[#F0B45A]" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B83B28] dark:text-[#F28473]" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="font-medium text-[#14181F] dark:text-[#F1F3F5]">{sig.title}</p>
                <p className="text-slate-500 dark:text-slate-400">{sig.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.section>
  );
}
