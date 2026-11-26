import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, Pencil, Send, ShieldQuestion, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api';
import { useAuth } from '../auth';
import TicketForm from '../TicketForm';
import { Avatar, Button, Empty, inputCls, label, Modal, PRIORITY, PriorityBadge, Spinner, STATUS, STATUS_ORDER, StatusBadge, timeAgo, TRANSITIONS } from '../ui';

const describe = (a) => {
  const m = a.metadata || {};
  switch (a.eventType) {
    case 'TICKET_CREATED': return 'created the ticket';
    case 'TICKET_UPDATED': return `updated ${Object.keys(m.changes || {}).map(label).join(', ') || 'the ticket'}`;
    case 'STATUS_CHANGED': return `moved it from ${label(m.from)} to ${label(m.to)}`;
    case 'COMMENT_ADDED': return 'added a comment';
    case 'TICKET_RESOLVED': return 'marked it resolved';
    default: return a.eventType;
  }
};

function StatusRail({ status, canEdit, onChange }) {
  return (
    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Ticket status">
      {STATUS_ORDER.map((s, i) => {
        const current = s === status;
        const allowed = canEdit && TRANSITIONS[status].includes(s);
        const passed = STATUS_ORDER.indexOf(status) >= i;
        return (
          <button key={s} disabled={!allowed} onClick={() => onChange(s)} aria-pressed={current}
            title={allowed ? `Move to ${STATUS[s].label}` : STATUS[s].label}
            className="group flex flex-col items-center gap-1.5 text-center disabled:cursor-default">
            <span className="h-1.5 w-full rounded-full transition" style={{ background: passed ? STATUS[status].color : 'var(--line)', opacity: current ? 1 : passed ? 0.55 : 1 }} />
            <span className={`text-[11px] leading-tight ${current ? 'font-semibold text-ink' : 'text-muted'} ${allowed ? 'group-hover:text-accent' : ''}`}>{STATUS[s].label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function TicketDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user, isAdmin } = useAuth();
  const [t, setT] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [a, c, l] = await Promise.all([api(`/tickets/${id}`), api(`/tickets/${id}/comments`, { params: { limit: 100 } }), api(`/tickets/${id}/activity`)]);
      setT(a.data); setComments(c.data); setActivity(l.data);
    } catch { setMissing(true); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (missing) return <Empty icon={ShieldQuestion} title="Ticket not found" hint="It may have been deleted, or it belongs to another account."><Link to="/tickets"><Button variant="ghost">Back to tickets</Button></Link></Empty>;
  if (!t) return <Spinner />;

  const isOwner = t.createdById === user.id;
  const closed = t.status === 'CLOSED';
  const canModify = isAdmin || (isOwner && t.status === 'OPEN');

  const adminPatch = async (body, ok = 'Ticket updated') => {
    try { await api(`/admin/tickets/${id}`, { method: 'PATCH', body }); toast.success(ok); load(); } catch (e) { toast.error(e.message); }
  };
  const send = async (e) => {
    e.preventDefault();
    setSending(true);
    try { await api(`/tickets/${id}/comments`, { method: 'POST', body: { message: msg } }); setMsg(''); toast.success('Comment posted'); load(); }
    catch (err) { toast.error(err.message); } finally { setSending(false); }
  };
  const save = async (body) => {
    try { await api(`/tickets/${id}`, { method: 'PATCH', body }); toast.success('Ticket updated'); setEditing(false); load(); } catch (e) { toast.error(e.message); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this ticket and its comments? This cannot be undone.')) return;
    try { await api(`/tickets/${id}`, { method: 'DELETE' }); toast.success('Ticket deleted'); nav(isAdmin ? '/admin/tickets' : '/tickets'); } catch (e) { toast.error(e.message); }
  };

  const meta = [
    ['Category', label(t.category)],
    ['Requester', t.createdBy.name],
    ['Assigned to', t.assignedTo?.name || 'Unassigned'],
    ['Created', new Date(t.createdAt).toLocaleString()],
    ...(t.resolvedAt ? [['Resolved', new Date(t.resolvedAt).toLocaleString()]] : []),
  ];

  return (
    <div className="rise">
      <Link to={isAdmin ? '/admin/tickets' : '/tickets'} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Back to tickets</Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2"><StatusBadge status={t.status} /><PriorityBadge priority={t.priority} /></div>
            <h1 className="text-2xl font-bold">{t.title}</h1>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed text-ink/90">{t.description}</p>
            {canModify && (
              <div className="mt-4 flex gap-2">
                {isOwner && t.status === 'OPEN' && <Button variant="ghost" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />Edit</Button>}
                <Button variant="danger" onClick={remove}><Trash2 className="h-4 w-4" />Delete</Button>
              </div>
            )}
          </div>

          <section>
            <h2 className="mb-3 text-lg font-bold">Conversation <span className="text-sm font-normal text-muted">({comments.length})</span></h2>
            <div className="space-y-4">
              {comments.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">No replies yet. Add the first comment below.</p>}
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <Avatar name={c.author.name} admin={c.author.role === 'ADMIN'} />
                  <div className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 py-3">
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">{c.author.name}</span>
                      {c.author.role === 'ADMIN' && <span className="rounded bg-accent px-1.5 py-0.5 text-[11px] font-medium text-accent-ink">Support</span>}
                      <span className="text-xs text-muted">{timeAgo(c.createdAt)}</span>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.message}</p>
                  </div>
                </div>
              ))}
            </div>

            {closed ? (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-soft px-4 py-3 text-sm text-muted"><Lock className="h-4 w-4" />This ticket is closed, so new comments are disabled.</p>
            ) : (
              <form onSubmit={send} className="mt-4 flex gap-3">
                <Avatar name={user.name} admin={isAdmin} />
                <div className="flex-1">
                  <textarea className={`${inputCls} min-h-24`} placeholder={isAdmin ? 'Reply to the requester' : 'Add a comment'} value={msg} onChange={(e) => setMsg(e.target.value)} required maxLength={2000} aria-label="Comment" />
                  <div className="mt-2 flex justify-end"><Button type="submit" loading={sending}><Send className="h-4 w-4" />Post comment</Button></div>
                </div>
              </form>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold">Status</h2>
            <StatusRail status={t.status} canEdit={isAdmin} onChange={(s) => adminPatch({ status: s }, `Moved to ${STATUS[s].label}`)} />
            {isAdmin && (
              <div className="mt-4 space-y-3 border-t border-line pt-4">
                <label className="block text-sm font-medium">Priority
                  <select className={`${inputCls} mt-1.5`} value={t.priority} onChange={(e) => adminPatch({ priority: e.target.value }, 'Priority updated')}>
                    {Object.keys(PRIORITY).map((p) => <option key={p} value={p}>{PRIORITY[p].label}</option>)}
                  </select>
                </label>
                <Button variant="ghost" className="w-full" onClick={() => adminPatch({ assignedToId: t.assignedToId === user.id ? null : user.id }, t.assignedToId === user.id ? 'Unassigned' : 'Assigned to you')}>
                  {t.assignedToId === user.id ? 'Unassign me' : 'Assign to me'}
                </Button>
              </div>
            )}
          </div>

          <dl className="divide-y divide-line rounded-xl border border-line bg-surface px-4 text-sm">
            {meta.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
          </dl>

          <div className="rounded-xl border border-line bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold">Activity</h2>
            <ol className="space-y-3 border-l border-line pl-4">
              {activity.map((a) => (
                <li key={a.id} className="relative text-sm">
                  <i className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-accent" />
                  <span className="font-medium">{a.actor.name}</span> {describe(a)}
                  <p className="text-xs text-muted">{timeAgo(a.createdAt)}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      {editing && <Modal title="Edit ticket" onClose={() => setEditing(false)}><TicketForm initial={t} submitLabel="Save changes" onSubmit={save} /></Modal>}
    </div>
  );
}
