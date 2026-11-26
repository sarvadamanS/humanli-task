import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, LayoutDashboard, LifeBuoy, LogOut, Moon, Sun, Ticket } from 'lucide-react';
import { api } from './api';
import { useAuth } from './auth';
import { Avatar, timeAgo } from './ui';

function Notifications() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const nav = useNavigate();

  const load = useCallback(() => api('/notifications').then((r) => setItems(r.data)).catch(() => {}), []);
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => { clearInterval(t); document.removeEventListener('mousedown', close); };
  }, [load]);

  const unread = items.filter((n) => !n.read).length;
  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) await api(`/notifications/${n.id}/read`, { method: 'PATCH' }).catch(() => {});
    load();
    nav(`/tickets/${n.ticketId}`);
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-label={`Notifications, ${unread} unread`} className="relative rounded-lg p-2 text-muted hover:bg-soft">
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="rise absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <span className="text-sm font-semibold">Notifications</span>
            {unread > 0 && (
              <button className="text-xs text-accent hover:underline" onClick={async () => { await api('/notifications/read-all', { method: 'PATCH' }); load(); }}>
                Mark all as read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">You're all caught up.</p>}
            {items.map((n) => (
              <button key={n.id} onClick={() => openItem(n)} className="flex w-full gap-3 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-soft">
                <i className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-accent'}`} />
                <span>
                  <span className="block text-sm">{n.message}</span>
                  <span className="text-xs text-muted">{timeAgo(n.createdAt)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'));
  const toggle = () => {
    document.documentElement.classList.toggle('dark', !dark);
    localStorage.setItem('theme', !dark ? 'dark' : 'light');
    setDark(!dark);
  };
  const links = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    isAdmin ? { to: '/admin/tickets', label: 'All tickets', icon: Ticket } : { to: '/tickets', label: 'My tickets', icon: Ticket },
  ];
  const linkCls = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-soft text-accent' : 'text-muted hover:bg-soft hover:text-ink'}`;

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface p-4 md:flex">
        <div className="mb-8 flex items-center gap-2.5 px-2">
          <span className="rounded-lg bg-accent p-1.5 text-accent-ink"><LifeBuoy className="h-5 w-5" /></span>
          <span className="font-display text-lg font-bold">Helpdesk</span>
        </div>
        <nav className="space-y-1">
          {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}><l.icon className="h-4 w-4" />{l.label}</NavLink>)}
        </nav>
        <div className="mt-auto flex items-center gap-3 border-t border-line pt-4">
          <Avatar name={user.name} admin={isAdmin} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="text-xs text-muted">{isAdmin ? 'Administrator' : 'Member'}</p>
          </div>
          <button onClick={logout} aria-label="Sign out" className="rounded-lg p-2 text-muted hover:bg-soft"><LogOut className="h-4 w-4" /></button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-bg/85 px-4 py-2.5 backdrop-blur md:justify-end">
          <div className="flex items-center gap-2 md:hidden">
            <LifeBuoy className="h-5 w-5 text-accent" />
            <span className="font-display font-bold">Helpdesk</span>
          </div>
          <nav className="ml-3 flex gap-1 md:hidden">
            {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}><l.icon className="h-4 w-4" /></NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <button onClick={toggle} aria-label="Toggle dark mode" className="rounded-lg p-2 text-muted hover:bg-soft">
              {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <Notifications />
            <button onClick={logout} aria-label="Sign out" className="rounded-lg p-2 text-muted hover:bg-soft md:hidden"><LogOut className="h-5 w-5" /></button>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8"><Outlet /></main>
      </div>
    </div>
  );
}
