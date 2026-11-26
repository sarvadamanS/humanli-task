import { useState } from 'react';
import { Button, CATEGORIES, inputCls, label, PRIORITY } from './ui';

export default function TicketForm({ initial, submitLabel, onSubmit }) {
  const [f, setF] = useState({ title: '', description: '', category: 'GENERAL', priority: 'MEDIUM', ...initial });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await onSubmit({ title: f.title, description: f.description, category: f.category, priority: f.priority }); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-medium">Title
        <input className={`${inputCls} mt-1.5`} value={f.title} onChange={set('title')} required minLength={3} maxLength={120} placeholder="What do you need help with?" />
      </label>
      <label className="block text-sm font-medium">Description
        <textarea className={`${inputCls} mt-1.5 min-h-32`} value={f.description} onChange={set('description')} required minLength={10} maxLength={5000} placeholder="Include what you expected, what happened, and any error messages." />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">Category
          <select className={`${inputCls} mt-1.5`} value={f.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">Priority
          <select className={`${inputCls} mt-1.5`} value={f.priority} onChange={set('priority')}>
            {Object.keys(PRIORITY).map((p) => <option key={p} value={p}>{PRIORITY[p].label}</option>)}
          </select>
        </label>
      </div>
      <Button type="submit" loading={busy} className="w-full">{submitLabel}</Button>
    </form>
  );
}
