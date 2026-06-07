"use client";

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Badge, Button, Card, CardBody, EmptyState, Field, Input, SectionTitle } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { UserAnnotationItem, UserExerciseItem, UserSummary } from '@/lib/types';
import { parseNoteContent } from '@/components/note-editor/types';

export default function AdminProfilePage() {
  const { session, loading, isAdmin } = useRequireAuth();
  const [userId, setUserId] = useState('');
  const [summary, setSummary] = useState<UserSummary | null>(null);
  const [exercises, setExercises] = useState<UserExerciseItem[]>([]);
  const [annotations, setAnnotations] = useState<UserAnnotationItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (session?.userId) {
      setUserId(session.userId);
    }
  }, [session]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <Card><CardBody><p className="text-sm text-ink-600">Você não tem permissão para acessar esta página.</p></CardBody></Card>
      </AppShell>
    );
  }

  const loadProfile = async (targetUserId: string) => {
    const [summaryData, exercisesData, annotationsData] = await Promise.all([
      apiRequest<UserSummary>(`/admin/users/${targetUserId}/summary`),
      apiRequest<UserExerciseItem[]>(`/admin/users/${targetUserId}/exercises`),
      apiRequest<UserAnnotationItem[]>(`/admin/users/${targetUserId}/annotations`)
    ]);

    setSummary(summaryData);
    setExercises(exercisesData);
    setAnnotations(annotationsData);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    try {
      await loadProfile(userId);
    } catch (exception) {
      setSummary(null);
      setExercises([]);
      setAnnotations([]);
      setError(exception instanceof Error ? exception.message : 'Falha ao carregar perfil');
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionTitle title="Ver perfil" description="Área administrativa para visualizar dados individuais do usuário." />
              <Badge>ADMIN</Badge>
            </div>

            <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit}>
              <div className="flex-1">
                <Field label="ID do Usuário"><Input value={userId} onChange={(event) => setUserId(event.target.value)} placeholder="Cole o UUID do usuário" /></Field>
              </div>
              <div className="sm:pt-7">
                <Button type="submit">Carregar perfil</Button>
              </div>
            </form>
          </CardBody>
        </Card>

        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        {summary ? (
          <Card>
            <CardBody className="space-y-3">
              <SectionTitle title={summary.username} description="Resumo do usuário selecionado." />
              <div className="grid gap-3 md:grid-cols-4">
                <div className="rounded-2xl bg-ink-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-ink-500">Email</p><p className="mt-2 break-all font-medium text-ink-900">{summary.email}</p></div>
                <div className="rounded-2xl bg-ink-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-ink-500">Tipo</p><p className="mt-2 font-medium text-ink-900">{summary.type}</p></div>
                <div className="rounded-2xl bg-ink-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-ink-500">Ativo</p><p className="mt-2 font-medium text-ink-900">{summary.active ? 'Sim' : 'Não'}</p></div>
                <div className="rounded-2xl bg-ink-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-ink-500">ID do Usuário</p><p className="mt-2 break-all font-medium text-ink-900">{summary.id}</p></div>
              </div>
            </CardBody>
          </Card>
        ) : null}

        <section className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardBody>
              <SectionTitle title="Exercícios do usuário" description="Histórico individual em formato de perfil." />
              <div className="mt-4 space-y-3">
                {exercises.length ? exercises.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-ink-200 bg-ink-50 p-4 text-sm text-ink-700">
                    <p className="font-medium text-ink-900">Exercício {item.exerciseId || 'n/a'}</p>
                    <p className="mt-1">Resultado: {item.isCorrect ? 'correta' : 'incorreta'}</p>
                  </div>
                )) : <EmptyState title="Nenhum histórico para exibir" />}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <SectionTitle title="Anotações do usuário" description="Notas vinculadas ao perfil selecionado." />
              <div className="mt-4 space-y-3">
                {annotations.length ? annotations.map((item) => {
                  const doc = parseNoteContent(item.content);
                  const preview = doc.blocks.find((b) => b.content && b.type !== 'formula_linear' && b.type !== 'formula_smiles' && b.type !== 'divider')?.content?.slice(0, 120) || '';
                  return (
                    <div 
                      key={item.id} 
                      className="rounded-2xl border border-ink-200 bg-white p-4 shadow-sm"
                    >
                      <h4 className="font-semibold text-ink-900 line-clamp-1">{doc.title || 'Sem título'}</h4>
                      <p className="mt-2 text-xs text-ink-600 line-clamp-2 min-h-[1.5rem]">
                        {preview || <span className="italic text-ink-400">Nota vazia</span>}
                      </p>
                    </div>
                  );
                }) : <EmptyState title="Nenhuma anotação para exibir" />}
              </div>
            </CardBody>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
