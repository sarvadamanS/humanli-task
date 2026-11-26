import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api';
import { useAuth } from '../auth';
import { PRIORITY, PriorityBadge, Spinner, STATUS, STATUS_ORDER, StatusBadge, timeAgo } from '../ui';

const count = (rows, key) => rows.reduce((a, r) => ({ ...a, [r[key]]: (a[r[key]] || 0) + 1 }), {});

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [d, setD] = useState(null);

  useEffect(() => {
    (async () => {
      if (isAdmin) {
        const [s, r] = await Promise.all([api('/admin/stats'), api('/admin/tickets', { params: { limit: 6 } })]);
        setD({ byStatus: s.data.byStatus, byPriority: s.data.byPriority, total: s.data.total, last7: s.data.createdLast7Days, unassigned: s.data.unassignedActive, recent: r.data });
      } else {
        const r = await api('/tickets', { params: { limit: 100 } });
        setD({ byStatus: count(r.data, 'status'), byPriority: count(r.data, 'priority'), total: r.meta.total, recent: r.data.slice(0, 6) });
      }
    })().catch((e) => toast.error(e.message));
  }, [isAdmin]);

  if (!d) return <Spinner />;

  const active = (d.byStatus.OPEN || 0) + (d.byStatus.IN_PROGRESS || 0);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const maxP = Math.max(1, ...Object.values(d.byPriority));

  return (
    <div className="rise space-y-8">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{greet}, {user.name.split(' ')[0]}.</h1>
        <p className="mt-1.5 text-muted">
          {d.total === 0 ? (isAdmin ? 'No tickets have been raised yet.' : 'You have not raised any tickets yet.')
            : active === 0 ? 'Nothing is waiting on a reply right now.'
            : `${active} ${active === 1 ? 'ticket is' : 'tickets are'} ${isAdmin ? 'waiting on the team' : 'still being worked on'}.`}
          {isAdmin && d.unassigned > 0 && ` ${d.unassigned} still need an owner.`}
        </p>
      </div>

      <section aria-label="Tickets by status" className="rounded-xl border border-line bg-surface p-5">
        <div className="flex h-3 overflow-hidden rounded-full bg-soft">
          {STATUS_ORDER.map((s) => d.byStatus[s] ? <div key={s} title={`${STATUS[s].label}: ${d.byStatus[s]}`} style={{ width: `${(d.byStatus[s] / d.total) * 100}%`, background: STATUS[s].color }} /> : null)}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STATUS_ORDER.map((s) => (
            <div key={s}>
              <p className="flex items-center gap-2 text-sm text-muted"><i className="h-2 w-2 rounded-full" style={{ background: STATUS[s].color }} />{STATUS[s].label}</p>
              <p className="font-display text-2xl font-bold">{d.byStatus[s] || 0}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Recent tickets</h2>
            <Link to={isAdmin ? '/admin/tickets' : '/tickets'} className="text-sm font-medium text-accent hover:underline">View all</Link>
          </div>
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            {d.recent.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted">New tickets will show up here.</p>}
            {d.recent.map((t) => (
              <Link key={t.id} to={`/tickets/${t.id}`} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-soft">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="text-xs text-muted">{isAdmin ? `${t.createdBy.name} · ` : ''}{timeAgo(t.createdAt)}</p>
                </div>
                <StatusBadge status={t.status} />
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">By priority</h2>
          <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
            {Object.keys(PRIORITY).reverse().map((p) => (
              <div key={p}>
                <div className="mb-1.5 flex items-center justify-between text-sm"><PriorityBadge priority={p} /><span className="font-medium">{d.byPriority[p] || 0}</span></div>
                <div className="h-1.5 rounded-full bg-soft"><div className="h-full rounded-full" style={{ width: `${((d.byPriority[p] || 0) / maxP) * 100}%`, background: PRIORITY[p].color }} /></div>
              </div>
            ))}
            {isAdmin && <p className="border-t border-line pt-3 text-xs text-muted">{d.last7} new in the last 7 days</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
