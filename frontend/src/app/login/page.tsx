"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Button, Card, CardBody, Field, Input, SectionTitle } from '@/components/ui';

export default function LoginPage() {
  const router = useRouter();
  const { login, session, loading } = useAuth();
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('admin');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && session) {
    router.replace('/dashboard');
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await login({ email, password });
      router.replace('/dashboard');
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha no login');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-ink-50 via-white to-ink-100 px-4 py-10">
      <Card className="w-full max-w-md">
        <CardBody className="space-y-6">
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-500">Q01</p>
            <SectionTitle title="Entrar na plataforma" description="Use seu email e senha para acessar módulos, conteúdos, exercícios e seu perfil." />
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <Field label="Email">
              <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" />
            </Field>

            <Field label="Senha">
              <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Sua senha" />
            </Field>

            {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
