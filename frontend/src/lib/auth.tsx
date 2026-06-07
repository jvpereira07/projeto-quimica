"use client";

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AuthResponse, Session } from '@/lib/types';
import { apiRequest } from '@/lib/api';
import { clearSession, readSession, saveSession } from '@/lib/session';

interface LoginPayload {
  email: string;
  password: string;
}

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSession(readSession());
    setLoading(false);
  }, []);

  const login = async (payload: LoginPayload) => {
    const data = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload)
    });

    const nextSession: Session = { ...data };
    saveSession(nextSession);
    setSession(nextSession);
  };

  const refresh = async () => {
    const current = readSession();
    if (!current?.refreshToken) {
      clearSession();
      setSession(null);
      return;
    }

    const refreshed = await apiRequest<AuthResponse>('/auth/refresh', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ refreshToken: current.refreshToken })
    });

    const nextSession: Session = { ...refreshed };
    saveSession(nextSession);
    setSession(nextSession);
  };

  const logout = async () => {
    const current = readSession();
    if (current?.refreshToken) {
      try {
        await apiRequest<void>('/auth/logout', {
          method: 'POST',
          auth: false,
          body: JSON.stringify({ refreshToken: current.refreshToken })
        });
      } catch {
        // ignore logout errors and clear locally
      }
    }

    clearSession();
    setSession(null);
  };

  const value = useMemo<AuthContextValue>(() => ({
    session,
    loading,
    login,
    logout,
    refresh,
    isAdmin: session?.type === 'ADMIN'
  }), [session, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export function useRequireAuth() {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!auth.loading && !auth.session) {
      router.replace('/login');
    }
  }, [auth.loading, auth.session, router]);

  return auth;
}
