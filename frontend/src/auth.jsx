import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const onOut = () => setUser(null);
    window.addEventListener('auth:logout', onOut);
    if (localStorage.getItem('token')) {
      api('/auth/me').then((r) => setUser(r.data)).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
    } else setReady(true);
    return () => window.removeEventListener('auth:logout', onOut);
  }, []);

  const finish = (r) => { localStorage.setItem('token', r.data.token); setUser(r.data.user); };
  const value = {
    user, ready, isAdmin: user?.role === 'ADMIN',
    login: async (body) => finish(await api('/auth/login', { method: 'POST', body })),
    register: async (body) => finish(await api('/auth/register', { method: 'POST', body })),
    logout: () => { localStorage.removeItem('token'); setUser(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
