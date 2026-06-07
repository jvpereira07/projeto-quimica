"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Badge, Button, Card, CardBody, EmptyState, Field, Input, SectionTitle, SecondaryButton, TextArea } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { ModuleItem } from '@/lib/types';

type ListForm = {
  title: string;
  description: string;
  moduleId: string;
  disciplineId: string;
  subjectId: string;
  difficulty: string;
  deadline: string;
};

const emptyForm: ListForm = {
  title: '',
  description: '',
  moduleId: '',
  disciplineId: '',
  subjectId: '',
  difficulty: 'EASY',
  deadline: ''
};

interface ListItem {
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

export default function ListsPage() {
  const router = useRouter();
  const { loading, session, isAdmin } = useRequireAuth();

  const [lists, setLists] = useState<ListItem[]>([]);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [disciplines, setDisciplines] = useState<{ id: string; name: string }[]>([]);
  
  const [isNewDiscipline, setIsNewDiscipline] = useState(false);
  const [form, setForm] = useState<ListForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    const [listsData, modulesData, subjectsData, disciplinesData] = await Promise.all([
      apiRequest<ListItem[]>('/lists'),
      apiRequest<ModuleItem[]>('/modules'),
      apiRequest<{ id: string; name: string }[]>('/subjects'),
      apiRequest<{ id: string; name: string }[]>('/disciplines')
    ]);

    setLists(listsData);
    setModules(modulesData);
    setSubjects(subjectsData);
    setDisciplines(disciplinesData);
  };

  useEffect(() => {
    if (session) {
      void loadData().catch((exception) => setError(exception instanceof Error ? exception.message : 'Falha ao carregar dados.'));
    }
  }, [session]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  const startEdit = (item: ListItem) => {
    setEditingId(item.id);
    setIsNewDiscipline(false);
    
    let formattedDate = '';
    if (item.deadline) {
      // Convert ISO string to YYYY-MM-DDThh:mm for datetime-local input
      const date = new Date(item.deadline);
      const tzOffset = date.getTimezoneOffset() * 60000; // offset in milliseconds
      const localISOTime = (new Date(date.getTime() - tzOffset)).toISOString().slice(0, 16);
      formattedDate = localISOTime;
    }

    setForm({
      title: item.title,
      description: item.description || '',
      moduleId: item.moduleId || '',
      disciplineId: item.disciplineId || '',
      subjectId: item.subjectId || '',
      difficulty: item.difficulty || 'EASY',
      deadline: formattedDate
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setIsNewDiscipline(false);
    setForm(emptyForm);
  };

  const handleDisciplineChange = (val: string) => {
    if (val === '__NEW__') {
      setIsNewDiscipline(true);
      setForm({ ...form, disciplineId: '' });
    } else {
      setIsNewDiscipline(false);
      setForm({ ...form, disciplineId: val });
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const deadlineInstant = form.deadline ? new Date(form.deadline).toISOString() : null;

      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        moduleId: form.moduleId || null,
        disciplineId: form.disciplineId || null,
        subjectId: form.subjectId || null,
        difficulty: form.difficulty,
        deadline: deadlineInstant
      };

      if (editingId) {
        await apiRequest(`/lists/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest('/lists', { method: 'POST', body: JSON.stringify(payload) });
      }

      await loadData();
      resetForm();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha ao salvar a lista.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir esta lista de exercícios?')) return;
    try {
      await apiRequest<void>(`/lists/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha ao deletar lista.');
    }
  };

  const formatDeadlineDisplay = (isoStr: string | null) => {
    if (!isoStr) return 'Sem prazo';
    const date = new Date(isoStr);
    return date.toLocaleString('pt-BR');
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardBody>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionTitle title="Listas de Exercícios" description="Acesse e gerencie coleções de exercícios e acompanhe os prazos." />
              <Badge>{isAdmin ? 'Modo de Edição Administrador' : 'Somente Leitura'}</Badge>
            </div>
          </CardBody>
        </Card>

        {isAdmin ? (
          <Card>
            <CardBody>
              <form className="grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Título"><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></Field>
                  <Field label="Dificuldade">
                    <select 
                      className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                      value={form.difficulty} 
                      onChange={(event) => setForm({ ...form, difficulty: event.target.value })}
                    >
                      <option value="EASY">Fácil</option>
                      <option value="MEDIUM">Médio</option>
                      <option value="HARD">Difícil</option>
                    </select>
                  </Field>

                  <Field label="Módulo">
                    <select 
                      className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                      value={form.moduleId} 
                      onChange={(event) => setForm({ ...form, moduleId: event.target.value })}
                    >
                      <option value="">Nenhum módulo selecionado</option>
                      {modules.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Disciplina">
                    {isNewDiscipline ? (
                      <div className="flex gap-2">
                        <Input 
                          value={form.disciplineId} 
                          onChange={(event) => setForm({ ...form, disciplineId: event.target.value })} 
                          placeholder="Digite o nome da nova disciplina"
                        />
                        <SecondaryButton type="button" onClick={() => {
                          setIsNewDiscipline(false);
                          setForm({ ...form, disciplineId: '' });
                        }}>
                          Selecionar existente
                        </SecondaryButton>
                      </div>
                    ) : (
                      <select 
                        className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                        value={form.disciplineId} 
                        onChange={(event) => handleDisciplineChange(event.target.value)}
                      >
                        <option value="">Nenhuma disciplina selecionada</option>
                        <option value="__NEW__">+ Criar nova disciplina...</option>
                        {disciplines.map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    )}
                  </Field>

                  <Field label="Assunto">
                    <select 
                      className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                      value={form.subjectId} 
                      onChange={(event) => setForm({ ...form, subjectId: event.target.value })}
                    >
                      <option value="">Nenhum assunto selecionado</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Prazo final (Deadline)"><Input type="datetime-local" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} /></Field>
                </div>

                <Field label="Descrição"><TextArea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
                
                {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : editingId ? 'Atualizar Lista' : 'Criar Lista'}</Button>
                  {editingId ? <SecondaryButton type="button" onClick={resetForm}>Cancelar</SecondaryButton> : null}
                </div>
              </form>
            </CardBody>
          </Card>
        ) : null}

        <section className="grid gap-4 md:grid-cols-2">
          {lists.length ? lists.map((item) => {
            const assocModule = modules.find((m) => m.id === item.moduleId);
            const assocDiscipline = disciplines.find((d) => d.id === item.disciplineId);
            const assocSubject = subjects.find((s) => s.id === item.subjectId);

            return (
              <Card key={item.id} className="hover:border-ink-400 transition duration-300">
                <div onClick={() => router.push(`/lists/${item.id}`)} className="cursor-pointer h-full flex flex-col justify-between">
                  <CardBody className="space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-ink-900 leading-snug">{item.title}</h3>
                          <p className="text-xs text-ink-400 mt-0.5">Prazo: {formatDeadlineDisplay(item.deadline)}</p>
                        </div>
                        <Badge>{translateDifficult(item.difficulty)}</Badge>
                      </div>
                      
                      {item.description ? (
                        <p className="text-sm leading-relaxed text-ink-600 mt-2 line-clamp-3">{item.description}</p>
                      ) : (
                        <p className="text-xs text-ink-400 italic mt-2">Sem descrição</p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-ink-100 flex flex-col gap-2">
                      <div className="flex flex-wrap gap-3 text-xs text-ink-500">
                        <span>Módulo: <strong className="text-ink-700">{assocModule ? assocModule.name : 'Nenhum'}</strong></span>
                        <span>Disciplina: <strong className="text-ink-700">{assocDiscipline ? assocDiscipline.name : 'Nenhuma'}</strong></span>
                        <span>Assunto: <strong className="text-ink-700">{assocSubject ? assocSubject.name : 'Nenhum'}</strong></span>
                      </div>

                      {isAdmin ? (
                        <div className="flex gap-2 mt-2 pt-2 border-t border-dashed border-ink-100" onClick={(event) => event.stopPropagation()}>
                          <SecondaryButton type="button" onClick={() => startEdit(item)}>Editar</SecondaryButton>
                          <SecondaryButton type="button" onClick={() => void handleDelete(item.id)}>Excluir</SecondaryButton>
                        </div>
                      ) : null}
                    </div>
                  </CardBody>
                </div>
              </Card>
            );
          }) : <EmptyState title="Nenhuma lista de exercícios encontrada" />}
        </section>
      </div>
    </AppShell>
  );
}
