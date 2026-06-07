"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Badge, Card, CardBody, EmptyState, SectionTitle, SecondaryButton } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { ModuleItem, ExerciseItem, UserExerciseItem } from '@/lib/types';

interface ListDetails {
  id: string;
  title: string;
  description: string | null;
  moduleId: string | null;
  disciplineId: string | null;
  subjectId: string | null;
  difficulty: string | null;
  deadline: string | null;
}

const translateDifficult = (diff: string | null) => {
  if (!diff) return 'n/a';
  switch (diff.toUpperCase()) {
    case 'EASY': return 'Fácil';
    case 'MEDIUM': return 'Médio';
    case 'HARD': return 'Difícil';
    default: return diff;
  }
};

export default function ListDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { loading, session, isAdmin } = useRequireAuth();

  const [list, setList] = useState<ListDetails | null>(null);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [userAnswers, setUserAnswers] = useState<UserExerciseItem[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [topics, setTopics] = useState<{ id: string; name: string }[]>([]);
  const [disciplines, setDisciplines] = useState<{ id: string; name: string }[]>([]);
  const [competences, setCompetences] = useState<{ id: string; name: string }[]>([]);
  
  const [error, setError] = useState('');
  const [pageLoading, setPageLoading] = useState(true);

  useEffect(() => {
    if (!session || !id) return;

    const loadData = async () => {
      try {
        setPageLoading(true);
        const [listData, allExercises, modulesData, subjectsData, topicsData, disciplinesData, competencesData, userExerciseData] = await Promise.all([
          apiRequest<ListDetails>(`/lists/${id}`),
          apiRequest<ExerciseItem[]>('/exercises'),
          apiRequest<ModuleItem[]>('/modules'),
          apiRequest<{ id: string; name: string }[]>('/subjects'),
          apiRequest<{ id: string; name: string }[]>('/topics'),
          apiRequest<{ id: string; name: string }[]>('/disciplines'),
          apiRequest<{ id: string; name: string }[]>('/competences'),
          apiRequest<UserExerciseItem[]>('/me/exercises')
        ]);

        setList(listData);
        setExercises(allExercises.filter((e) => e.listId === id));
        setModules(modulesData);
        setSubjects(subjectsData);
        setTopics(topicsData);
        setDisciplines(disciplinesData);
        setCompetences(competencesData);
        setUserAnswers(userExerciseData);
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Falha ao carregar detalhes da lista.');
      } finally {
        setPageLoading(false);
      }
    };

    void loadData();
  }, [session, id]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  const formatDeadlineDisplay = (isoStr: string | null) => {
    if (!isoStr) return 'Sem prazo';
    const date = new Date(isoStr);
    return date.toLocaleString('pt-BR');
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <SecondaryButton 
            onClick={() => router.push('/lists')} 
            className="group flex items-center gap-2 hover:border-ink-400 transition duration-300"
          >
            <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1">←</span>
            Voltar para Listas
          </SecondaryButton>
        </div>

        {pageLoading ? (
          <div className="py-16 text-center text-ink-500">Carregando detalhes da lista...</div>
        ) : error ? (
          <Card>
            <CardBody>
              <p className="text-sm text-red-600 font-medium">{error}</p>
            </CardBody>
          </Card>
        ) : list ? (
          <div className="space-y-6">
            {/* Cabeçalho da Lista */}
            <Card className="bg-gradient-to-br from-white to-ink-50/15 border border-ink-200 shadow-soft">
              <CardBody className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-ink-900 tracking-tight">{list.title}</h1>
                    <p className="text-xs text-ink-400 mt-1">Prazo: {formatDeadlineDisplay(list.deadline)}</p>
                  </div>
                  <Badge>{translateDifficult(list.difficulty)}</Badge>
                </div>
                
                {list.description ? (
                  <p className="text-sm text-ink-700 leading-relaxed">{list.description}</p>
                ) : (
                  <p className="text-xs text-ink-400 italic">Sem descrição</p>
                )}

                <div className="flex flex-wrap gap-4 text-xs text-ink-500 pt-3 border-t border-ink-100">
                  <span>Módulo: <strong className="text-ink-700">{modules.find(m => m.id === list.moduleId)?.name || 'Nenhum'}</strong></span>
                  <span>Disciplina: <strong className="text-ink-700">{disciplines.find(d => d.id === list.disciplineId)?.name || 'Nenhuma'}</strong></span>
                  <span>Assunto: <strong className="text-ink-700">{subjects.find(s => s.id === list.subjectId)?.name || 'Nenhum'}</strong></span>
                </div>
              </CardBody>
            </Card>

            {/* Listagem de Exercícios */}
            <div className="space-y-4">
              <SectionTitle 
                title={`Exercícios da Lista (${exercises.length})`} 
                description="Resolva e pratique os exercícios associados a esta lista." 
              />

              {exercises.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {exercises.map((item) => {
                    const assocSubject = subjects.find(s => s.id === item.subjectId);
                    const assocTopic = topics.find(t => t.id === item.topicId);
                    const assocDiscipline = disciplines.find(d => d.id === item.disciplineId);
                    const assocCompetence = competences.find(c => c.id === item.competenceId);

                    return (
                      <Card key={item.id} className="hover:shadow-md transition-all duration-300">
                        <CardBody className="space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="text-base font-semibold text-ink-900 leading-snug">
                                {item.statement?.slice(0, 80) || 'Exercício sem enunciado'}
                              </h3>
                              <p className="text-xs text-ink-400 mt-1 uppercase tracking-wider font-semibold">
                                {item.type || 'Tipo não especificado'}
                              </p>
                            </div>
                            <Badge>{translateDifficult(item.difficult)}</Badge>
                          </div>

                          {item.statement ? (
                            <p className="text-sm leading-relaxed text-ink-600 whitespace-pre-wrap">{item.statement}</p>
                          ) : null}

                          {item.alternatives && item.alternatives.length > 0 ? (
                            (() => {
                              const answerRecord = userAnswers.find(ua => ua.exerciseId === item.id);
                              const hasAnswered = !!answerRecord;
                              const selectedId = selectedAnswers[item.id] || (hasAnswered ? answerRecord!.answerId : '');
                              return (
                                <div className="space-y-2">
                                  {item.alternatives.map((alt, idx) => (
                                    <label key={alt.id || idx} className="flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer"
                                      style={{
                                        borderColor: isAdmin ? (alt.correct ? '#a7f3d0' : '#d1d5db') : '#d1d5db',
                                        backgroundColor: isAdmin ? (alt.correct ? '#ecfdf5' : '#f9fafb') : '#f9fafb'
                                      }}
                                    >
                                      <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold uppercase ${
                                        alt.correct && isAdmin ? 'bg-emerald-500 text-white' : 'bg-ink-200 text-ink-600'
                                      }`}>
                                        {String.fromCharCode(65 + idx)}
                                      </span>
                                      {isAdmin ? (
                                        <span className="pt-0.5">{alt.text}</span>
                                      ) : (
                                        <>
                                          <input type="radio" name={`answer-${item.id}`} value={alt.id}
                                            checked={selectedId === alt.id}
                                            onChange={() => setSelectedAnswers(prev => ({ ...prev, [item.id]: alt.id! }))}
                                            className="mt-1"
                                            disabled={hasAnswered}
                                          />
                                          <span className="ml-2">{alt.text}</span>
                                        </>
                                      )}
                                      {isAdmin && alt.correct ? (
                                        <span className="ml-auto text-xs font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-md flex-shrink-0">
                                          Correta
                                        </span>
                                      ) : null}
                                    </label>
                                  ))}
                                  {!isAdmin && !hasAnswered && (
                                    <button className="mt-2 px-4 py-2 bg-blue-600 text-white rounded text-sm" onClick={async () => {
                                      const answerId = selectedAnswers[item.id];
                                      if (!answerId) return;
                                      try {
                                        const result = await apiRequest<UserExerciseItem>('/me/exercises', { method: 'POST', body: JSON.stringify({ exerciseId: item.id, answerId }) });
                                        setUserAnswers(prev => [...prev, result]);
                                      } catch (e) {
                                        console.error(e);
                                      }
                                    }}>Responder</button>
                                  )}
                                  {hasAnswered && (
                                    <div className="mt-2 text-sm">
                                      {answerRecord!.isCorrect ? (
                                        <span className="text-green-600 font-semibold">Correta!</span>
                                      ) : (
                                        <span className="text-red-600 font-semibold">Incorreta.</span>
                                      )}
                                      {item.resolution && (
                                        <div className="mt-1 p-2 bg-ink-50 rounded">
                                          <strong>Resolução:</strong> {item.resolution}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })()
                          ) : null}

                          {item.resolution && isAdmin ? (
                            <div className="rounded-xl bg-ink-50/50 p-4 border border-ink-100 space-y-2">
                              <p className="text-xs font-bold text-ink-700 uppercase tracking-wider">Resolução:</p>
                              <p className="text-sm leading-relaxed text-ink-700 whitespace-pre-wrap">{item.resolution}</p>
                            </div>
                          ) : null}

                          {item.attachmentId ? (
                            <div className="text-xs text-ink-400 font-mono">
                              📄 ID do Anexo: {item.attachmentId}
                            </div>
                          ) : null}

                          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-500 border-t border-ink-100 pt-3">
                            <span>Assunto: <strong className="text-ink-700">{assocSubject?.name || 'n/a'}</strong></span>
                            <span>Tópico: <strong className="text-ink-700">{assocTopic?.name || 'n/a'}</strong></span>
                            <span>Disciplina: <strong className="text-ink-700">{assocDiscipline?.name || 'n/a'}</strong></span>
                            <span>Competência: <strong className="text-ink-700">{assocCompetence?.name || 'n/a'}</strong></span>
                          </div>
                        </CardBody>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <EmptyState 
                  title="Nenhum exercício vinculado" 
                  description="Esta lista ainda não possui nenhum exercício associado." 
                />
              )}
            </div>
          </div>
        ) : (
          <EmptyState 
            title="Lista não encontrada" 
            description="A lista de exercícios solicitada não pôde ser encontrada." 
          />
        )}
      </div>
    </AppShell>
  );
}
