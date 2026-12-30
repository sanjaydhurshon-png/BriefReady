import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ClientQuestion } from '../types/brief';

interface QuestionsPanelProps {
  questions: ClientQuestion[];
  onAdd: (text: string) => void;
  onUpdate: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, direction: 'up' | 'down') => void;
  onCopyQuestions: () => void;
}

const ORIGIN_LABEL: Record<ClientQuestion['origin'], string> = {
  conflict: 'Conflict',
  unclear: 'Unclear wording',
  missing: 'Missing decision',
  reviewer: 'Added by reviewer',
};

export function QuestionsPanel({
  questions,
  onAdd,
  onUpdate,
  onDelete,
  onMove,
  onCopyQuestions,
}: QuestionsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newQuestion, setNewQuestion] = useState('');

  const startEdit = (q: ClientQuestion) => {
    setEditingId(q.id);
    setEditValue(q.text);
  };

  const commitEdit = () => {
    if (editingId && editValue.trim()) {
      onUpdate(editingId, editValue.trim());
    }
    setEditingId(null);
    setEditValue('');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    onAdd(newQuestion.trim());
    setNewQuestion('');
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Concise questions derived from unclear wording, conflicts, and open decisions.
        </p>
        <button
          type="button"
          onClick={onCopyQuestions}
          disabled={questions.length === 0}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Copy questions
        </button>
      </div>

      {questions.length === 0 ? (
        <p className="py-3 text-sm text-slate-500 dark:text-slate-400">
          No open questions listed. Add one below if needed.
        </p>
      ) : (
        <ol className="divide-y divide-slate-200/70 dark:divide-slate-800">
          {questions.map((q, idx) => {
            const isEditing = editingId === q.id;
            return (
              <li key={q.id} className="flex items-start gap-3 py-3 first:pt-1">
                <span className="mt-0.5 w-5 shrink-0 font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
                  {idx + 1}.
                </span>

                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editValue}
                        autoFocus
                        aria-label="Edit client question"
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="min-w-0 flex-1 rounded-md border border-indigo-500 bg-white px-2.5 py-1 text-sm text-slate-900 outline-none dark:bg-[#0B1120] dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={commitEdit}
                        aria-label="Save question"
                        className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel edit"
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm leading-snug text-slate-900 dark:text-slate-100">
                        {q.text}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {ORIGIN_LABEL[q.origin]}
                      </p>
                    </>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onMove(q.id, 'up')}
                      disabled={idx === 0}
                      aria-label={`Move question ${idx + 1} up`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMove(q.id, 'down')}
                      disabled={idx === questions.length - 1}
                      aria-label={`Move question ${idx + 1} down`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(q)}
                      aria-label={`Edit question ${idx + 1}`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(q.id)}
                      aria-label={`Delete question ${idx + 1}`}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-[#C94A38] dark:hover:bg-red-950/40 dark:hover:text-[#F48371]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-2 border-t border-slate-200/80 pt-4 sm:flex-row dark:border-slate-800">
        <input
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder="Add a question for the client…"
          aria-label="New client question"
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={!newQuestion.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#1E40AF] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E3A8A] disabled:opacity-40 dark:bg-[#3B82F6] dark:text-[#0E1116] dark:hover:bg-[#60A5FA]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </button>
      </form>
    </div>
  );
}
