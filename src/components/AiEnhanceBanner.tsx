import { useState } from 'react';
import { Check, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { AiEnhanceSuggestions, AiHealthStatus, requestAiEnhancement } from '../services/aiEnhance';

interface AiEnhanceBannerProps {
  originalRequest: string;
  aiHealth: AiHealthStatus | null;
  onApplySuggestions: (suggestions: AiEnhanceSuggestions) => void;
}

export function AiEnhanceBanner({
  originalRequest,
  aiHealth,
  onApplySuggestions,
}: AiEnhanceBannerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiEnhanceSuggestions | null>(null);

  const available = Boolean(aiHealth?.available);

  const handleEnhance = async () => {
    if (!originalRequest.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const suggestions = await requestAiEnhancement(originalRequest);
      setResult(suggestions);
    } catch {
      setError('Could not get extra suggestions right now. You can keep editing your brief.');
    } finally {
      setLoading(false);
    }
  };

  const totalNew = result
    ? result.confirmed.length +
      result.unclear.length +
      result.missing.length +
      result.questions.length
    : 0;

  return (
    <div className="mt-4 rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] px-4 py-3.5 dark:border-[#262C38] dark:bg-[#151922]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-[#14181F] dark:text-[#F1F3F5]">
              Extra AI review
            </span>{' '}
            {available ? (
              <span>
                — every suggestion is checked against the client&apos;s exact words before it&apos;s added.
              </span>
            ) : (
              <span>
                — using the built-in quick review right now.
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleEnhance}
          disabled={!available || loading || !originalRequest.trim()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#E2E0D8] bg-[#F7F6F2] px-3 py-1.5 text-xs font-medium text-[#14181F] transition-colors hover:bg-[#EFEDE6] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#262C38] dark:bg-[#1C2230] dark:text-[#F1F3F5] dark:hover:bg-[#262C38]"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Checking message…
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Get AI suggestions
            </>
          )}
        </button>
      </div>

      {error && (
        <p className="mt-2.5 text-xs font-medium text-[#B83B28] dark:text-[#F28473]" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-100">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#166534] dark:text-[#4ADE80]" aria-hidden="true" />
            <span>
              Found <strong>{totalNew}</strong> {totalNew === 1 ? 'suggestion' : 'suggestions'} backed by the client&apos;s exact words
              {result.rejectedCount > 0
                ? ` (${result.rejectedCount} skipped because they didn't match the message)`
                : ''}.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onApplySuggestions(result);
                setResult(null);
              }}
              disabled={totalNew === 0}
              className="inline-flex items-center gap-1 rounded-md bg-[#166534] px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-45 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Add to brief
            </button>
            <button
              type="button"
              onClick={() => setResult(null)}
              className="text-xs font-medium text-[#166534] hover:underline dark:text-emerald-300"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
