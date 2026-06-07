"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/app-shell';
import { Badge, Card, CardBody, EmptyState, SectionTitle } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { ContentItem, ExerciseItem, ModuleItem, UserAnnotationItem, UserExerciseItem } from '@/lib/types';
import { PerformanceDashboard } from '@/components/PerformanceDashboard';

export default function DashboardPage() {
  const { session, loading, isAdmin } = useRequireAuth();
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [myExercises, setMyExercises] = useState<UserExerciseItem[]>([]);
  const [annotations, setAnnotations] = useState<UserAnnotationItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session) return;

    const load = async () => {
      try {
        const [modulesData, contentsData, exercisesData, myExercisesData, annotationsData] = await Promise.all([
          apiRequest<ModuleItem[]>('/modules'),
          apiRequest<ContentItem[]>('/contents'),
          apiRequest<ExerciseItem[]>('/exercises'),
          apiRequest<UserExerciseItem[]>('/me/exercises'),
          apiRequest<UserAnnotationItem[]>('/me/annotations')
        ]);

        setModules(modulesData);
        setContents(contentsData);
        setExercises(exercisesData);
        setMyExercises(myExercisesData);
        setAnnotations(annotationsData);
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Falha ao carregar painel');
      }
    };

    void load();
  }, [session]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  const summaryCards = [
    { label: 'Módulos', value: modules.length },
    { label: 'Conteúdos', value: contents.length },
    { label: 'Exercícios', value: exercises.length },
    { label: 'Minhas anotações', value: annotations.length }
  ];

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="grid gap-4 lg:grid-cols-[1.5fr,1fr]">
          <Card>
            <CardBody className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Badge>{session.type}</Badge>
                <p className="text-sm text-ink-500">{isAdmin ? 'Acesso administrativo liberado' : 'Acesso de usuário autenticado'}</p>
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold text-ink-900">Bem-vindo, {session.username}</h1>
                <p className="max-w-2xl text-sm leading-6 text-ink-600">
                  Aqui você acompanha módulos, conteúdos, exercícios e o seu espaço pessoal.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link className="rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-medium text-white" href="/me">Abrir meu perfil</Link>
                {isAdmin ? <Link className="rounded-xl border border-ink-300 bg-white px-4 py-2.5 text-sm font-medium text-ink-700" href="/admin/users">Gerenciar usuários</Link> : null}
              </div>
            </CardBody>
          </Card>
 
          <Card>
            <CardBody>
              <SectionTitle title="Resumo" description="Visão rápida do conteúdo disponível e do seu histórico." />
              <div className="mt-4 grid grid-cols-2 gap-3">
                {summaryCards.map((item) => (
                  <div key={item.label} className="rounded-2xl bg-ink-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-ink-500">{item.label}</p>
                    <p className="mt-2 text-3xl font-semibold text-ink-900">{item.value}</p>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </section>
 
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
 
        {!isAdmin ? (
          <Card className="border border-slate-200 shadow-sm bg-white">
            <CardBody className="space-y-4">
              <SectionTitle 
                title="Meu Painel de Desempenho" 
                description="Análise em tempo real do seu progresso, acertos por dificuldade e áreas de destaque." 
              />
              <PerformanceDashboard history={myExercises} exercises={exercises} />
            </CardBody>
          </Card>
        ) : null}

        <section className="grid gap-4 xl:grid-cols-3">
          <Card>
            <CardBody>
              <SectionTitle title="Últimos exercícios" description="Seu histórico individual mais recente." />
              <div className="mt-4 space-y-3">
                {myExercises.length ? myExercises.slice(0, 5).map((item) => (
                  <div key={item.id} className="rounded-2xl border border-ink-200 bg-ink-50 p-4 text-sm text-ink-700">
                    <p className="font-medium text-ink-900">Exercício {item.exerciseId}</p>
                    <p className="mt-1">Resposta: {item.isCorrect ? 'correta' : 'incorreta'}</p>
                  </div>
                )) : <EmptyState title="Nenhum exercício registrado" description="Abra seu perfil para registrar tentativas ou anotações." />}
              </div>
            </CardBody>
          </Card>
 
          <Card>
            <CardBody>
              <SectionTitle title="Conteúdos" description="Lista dos conteúdos cadastrados." />
              <div className="mt-4 space-y-3">
                {contents.length ? contents.slice(0, 5).map((item) => (
                  <div key={item.id} className="rounded-2xl border border-ink-200 bg-ink-50 p-4">
                    <p className="font-medium text-ink-900">{item.name}</p>
                    <p className="text-sm text-ink-500">{item.type}</p>
                  </div>
                )) : <EmptyState title="Nenhum conteúdo" />}
              </div>
            </CardBody>
          </Card>
 
          <Card>
            <CardBody>
              <SectionTitle title="Módulos" description="Base de navegação da plataforma." />
              <div className="mt-4 space-y-3">
                {modules.length ? modules.slice(0, 5).map((item) => (
                  <div key={item.id} className="rounded-2xl border border-ink-200 bg-ink-50 p-4">
                    <p className="font-medium text-ink-900">{item.name}</p>
                    <p className="text-sm text-ink-500">{item.type}</p>
                  </div>
                )) : <EmptyState title="Nenhum módulo" />}
              </div>
            </CardBody>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}

