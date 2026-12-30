import { motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Mail, Presentation } from 'lucide-react';
import { ScopeReadinessResult } from '../utils/readiness';

interface ReadinessPanelProps {
  readiness: ScopeReadinessResult;
  onComposeEmail: () => void;
  onOpenPresentation: () => void;
}

const RADIUS = 32;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ReadinessPanel({
  readiness,
  onComposeEmail,
  onOpenPresentation,
}: ReadinessPanelProps) {
  const dashOffset = CIRCUMFERENCE * (1 - readiness.score / 100);

  const strokeColor =
    readiness.tone === 'green'
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : readiness.tone === 'amber'
      ? 'stroke-amber-500 dark:stroke-amber-400'
      : 'stroke-[#C94A38] dark:stroke-[#F48371]';

  const labelColor =
    readiness.tone === 'green'
      ? 'text-emerald-800 dark:text-emerald-400'
      : readiness.tone === 'amber'
      ? 'text-amber-800 dark:text-amber-400'
      : 'text-[#C94A38] dark:text-[#F48371]';

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className="mb-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131D31]"
      aria-label="Scope readiness summary"
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          {/* Spring-animated radial progress ring */}
          <div className="relative h-20 w-20 shrink-0">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
              <circle
                cx="40"
                cy="40"
                r={RADIUS}
                fill="none"
                strokeWidth="7"
                className="stroke-slate-200/80 dark:stroke-slate-800"
              />
              <motion.circle
                cx="40"
                cy="40"
                r={RADIUS}
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                initial={{ strokeDashoffset: CIRCUMFERENCE }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                className={strokeColor}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-lg font-semibold leading-none text-slate-900 tabular-nums dark:text-slate-50">
                {readiness.score}
              </span>
              <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">/ 100</span>
            </div>
          </div>

          <div className="min-w-0">
            <p className={`text-xs font-semibold ${labelColor}`}>
              Scope readiness · {readiness.label}
            </p>
            <p className="mt-1 max-w-xl text-sm leading-snug text-slate-800 dark:text-slate-100">
              {readiness.summary}
            </p>
            <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {readiness.formulaNote}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onComposeEmail}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Draft client email
          </button>
          <button
            type="button"
            onClick={onOpenPresentation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
            Present brief
          </button>
        </div>
      </div>

      {readiness.signals.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-200/80 pt-3.5 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800">
          {readiness.signals.slice(0, 3).map((sig) => (
            <div key={sig.id} className="flex items-start gap-2 text-xs">
              {sig.severity === 'green' ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              ) : sig.severity === 'amber' ? (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C94A38] dark:text-[#F48371]" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="font-medium text-slate-900 dark:text-slate-100">{sig.title}</p>
                <p className="text-slate-500 dark:text-slate-400">{sig.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.section>
  );
}
