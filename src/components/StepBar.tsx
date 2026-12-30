import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { WorkflowStep } from '../types/brief';

interface StepBarProps {
  activeStep: WorkflowStep;
  hasAnalyzed: boolean;
  onSelectStep: (step: WorkflowStep) => void;
}

const STEPS: Array<{ step: WorkflowStep; num: string; label: string }> = [
  { step: 1, num: '1', label: 'Paste request' },
  { step: 2, num: '2', label: 'Review brief' },
  { step: 3, num: '3', label: 'Copy and share' },
];

export function StepBar({ activeStep, hasAnalyzed, onSelectStep }: StepBarProps) {
  return (
    <div className="border-b border-[#E2E0D8] bg-[#FFFFFF] px-4 sm:px-6 dark:border-[#262C38] dark:bg-[#151922]">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Brief workflow steps">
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
                className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap py-3 text-xs font-medium transition-colors sm:text-sm ${
                  isActive
                    ? 'text-[#14181F] dark:text-[#F1F3F5]'
                    : disabled
                    ? 'cursor-not-allowed text-slate-400 dark:text-slate-600'
                    : 'text-slate-500 hover:text-[#14181F] dark:text-slate-400 dark:hover:text-[#F1F3F5]'
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums transition-colors ${
                    isActive
                      ? 'bg-[#1E40AF] text-white dark:bg-[#60A5FA] dark:text-[#0E1116]'
                      : disabled
                      ? 'border border-slate-200 text-slate-400 dark:border-slate-700 dark:text-slate-600'
                      : 'border border-[#E2E0D8] text-slate-500 dark:border-[#262C38] dark:text-slate-400'
                  }`}
                >
                  {s.num}
                </span>
                <span>{s.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="workflow-step-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1E40AF] dark:bg-[#60A5FA]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <p className="hidden items-center gap-1.5 py-2 text-xs text-slate-500 md:inline-flex dark:text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#166534] dark:text-[#4ADE80]" aria-hidden="true" />
          Every point links back to the client&apos;s exact words.
        </p>
      </div>
    </div>
  );
}
