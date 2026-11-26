import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { LifeBuoy } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../auth';
import { Button, inputCls, PriorityBadge, STATUS, STATUS_ORDER } from '../ui';

const DEMOS = [
  { label: 'Explore as admin', email: 'admin@helpdesk.com', password: 'Admin@12345' },
  { label: 'Explore as user', email: 'user@helpdesk.com', password: 'User@12345' },
];

function RailPreview() {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-white/10 p-5 text-white backdrop-blur">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm text-white/70">Ticket from Priya</span>
        <PriorityBadge priority="HIGH" />
      </div>
      <p className="font-display text-lg font-medium">Invoice shows the wrong billing date</p>
      <div className="mt-5 flex items-center">
        {STATUS_ORDER.map((s, i) => (
          <div key={s} className="flex flex-1 items-center last:flex-none">
            <span className="flex flex-col items-center gap-1.5">
              <i className="h-3 w-3 rounded-full" style={{ background: i <= 1 ? '#5eead4' : 'rgba(255,255,255,.3)' }} />
              <span className={`text-[11px] ${i === 1 ? 'font-semibold' : 'text-white/60'}`}>{STATUS[s].label}</span>
            </span>
            {i < 3 && <i className="mx-1 mb-5 h-px flex-1" style={{ background: i < 1 ? '#5eead4' : 'rgba(255,255,255,.3)' }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Auth({ mode }) {
  const { user, login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';
  if (user) return <Navigate to="/" replace />;

  const submit = async (e, creds) => {
    e?.preventDefault();
    setBusy(true);
    try {
      if (creds || isLogin) await login(creds || { email: form.email, password: form.password });
      else await register(form);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="rise w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5">
            <span className="rounded-lg bg-accent p-1.5 text-accent-ink"><LifeBuoy className="h-5 w-5" /></span>
            <span className="font-display text-lg font-bold">Helpdesk</span>
          </div>
          <h1 className="text-3xl font-bold">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
          <p className="mt-2 text-sm text-muted">{isLogin ? 'Sign in to track your support requests.' : 'Raise a ticket and follow it until it is resolved.'}</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {!isLogin && (
              <label className="block text-sm font-medium">Full name
                <input className={`${inputCls} mt-1.5`} value={form.name} onChange={set('name')} required minLength={2} autoComplete="name" />
              </label>
            )}
            <label className="block text-sm font-medium">Email
              <input type="email" className={`${inputCls} mt-1.5`} value={form.email} onChange={set('email')} required autoComplete="email" />
            </label>
            <label className="block text-sm font-medium">Password
              <input type="password" className={`${inputCls} mt-1.5`} value={form.password} onChange={set('password')} required minLength={isLogin ? 1 : 8} autoComplete={isLogin ? 'current-password' : 'new-password'} />
              {!isLogin && <span className="mt-1 block text-xs font-normal text-muted">At least 8 characters, with a letter and a number.</span>}
            </label>
            <Button type="submit" loading={busy} className="w-full">{isLogin ? 'Sign in' : 'Create account'}</Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            {isLogin ? 'New here? ' : 'Already have an account? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-medium text-accent hover:underline">{isLogin ? 'Create an account' : 'Sign in'}</Link>
          </p>

          {isLogin && (
            <div className="mt-8 border-t border-line pt-5">
              <p className="mb-3 text-center text-xs text-muted">Reviewing this project? Skip the sign-up.</p>
              <div className="grid grid-cols-2 gap-2">
                {DEMOS.map((d) => <Button key={d.email} variant="ghost" disabled={busy} onClick={() => submit(null, d)}>{d.label}</Button>)}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="hidden items-center justify-center bg-[#0b4f4a] p-10 lg:flex">
        <RailPreview />
      </div>
    </div>
  );
}
