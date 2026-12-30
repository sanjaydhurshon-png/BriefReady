import { ChangeEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileUp,
  Lock,
  MessageSquarePlus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { SAMPLE_REQUESTS, SampleRequest } from '../data/samples';
import {
  createEmptyThreadMessage,
  formatThreadMessages,
  ThreadMessage,
} from '../utils/threadFormatter';

interface RequestInputStepProps {
  originalRequest: string;
  hasAnalyzed: boolean;
  isOutOfDate: boolean;
  onChangeRequest: (text: string) => void;
  onLoadSample: (sample: SampleRequest) => void;
  onClearRequest: () => void;
  onGenerate: () => void;
  onGoToReview: () => void;
}

export function RequestInputStep({
  originalRequest,
  hasAnalyzed,
  isOutOfDate,
  onChangeRequest,
  onLoadSample,
  onClearRequest,
  onGenerate,
  onGoToReview,
}: RequestInputStepProps) {
  const [touchedBlank, setTouchedBlank] = useState(false);
  const [inputMode, setInputMode] = useState<'single' | 'thread'>('single');
  const [threadMessages, setThreadMessages] = useState<ThreadMessage[]>([
    createEmptyThreadMessage(1),
    createEmptyThreadMessage(2),
  ]);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isBlank = originalRequest.trim().length === 0;
  const charCount = originalRequest.length;
  const lineCount = originalRequest.length === 0 ? 0 : originalRequest.split('\n').length;

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(txt|md|markdown)$/i.test(file.name)) {
      setUploadNotice('Please pick a plain text or notes file (.txt or .md).');
      e.target.value = '';
      return;
    }
    if (file.size > 200_000) {
      setUploadNotice('File is larger than 200 KB. Paste only the relevant request text.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onChangeRequest(content);
      setInputMode('single');
      setTouchedBlank(false);
      setUploadNotice(`Loaded ${file.name}.`);
    };
    reader.onerror = () => {
      setUploadNotice('Could not read that file. Please copy and paste its text.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const syncThreadToRequest = (next: ThreadMessage[]) => {
    setThreadMessages(next);
    const combined = formatThreadMessages(next);
    onChangeRequest(combined);
    if (touchedBlank && combined.trim().length > 0) {
      setTouchedBlank(false);
    }
  };

  const handleGenerateClick = () => {
    if (isBlank) {
      setTouchedBlank(true);
      return;
    }
    setTouchedBlank(false);
    onGenerate();
  };

  return (
    <div className="br-step-enter mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#14181F] sm:text-3xl dark:text-[#F1F3F5]">
            Original client request
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Paste a chat message, email, or call note exactly as written. Every extracted item stays linked to its exact line and quote.
          </p>
        </div>

        {hasAnalyzed && (
          <button
            type="button"
            onClick={onGoToReview}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Back to review
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {isOutOfDate && hasAnalyzed && (
        <div
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300/80 bg-amber-50/70 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-100"
          role="status"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <span>
              The original request changed after your last draft was generated. Reanalyse to update the brief, or return to keep your current edits.
            </span>
          </div>
          <button
            type="button"
            onClick={handleGenerateClick}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reanalyse
          </button>
        </div>
      )}

      {/* Input mode toggle & file upload */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900" role="tablist" aria-label="Input mode">
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'single'}
            onClick={() => setInputMode('single')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              inputMode === 'single'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Single paste
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'thread'}
            onClick={() => setInputMode('thread')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              inputMode === 'thread'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            Message thread
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.markdown,text/plain,text/markdown"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131D31] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            Upload text file
          </button>
        </div>
      </div>

      {uploadNotice && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400" role="status">
          {uploadNotice}
        </p>
      )}

      {/* Main textarea or multi-message thread card */}
      {inputMode === 'single' ? (
        <div className="mt-3 rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] dark:border-[#262C38] dark:bg-[#151922]">
          <div className="flex items-center justify-between border-b border-[#E2E0D8] px-4 py-2.5 dark:border-[#262C38]">
            <label
              htmlFor="client-request-input"
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Client message or email
            </label>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {lineCount > 0 ? `${lineCount} ${lineCount === 1 ? 'line' : 'lines'}` : ''}
              </span>
              {originalRequest.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClearRequest();
                    setUploadNotice(null);
                    setTouchedBlank(false);
                  }}
                  className="text-xs font-medium text-slate-500 transition-colors hover:text-[#C94A38] dark:text-slate-400 dark:hover:text-[#F48371]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            id="client-request-input"
            value={originalRequest}
            onChange={(e) => {
              onChangeRequest(e.target.value);
              if (touchedBlank && e.target.value.trim().length > 0) {
                setTouchedBlank(false);
              }
            }}
            placeholder="Paste the client's email, chat message, or call notes here…"
            rows={10}
            aria-describedby="request-validation-hint"
            aria-invalid={touchedBlank && isBlank}
            className="block w-full resize-y rounded-b-lg bg-transparent px-4 py-4 font-sans text-[15px] leading-relaxed text-[#14181F] placeholder:text-slate-400 outline-none dark:text-[#F1F3F5] dark:placeholder:text-slate-500"
          />
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {threadMessages.map((msg, idx) => (
            <div
              key={msg.id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#131D31]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={msg.sender}
                    aria-label={`Sender for message ${idx + 1}`}
                    onChange={(e) => {
                      const next = threadMessages.map((m) =>
                        m.id === msg.id ? { ...m, sender: e.target.value } : m
                      );
                      syncThreadToRequest(next);
                    }}
                    placeholder="Sender (e.g. Maya)"
                    className="w-36 rounded-md border border-slate-200 bg-transparent px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={msg.timestamp}
                    aria-label={`Timestamp for message ${idx + 1}`}
                    onChange={(e) => {
                      const next = threadMessages.map((m) =>
                        m.id === msg.id ? { ...m, timestamp: e.target.value } : m
                      );
                      syncThreadToRequest(next);
                    }}
                    placeholder="Optional date/time"
                    className="w-36 rounded-md border border-slate-200 bg-transparent px-2 py-1 text-xs text-slate-600 outline-none focus:border-indigo-500 dark:border-slate-700 dark:text-slate-300"
                  />
                </div>
                {threadMessages.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove message ${idx + 1}`}
                    onClick={() => {
                      const next = threadMessages.filter((m) => m.id !== msg.id);
                      syncThreadToRequest(next);
                    }}
                    className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#C94A38] dark:hover:bg-slate-800 dark:hover:text-[#F48371]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <textarea
                value={msg.body}
                rows={3}
                aria-label={`Message ${idx + 1} text`}
                onChange={(e) => {
                  const next = threadMessages.map((m) =>
                    m.id === msg.id ? { ...m, body: e.target.value } : m
                  );
                  syncThreadToRequest(next);
                }}
                placeholder="Paste this message exactly as sent…"
                className="mt-2.5 block w-full resize-y bg-transparent text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          ))}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setThreadMessages((prev) => [...prev, createEmptyThreadMessage(prev.length + 1)])
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500 dark:hover:text-indigo-300"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add message
            </button>
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {lineCount} {lineCount === 1 ? 'line' : 'lines'} total
            </span>
          </div>
        </div>
      )}

      {/* Validation & primary CTA row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div id="request-validation-hint" className="min-h-[20px] text-xs">
          {isBlank ? (
            <span className={touchedBlank ? 'inline-flex items-center gap-1.5 font-medium text-[#B83B28] dark:text-[#F28473]' : 'text-slate-500 dark:text-slate-400'}>
              {touchedBlank && <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              Paste a client message above, or try one of the examples below.
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Your message stays private on your device.
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleGenerateClick}
          className="inline-flex items-center gap-2 rounded-md bg-[#1E40AF] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
        >
          {hasAnalyzed ? 'Reanalyse request' : 'Analyse request'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Optional sample requests — placed quietly below the main task */}
      <div className="mt-10 border-t border-[#E2E0D8] pt-6 dark:border-[#262C38]">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Or try an example request
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                const isCustomText =
                  originalRequest.trim().length > 0 &&
                  !SAMPLE_REQUESTS.some((s) => s.text.trim() === originalRequest.trim());
                if (
                  isCustomText &&
                  !window.confirm('Replace your current message with this example?')
                ) {
                  return;
                }
                setTouchedBlank(false);
                setInputMode('single');
                onLoadSample(sample);
              }}
              className="group rounded-lg border border-[#E2E0D8] bg-[#FFFFFF] px-3.5 py-3 text-left transition-colors hover:border-[#1E40AF] dark:border-[#262C38] dark:bg-[#151922] dark:hover:border-[#60A5FA]"
            >
              <div className="text-sm font-medium text-[#14181F] group-hover:text-[#1E40AF] dark:text-[#F1F3F5] dark:group-hover:text-[#60A5FA]">
                {sample.label}
              </div>
              <div className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
                {sample.description}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
