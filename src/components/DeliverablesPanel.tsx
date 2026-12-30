import { useState } from 'react';
import { Check, Info, Pencil, Plus, Trash2, X } from 'lucide-react';
import { DeliverableItem } from '../types/brief';

interface DeliverablesPanelProps {
  items: DeliverableItem[];
  onToggle: (id: string) => void;
  onUpdate: (id: string, text: string) => void;
  onRemove: (id: string) => void;
  onAdd: (text: string, group: 'stated' | 'proposed') => void;
}

export function DeliverablesPanel({
  items,
  onToggle,
  onUpdate,
  onRemove,
  onAdd,
}: DeliverablesPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newText, setNewText] = useState('');
  const [newGroup, setNewGroup] = useState<'stated' | 'proposed'>('stated');

  const stated = items.filter((d) => d.group === 'stated');
  const proposed = items.filter((d) => d.group === 'proposed');

  const startEdit = (item: DeliverableItem) => {
    setEditingId(item.id);
    setEditValue(item.text);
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
    if (!newText.trim()) return;
    onAdd(newText.trim(), newGroup);
    setNewText('');
  };

  const renderRow = (item: DeliverableItem) => {
    const isEditing = editingId === item.id;

    return (
      <li
        key={item.id}
        className="flex items-start gap-3 py-3 first:pt-1"
      >
        <input
          type="checkbox"
          id={`deliv-${item.id}`}
          checked={item.checked}
          onChange={() => onToggle(item.id)}
          className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-indigo-600 accent-indigo-600 dark:border-slate-600"
        />

        <div className="min-w-0 flex-1">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editValue}
                autoFocus
                aria-label="Edit deliverable"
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
                aria-label="Save deliverable"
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
              <label
                htmlFor={`deliv-${item.id}`}
                className={`block cursor-pointer text-sm leading-snug ${
                  item.checked
                    ? 'text-slate-500 line-through dark:text-slate-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {item.text}
              </label>
              {item.note && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {item.note}
                </p>
              )}
              {item.checked && (
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Task checked — still needs client approval before final sign-off.
                </p>
              )}
            </>
          )}
        </div>

        {!isEditing && (
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => startEdit(item)}
              aria-label={`Rename ${item.text}`}
              className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.text}`}
              className="rounded p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-[#C94A38] dark:hover:bg-red-950/40 dark:hover:text-[#F48371]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </li>
    );
  };

  return (
    <div>
      <p className="mb-4 flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          A checked box marks task progress only — it does not indicate client approval.
        </span>
      </p>

      {stated.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            Based on stated requirements
          </p>
          <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
            {stated.map(renderRow)}
          </ul>
        </div>
      )}

      {proposed.length > 0 && (
        <div className={stated.length > 0 ? 'mt-5 border-t border-slate-200/80 pt-4 dark:border-slate-800' : ''}>
          <p className="mb-1 text-xs font-medium text-amber-800 dark:text-amber-300">
            Proposed — needs client approval
          </p>
          <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
            {proposed.map(renderRow)}
          </ul>
        </div>
      )}

      {items.length === 0 && (
        <p className="py-3 text-sm text-slate-500 dark:text-slate-400">
          No deliverables listed yet. Add one below.
        </p>
      )}

      <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-2 border-t border-slate-200/80 pt-4 sm:flex-row dark:border-slate-800">
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add a deliverable item…"
          aria-label="New deliverable text"
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        <select
          value={newGroup}
          onChange={(e) => setNewGroup(e.target.value as 'stated' | 'proposed')}
          aria-label="Deliverable classification"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200"
        >
          <option value="stated">Stated requirement</option>
          <option value="proposed">Proposed — needs approval</option>
        </select>
        <button
          type="submit"
          disabled={!newText.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </button>
      </form>
    </div>
  );
}
