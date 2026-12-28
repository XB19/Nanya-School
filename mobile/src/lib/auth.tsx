import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { api, isOffline, setToken, setUnauthorizedHandler, useOnline } from './api';
import { setCacheOwner } from './cache';
import { flush } from './outbox';
import { loadServer } from './server';
import { secure, store } from './storage';
import type { AuthResponse, User } from './types';

const TOKEN = 'nanya.token';
const USER = 'nanya.user';

interface AuthState {
  user: User | null;
  loading: boolean;
  /** Message à montrer sur l'écran de connexion (session terminée). */
  notice: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const online = useOnline();

  const setUser = useCallback((u: User | null) => {
    setCacheOwner(u?.id ?? null);
    setUserState(u);
    if (u) store.set(USER, u); else store.del(USER);
  }, []);
  /** Ferme la session. Les cours enregistrés restent pour la prochaine connexion du même compte. */
  const close = useCallback((message: string | null) => {
    setToken(null);
    secure.del(TOKEN);
    setNotice(message);
    setUser(null);
  }, [setUser]);

  useEffect(() => {
    setUnauthorizedHandler(() => close('Session terminée. Reconnectez-vous pour continuer.'));
    (async () => {
      await loadServer();
      const [token, known] = await Promise.all([secure.get(TOKEN), store.get<User>(USER)]);
      if (!token) return;
      setToken(token);
      if (known) { setUser(known); setLoading(false); }
      try { setUser(await api.get<User>('/api/users/me')); } catch (e) {
        if (!isOffline(e) || !known) close(null);
      }
    })().finally(() => setLoading(false));
  }, [close, setUser]);

  // Dès que le serveur répond de nouveau, ou au retour dans l'application : envoi des leçons terminées sans Internet.
  const studentId = user?.role === 'STUDENT' ? user.id : null;
  useEffect(() => {
    if (!studentId) return;
    if (online) flush(studentId);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') flush(studentId); });
    return () => sub.remove();
  }, [studentId, online]);

  const enter = async (r: AuthResponse) => {
    if (r.user.role !== 'STUDENT' && r.user.role !== 'PARENT') {
      throw new Error("Cette application est réservée aux élèves et aux parents. Utilisez le site web avec ce compte.");
    }
    setToken(r.token);
    await secure.set(TOKEN, r.token);
    setNotice(null);
    setUser(r.user);
  };
  const login = async (email: string, password: string) => {
    setToken(null);
    await enter(await api.post<AuthResponse>('/api/auth/login', { email: email.trim(), password }));
  };
  const register = async (data: Record<string, unknown>) => {
    setToken(null);
    await enter(await api.post<AuthResponse>('/api/auth/register', data));
  };
  /** Déconnexion voulue : le téléphone est peut-être partagé, on efface les données de ce compte. */
  const logout = async () => {
    if (user) await store.clear(`cache:${user.id}:`, `outbox:${user.id}:`, `draft:${user.id}:`);
    close(null);
  };

  return <AuthContext.Provider value={{ user, loading, notice, login, register, logout, setUser }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}

const NOBODY: User = { id: 0, firstName: '', lastName: '', email: '', role: 'STUDENT', enabled: false };
/** Utilisateur connecté (pendant la déconnexion, un écran peut encore s'afficher un instant sans lui). */
export const useUser = () => useAuth().user ?? NOBODY;
