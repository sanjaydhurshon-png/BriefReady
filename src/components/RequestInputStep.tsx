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
      setUploadNotice('Please choose a .txt or .md file.');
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
      setUploadNotice(`Loaded ${file.name} (${content.length.toLocaleString()} chars).`);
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
          <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            01 — Paste request
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            Original client request
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Paste a chat message, email, or call note exactly as the client wrote it. Line breaks and wording are preserved verbatim so every extracted item can link back to its quote.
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

      {/* Sample request picker */}
      <div className="mt-6">
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Load a sample request
        </p>
        <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setTouchedBlank(false);
                onLoadSample(sample);
              }}
              className="group rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-left transition-colors hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-slate-800 dark:bg-[#131D31] dark:hover:border-indigo-500/70 dark:hover:bg-indigo-950/20"
            >
              <div className="text-sm font-medium text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
                {sample.label}
              </div>
              <div className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
                {sample.description}
              </div>
            </button>
          ))}
        </div>
      </div>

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
            Upload .txt / .md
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
        <div className="mt-3 rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#131D31]">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-2.5 dark:border-slate-800">
            <label
              htmlFor="client-request-input"
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Client message or email (plain text only)
            </label>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {charCount.toLocaleString()} {charCount === 1 ? 'char' : 'chars'}
                {lineCount > 0 ? ` · ${lineCount} ${lineCount === 1 ? 'line' : 'lines'}` : ''}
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
            placeholder="Example: Build a modern website quickly."
            rows={11}
            aria-describedby="request-validation-hint"
            aria-invalid={touchedBlank && isBlank}
            className="block w-full resize-y rounded-b-xl bg-transparent px-4 py-4 font-sans text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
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
                placeholder="Paste this email or chat message verbatim…"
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
              Combined: {charCount.toLocaleString()} chars · {lineCount} lines
            </span>
          </div>
        </div>
      )}

      {/* Validation & primary CTA row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div id="request-validation-hint" className="min-h-[20px] text-xs">
          {isBlank ? (
            <span className={touchedBlank ? 'inline-flex items-center gap-1.5 font-medium text-[#C94A38] dark:text-[#F48371]' : 'text-slate-500 dark:text-slate-400'}>
              {touchedBlank && <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              Paste a client message or load a sample above to generate a draft.
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Analysed locally in your browser. HTML and scripts stay plain text.
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleGenerateClick}
          disabled={isBlank}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {hasAnalyzed ? 'Reanalyse draft' : 'Generate draft'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
