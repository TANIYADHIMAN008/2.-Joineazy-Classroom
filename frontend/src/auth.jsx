import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export const homeFor = (u) => (u?.role === 'professor' ? '/professor' : '/student');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!localStorage.getItem('token')) return setLoading(false);
    api('/auth/me').then((d) => setUser(d.user)).catch(() => localStorage.removeItem('token')).finally(() => setLoading(false));
  }, []);
  const authenticate = async (mode, body) => {
    const d = await api(`/auth/${mode}`, { method: 'POST', body });
    localStorage.setItem('token', d.token); setUser(d.user);
    return d.redirect;                                   // server decides where each role lands
  };
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  return <Ctx.Provider value={{ user, loading, authenticate, logout }}>{children}</Ctx.Provider>;
}
