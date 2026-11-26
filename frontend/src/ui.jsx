import { Loader2, X } from 'lucide-react';

export const STATUS_ORDER = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
export const TRANSITIONS = {
  OPEN: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  IN_PROGRESS: ['OPEN', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['IN_PROGRESS', 'CLOSED'],
  CLOSED: [],
};
export const STATUS = {
  OPEN: { label: 'Open', color: '#3b82f6' },
  IN_PROGRESS: { label: 'In progress', color: '#d97706' },
  RESOLVED: { label: 'Resolved', color: '#16a34a' },
  CLOSED: { label: 'Closed', color: '#64748b' },
};
export const PRIORITY = {
  LOW: { label: 'Low', color: '#64748b' },
  MEDIUM: { label: 'Medium', color: '#3b82f6' },
  HIGH: { label: 'High', color: '#ea580c' },
  URGENT: { label: 'Urgent', color: '#dc2626' },
};
export const CATEGORIES = ['TECHNICAL', 'BILLING', 'ACCOUNT', 'GENERAL', 'OTHER'];
export const label = (s = '') => s.charAt(0) + s.slice(1).toLowerCase().replace('_', ' ');

const tint = (c) => ({ color: c, background: `color-mix(in srgb, ${c} 15%, transparent)` });

export const StatusBadge = ({ status }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium" style={tint(STATUS[status].color)}>
    <i className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS[status].color }} />
    {STATUS[status].label}
  </span>
);

export const PriorityBadge = ({ priority }) => (
  <span className="whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium" style={tint(PRIORITY[priority].color)}>
    {PRIORITY[priority].label}
  </span>
);

export const inputCls =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25';

export function Button({ variant = 'primary', loading, className = '', children, ...p }) {
  const styles = {
    primary: 'bg-accent text-accent-ink hover:opacity-90',
    ghost: 'border border-line bg-surface text-ink hover:bg-soft',
    danger: 'border border-red-500/40 text-red-600 hover:bg-red-500/10 dark:text-red-400',
  };
  return (
    <button
      disabled={loading || p.disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...p}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export const Spinner = () => (
  <div className="flex justify-center py-16 text-muted"><Loader2 className="h-6 w-6 animate-spin" /></div>
);

export const Empty = ({ icon: Icon, title, hint, children }) => (
  <div className="flex flex-col items-center px-6 py-16 text-center">
    <div className="mb-3 rounded-full bg-soft p-3 text-accent"><Icon className="h-6 w-6" /></div>
    <p className="font-display text-lg font-medium">{title}</p>
    {hint && <p className="mt-1 max-w-sm text-sm text-muted">{hint}</p>}
    <div className="mt-4">{children}</div>
  </div>
);

export function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className="rise max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-soft"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function timeAgo(date) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(date)) / 1000));
  const u = [[31536000, 'y'], [2592000, 'mo'], [86400, 'd'], [3600, 'h'], [60, 'm']];
  for (const [n, l] of u) if (s >= n) return `${Math.floor(s / n)}${l} ago`;
  return 'just now';
}

export const Avatar = ({ name = '?', admin }) => (
  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${admin ? 'bg-accent text-accent-ink' : 'bg-soft text-accent'}`}>
    {name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
  </span>
);
