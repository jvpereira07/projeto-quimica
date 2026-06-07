import type {
  AuthResponse,
  Session,
} from '@/lib/types';
import { clearSession, readSession, saveSession } from '@/lib/session';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

type RequestOptions = RequestInit & {
  auth?: boolean;
};

async function refreshSession(refreshToken: string): Promise<Session | null> {
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as AuthResponse;
  const nextSession: Session = { ...data };
  saveSession(nextSession);
  return nextSession;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }

  return (await response.text()) as T;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}, retry = true): Promise<T> {
  const session = readSession();
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (options.auth !== false && session?.accessToken) {
    headers.set('Authorization', `Bearer ${session.accessToken}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  if (response.status === 401) {
    if (retry && options.auth !== false && session?.refreshToken) {
      const nextSession = await refreshSession(session.refreshToken);
      if (nextSession) {
        return apiRequest<T>(path, options, false);
      }
    }

    clearSession();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'A requisição falhou');
  }

  return parseResponse<T>(response);
}
