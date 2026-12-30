import { motion } from 'framer-motion';
import { Info } from 'lucide-react';
import { WorkflowStep } from '../types/brief';

interface StepBarProps {
  activeStep: WorkflowStep;
  hasAnalyzed: boolean;
  onSelectStep: (step: WorkflowStep) => void;
}

const STEPS: Array<{ step: WorkflowStep; num: string; label: string }> = [
  { step: 1, num: '01', label: 'Paste request' },
  { step: 2, num: '02', label: 'Review brief' },
  { step: 3, num: '03', label: 'Copy and share' },
];

export function StepBar({ activeStep, hasAnalyzed, onSelectStep }: StepBarProps) {
  return (
    <div className="border-b border-slate-200/80 bg-white/80 px-4 sm:px-6 dark:border-slate-800 dark:bg-[#0F172A]/80">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2.5">
        <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Brief workflow steps">
          {STEPS.map((s) => {
            const isActive = activeStep === s.step;
            const disabled = !hasAnalyzed && s.step !== 1;
            return (
              <button
                key={s.step}
                type="button"
                disabled={disabled}
                onClick={() => onSelectStep(s.step)}
                aria-current={isActive ? 'step' : undefined}
                className={`relative z-10 inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  isActive
                    ? 'text-white'
                    : disabled
                    ? 'cursor-not-allowed text-slate-400 dark:text-slate-600'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="workflow-step-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-lg bg-[#0F172A] dark:bg-indigo-500"
                  />
                )}
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-indigo-200 dark:text-indigo-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {s.num}
                </span>
                <span>{s.label}</span>
              </button>
            );
          })}
        </nav>

        <p className="hidden items-center gap-1.5 text-xs text-slate-500 md:inline-flex dark:text-slate-400">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Rule-based draft — review before sharing.
        </p>
      </div>
    </div>
  );
}
