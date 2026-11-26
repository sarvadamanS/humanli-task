import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Inbox, MessageSquare, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api';
import TicketForm from '../TicketForm';
import { Button, Empty, inputCls, label, Modal, PRIORITY, PriorityBadge, Spinner, STATUS, StatusBadge, timeAgo } from '../ui';

export default function Tickets({ admin }) {
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', sort: 'createdAt', order: 'desc' });
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => { const t = setTimeout(() => { setDebounced(filters.search); setPage(1); }, 350); return () => clearTimeout(t); }, [filters.search]);

  const load = () =>
    api(admin ? '/admin/tickets' : '/tickets', { params: { ...filters, search: debounced, page, limit: 8 } })
      .then(setRes).catch((e) => toast.error(e.message));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [debounced, page, filters.status, filters.priority, filters.sort, filters.order, admin]);

  const setF = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); setPage(1); };
  const create = async (body) => {
    try { await api('/tickets', { method: 'POST', body }); toast.success('Ticket created'); setCreating(false); load(); }
    catch (e) { toast.error(e.message); }
  };
  const filtered = filters.search || filters.status || filters.priority;

  return (
    <div className="rise">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{admin ? 'All tickets' : 'My tickets'}</h1>
          <p className="mt-1 text-sm text-muted">{admin ? 'Triage requests from every user.' : 'Everything you have raised with support.'}</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />New ticket</Button>
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
          <input className={`${inputCls} pl-9`} placeholder="Search by title or description" value={filters.search} onChange={setF('search')} aria-label="Search tickets" />
        </div>
        <select className={inputCls} value={filters.status} onChange={setF('status')} aria-label="Filter by status">
          <option value="">All statuses</option>
          {Object.keys(STATUS).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
        </select>
        <select className={inputCls} value={filters.priority} onChange={setF('priority')} aria-label="Filter by priority">
          <option value="">All priorities</option>
          {Object.keys(PRIORITY).map((p) => <option key={p} value={p}>{PRIORITY[p].label}</option>)}
        </select>
        <select className={inputCls} value={`${filters.sort}:${filters.order}`} aria-label="Sort tickets"
          onChange={(e) => { const [sort, order] = e.target.value.split(':'); setFilters({ ...filters, sort, order }); setPage(1); }}>
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="priority:desc">Highest priority</option>
          <option value="updatedAt:desc">Recently updated</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {!res ? <Spinner /> : res.data.length === 0 ? (
          <Empty icon={Inbox} title={filtered ? 'No tickets match these filters' : 'No tickets yet'}
            hint={filtered ? 'Try clearing the search or changing a filter.' : 'Raise a ticket and our team will pick it up.'}>
            {!filtered && <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />Create your first ticket</Button>}
          </Empty>
        ) : res.data.map((t) => (
          <Link key={t.id} to={`/tickets/${t.id}`} className="flex items-center gap-4 border-b border-line px-4 py-3.5 transition last:border-0 hover:bg-soft">
            <i className="h-9 w-1 shrink-0 rounded-full" style={{ background: STATUS[t.status].color }} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{t.title}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                {admin && <span>{t.createdBy.name}</span>}
                <span>{label(t.category)}</span>
                <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" />{t._count.comments}</span>
                <span>{timeAgo(t.createdAt)}</span>
              </p>
            </div>
            <div className="hidden items-center gap-2 sm:flex"><PriorityBadge priority={t.priority} /><StatusBadge status={t.status} /></div>
            <div className="flex flex-col items-end gap-1 sm:hidden"><StatusBadge status={t.status} /></div>
          </Link>
        ))}
      </div>

      {res && res.meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-muted">
          <span>Page {res.meta.page} of {res.meta.totalPages} ({res.meta.total} tickets)</span>
          <div className="flex gap-2">
            <Button variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="ghost" disabled={page >= res.meta.totalPages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      {creating && <Modal title="New ticket" onClose={() => setCreating(false)}><TicketForm submitLabel="Create ticket" onSubmit={create} /></Modal>}
    </div>
  );
}
