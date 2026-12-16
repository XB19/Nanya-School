import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../api/client';
import type { AuthResponse, School, User } from '../api/types';
import { resetFinanceSettings } from '../utils/useCurrency';

interface AuthState {
  user: User | null;
  /** École de l'utilisateur connecté (null pour l'équipe plateforme). */
  school: School | null;
  setSchool: (s: School) => void;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: Record<string, unknown>) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    tokenStore.clear();
    resetFinanceSettings();
    setUser(null);
  }, []);

  const userId = user?.id;
  const isPlatform = user?.role === 'SUPER_ADMIN';
  useEffect(() => {
    setSchool(null);
    if (!userId || isPlatform) return;
    api.get<School>('/api/school').then(setSchool).catch(() => {});
  }, [userId, isPlatform]);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) { setUser(null); return; }
    try {
      setUser(await api.get<User>('/api/users/me'));
    } catch {
      logout();
    }
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    refresh().finally(() => setLoading(false));
  }, [refresh, logout]);

  const handleAuth = (r: AuthResponse) => {
    tokenStore.set(r.token);
    resetFinanceSettings();
    setUser(r.user);
    return r.user;
  };

  const login = async (email: string, password: string) =>
    handleAuth(await api.post<AuthResponse>('/api/auth/login', { email, password }));

  const register = async (data: Record<string, unknown>) =>
    handleAuth(await api.post<AuthResponse>('/api/auth/register', data));

  return (
    <AuthContext.Provider value={{ user, school, setSchool, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}

/** Utilisateur connecté (garanti non nul dans les pages protégées). */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Utilisateur non connecté');
  return user;
}
