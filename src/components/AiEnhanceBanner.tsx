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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not run AI enhancement.');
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
    <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-[#131D31]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Optional AI assist
            </span>{' '}
            {available ? (
              <span>
                ({aiHealth?.model || 'Gemini'}) — every AI suggestion is strictly verified against your exact source quotes before merging.
              </span>
            ) : (
              <span>
                — running in local rule-based mode. Start the API server with <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] dark:bg-slate-800">GEMINI_API_KEY</code> to enable opt-in AI enhancement.
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleEnhance}
          disabled={!available || loading || !originalRequest.trim()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Verifying quotes…
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Enhance with AI
            </>
          )}
        </button>
      </div>

      {error && (
        <p className="mt-2.5 text-xs font-medium text-[#C94A38] dark:text-[#F48371]" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-100">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              Verified <strong>{totalNew}</strong> grounded {totalNew === 1 ? 'item' : 'items'}
              {result.confirmed.length > 0 ? ` · ${result.confirmed.length} req` : ''}
              {result.unclear.length > 0 ? ` · ${result.unclear.length} unclear` : ''}
              {result.missing.length > 0 ? ` · ${result.missing.length} decision` : ''}
              {result.questions.length > 0 ? ` · ${result.questions.length} Q` : ''}
              {result.rejectedCount > 0
                ? ` (${result.rejectedCount} ungrounded AI ${result.rejectedCount === 1 ? 'item' : 'items'} rejected)`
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
              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-45 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Merge verified items
            </button>
            <button
              type="button"
              onClick={() => setResult(null)}
              className="text-xs font-medium text-emerald-800 hover:underline dark:text-emerald-300"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
