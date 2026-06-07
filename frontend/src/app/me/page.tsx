"use client";

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Badge, Button, Card, CardBody, EmptyState, Field, Input, SectionTitle, SecondaryButton, TextArea } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { UserAnnotationItem, UserExerciseItem, ExerciseItem } from '@/lib/types';
import { parseNoteContent } from '@/components/note-editor/types';
import { PerformanceDashboard } from '@/components/PerformanceDashboard';
import Link from 'next/link';

export default function MePage() {
  const { session, loading, isAdmin } = useRequireAuth();
  const [exercises, setExercises] = useState<UserExerciseItem[]>([]);
  const [annotations, setAnnotations] = useState<UserAnnotationItem[]>([]);
  const [systemExercises, setSystemExercises] = useState<ExerciseItem[]>([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    const [exerciseData, annotationData, systemExercisesData] = await Promise.all([
      apiRequest<UserExerciseItem[]>('/me/exercises'),
      apiRequest<UserAnnotationItem[]>('/me/annotations'),
      apiRequest<ExerciseItem[]>('/exercises')
    ]);
    setExercises(exerciseData);
    setAnnotations(annotationData);
    setSystemExercises(systemExercisesData);
  };

  useEffect(() => {
    if (session) {
      void loadData().catch((exception) => setError(exception instanceof Error ? exception.message : 'Falha ao carregar perfil'));
    }
  }, [session]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }



  const handleNoteSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      await apiRequest('/me/annotations', {
        method: 'POST',
        body: JSON.stringify({ content: note })
      });
      setNote('');
      await loadData();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha ao salvar anotação');
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardBody className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <SectionTitle title="Meu perfil" description="Somente suas informações pessoais e históricos individuais." />
              </div>
              <Badge>{session.type}</Badge>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl bg-ink-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-ink-500">Usuário</p><p className="mt-2 font-medium text-ink-900">{session.username}</p></div>
              <div className="rounded-2xl bg-ink-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-ink-500">Email</p><p className="mt-2 font-medium text-ink-900">{session.email}</p></div>
              <div className="rounded-2xl bg-ink-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-ink-500">ID do Usuário</p><p className="mt-2 break-all font-medium text-ink-900">{session.userId}</p></div>
            </div>
          </CardBody>
        </Card>

        {!isAdmin ? (
          <Card className="border border-slate-200 shadow-sm bg-white">
            <CardBody className="space-y-4">
              <SectionTitle 
                title="Meu Painel de Desempenho" 
                description="Análise em tempo real do seu progresso, acertos por dificuldade e áreas de destaque." 
              />
              <PerformanceDashboard history={exercises} exercises={systemExercises} />
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardBody>
            <SectionTitle title="Nova anotação" description="Escreva observações pessoais da plataforma." />
            <form className="mt-4 space-y-4" onSubmit={handleNoteSubmit}>
              <Field label="Conteúdo"><TextArea value={note} onChange={(event) => setNote(event.target.value)} /></Field>
              <Button type="submit">Salvar anotação</Button>
            </form>
          </CardBody>
        </Card>

        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <section className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardBody>
              <SectionTitle title="Meus exercícios" description="Histórico individual, visível apenas para o usuário e para admins." />
              <div className="mt-4 space-y-3">
                {exercises.length ? exercises.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-ink-200 bg-ink-50 p-4 text-sm text-ink-700">
                    <p className="font-medium text-ink-900">Exercício {item.exerciseId || 'n/a'}</p>
                    <p className="mt-1">Resultado: {item.isCorrect ? 'correta' : 'incorreta'}</p>
                    <p className="mt-1 text-xs text-ink-500">{item.answeredAt || ''}</p>
                  </div>
                )) : <EmptyState title="Sem histórico ainda" />}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <SectionTitle title="Minhas anotações" description="Notas privadas associadas ao seu usuário." />
              <div className="mt-4 space-y-3">
                {annotations.length ? annotations.map((item) => {
                  const doc = parseNoteContent(item.content);
                  const preview = doc.blocks.find((b) => b.content && b.type !== 'formula_linear' && b.type !== 'formula_smiles' && b.type !== 'divider')?.content?.slice(0, 120) || '';
                  return (
                    <Link 
                      key={item.id} 
                      href={`/notes/${item.id}`}
                      className="block rounded-2xl border border-ink-200 bg-white p-4 shadow-sm hover:border-blue-400 hover:shadow-md transition duration-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-semibold text-ink-900 line-clamp-1">{doc.title || 'Sem título'}</h4>
                        <span className="text-[10px] text-ink-400 font-bold uppercase">Abrir nota ↗</span>
                      </div>
                      <p className="mt-2 text-xs text-ink-600 line-clamp-2 min-h-[1.5rem]">
                        {preview || <span className="italic text-ink-400">Nota vazia</span>}
                      </p>
                    </Link>
                  );
                }) : <EmptyState title="Sem anotações ainda" />}
              </div>
            </CardBody>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
