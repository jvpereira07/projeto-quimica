"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';

export default function HomePage() {
  const router = useRouter();
  const { session, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    router.replace(session ? '/dashboard' : '/login');
  }, [loading, router, session]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 text-ink-600">
      Carregando...
    </div>
  );
}
