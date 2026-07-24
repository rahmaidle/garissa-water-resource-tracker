import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import api from '@/lib/api';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('gwrt_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      const { accessToken, refreshToken, user: loggedInUser } = data.data;
      localStorage.setItem('gwrt_access_token', accessToken);
      localStorage.setItem('gwrt_refresh_token', refreshToken);
      localStorage.setItem('gwrt_user', JSON.stringify(loggedInUser));
      setUser(loggedInUser);
      return loggedInUser as User;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.clear();
    setUser(null);
    window.location.href = '/login';
  }, []);

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    const merged = { ...data.data, userId: data.data.user_id, role: data.data.role_name };
    localStorage.setItem('gwrt_user', JSON.stringify(merged));
    setUser(merged);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
