"use client";

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Badge, Button, Card, CardBody, EmptyState, Field, Input, SectionTitle, SecondaryButton, TextArea } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import { readSession } from '@/lib/session';
import type { ExerciseItem, UserExerciseItem } from '@/lib/types';
import { FileRenderer } from '@/components/FileRenderer';

type ExerciseForm = {
  listId: string;
  type: string;
  statement: string;
  attachmentId: string;
  resolution: string;
  subjectId: string;
  topicId: string;
  disciplineId: string;
  competenceId: string;
  difficult: string;
  alternatives: { id?: string; text: string; correct: boolean }[];
};

const emptyForm: ExerciseForm = {
  listId: '', type: '', statement: '', attachmentId: '', resolution: '', subjectId: '', topicId: '', disciplineId: '', competenceId: '', difficult: 'EASY', alternatives: []
};

const translateDifficult = (diff: string | null) => {
  if (!diff) return 'n/a';
  switch (diff.toUpperCase()) {
    case 'EASY': return 'Fácil';
    case 'MEDIUM': return 'Médio';
    case 'HARD': return 'Difícil';
    default: return diff;
  }
};

export default function ExercisesPage() {
  const { loading, session, isAdmin } = useRequireAuth();
  const [items, setItems] = useState<ExerciseItem[]>([]);
  const [userAnswers, setUserAnswers] = useState<UserExerciseItem[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [lists, setLists] = useState<{ id: string; title: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [topics, setTopics] = useState<{ id: string; name: string }[]>([]);
  const [disciplines, setDisciplines] = useState<{ id: string; name: string }[]>([]);
  const [competences, setCompetences] = useState<{ id: string; name: string }[]>([]);
  const [isNewSubject, setIsNewSubject] = useState(false);
  const [isNewTopic, setIsNewTopic] = useState(false);
  const [isNewDiscipline, setIsNewDiscipline] = useState(false);
  const [isNewCompetence, setIsNewCompetence] = useState(false);
  const [form, setForm] = useState<ExerciseForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadItems = async () => {
    const [exercisesData, listsData, subjectsData, topicsData, disciplinesData, competencesData, userExercisesData] = await Promise.all([
      apiRequest<ExerciseItem[]>('/exercises'),
      apiRequest<{ id: string; title: string }[]>('/lists'),
      apiRequest<{ id: string; name: string }[]>('/subjects'),
      apiRequest<{ id: string; name: string }[]>('/topics'),
      apiRequest<{ id: string; name: string }[]>('/disciplines'),
      apiRequest<{ id: string; name: string }[]>('/competences'),
      apiRequest<UserExerciseItem[]>('/me/exercises')
    ]);
    setItems(exercisesData);
    setLists(listsData);
    setSubjects(subjectsData);
    setTopics(topicsData);
    setDisciplines(disciplinesData);
    setCompetences(competencesData);
    setUserAnswers(userExercisesData);
  };

  useEffect(() => {
    if (session) {
      void loadItems().catch((exception) => setError(exception instanceof Error ? exception.message : 'Falha ao carregar exercícios'));
    }
  }, [session]);

  const [fileMetaCache, setFileMetaCache] = useState<Record<string, { id: string; filename: string; contentType?: string }>>({});
  const [uploading, setUploading] = useState(false);

  // Load metadata for attachmentId
  useEffect(() => {
    if (!session || !form.attachmentId) return;
    const id = form.attachmentId.trim();
    if (id.length !== 36 || fileMetaCache[id]) return;
    const loadMeta = async () => {
      try {
        const meta = await apiRequest<{ id: string; filename: string; contentType?: string }>(`/files/${id}/metadata`);
        if (meta) {
          setFileMetaCache((prev) => ({ ...prev, [id]: meta }));
        }
      } catch {}
    };
    void loadMeta();
  }, [session, form.attachmentId]);

  // Load metadata for all exercise attachments
  useEffect(() => {
    if (!session || !items.length) return;
    const allAttachmentIds = Array.from(new Set(items.map((item) => item.attachmentId).filter(Boolean)));
    allAttachmentIds.forEach(async (id) => {
      if (id.length !== 36 || fileMetaCache[id]) return;
      try {
        const meta = await apiRequest<{ id: string; filename: string; contentType?: string }>(`/files/${id}/metadata`);
        if (meta) {
          setFileMetaCache((prev) => ({ ...prev, [id]: meta }));
        }
      } catch {}
    });
  }, [session, items]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setUploadError('');

    const sessionData = readSession();
    const headers: Record<string, string> = {};
    if (sessionData?.accessToken) {
      headers['Authorization'] = `Bearer ${sessionData.accessToken}`;
    }

    try {
      const file = files[0];
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/files/upload`, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Falha no upload do arquivo (HTTP ${response.status})`);
      }

      const data = await response.json();
      setForm((prev) => ({ ...prev, attachmentId: data.id }));
      setFileMetaCache((prev) => ({ ...prev, [data.id]: data }));
    } catch (err: any) {
      setUploadError(err.message || 'Erro durante o upload');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  const startEdit = (item: ExerciseItem) => {
    setEditingId(item.id);
    setIsNewSubject(false);
    setIsNewTopic(false);
    setIsNewDiscipline(false);
    setForm({
      listId: item.listId || '',
      type: item.type || '',
      statement: item.statement || '',
      attachmentId: item.attachmentId || '',
      resolution: item.resolution || '',
      subjectId: item.subjectId || '',
      topicId: item.topicId || '',
      disciplineId: item.disciplineId || '',
      competenceId: item.competenceId || '',
      difficult: item.difficult || 'EASY',
      alternatives: item.alternatives || []
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setIsNewSubject(false);
    setIsNewTopic(false);
    setIsNewDiscipline(false);
    setIsNewCompetence(false);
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

  const handleSubjectChange = (val: string) => {
    if (val === '__NEW__') {
      setIsNewSubject(true);
      setForm({ ...form, subjectId: '' });
    } else {
      setIsNewSubject(false);
      setForm({ ...form, subjectId: val });
    }
  };

  const handleTopicChange = (val: string) => {
    if (val === '__NEW__') {
      setIsNewTopic(true);
      setForm({ ...form, topicId: '' });
    } else {
      setIsNewTopic(false);
      setForm({ ...form, topicId: val });
    }
  };

  const handleCompetenceChange = (val: string) => {
    if (val === '__NEW__') {
      setIsNewCompetence(true);
      setForm({ ...form, competenceId: '' });
    } else {
      setIsNewCompetence(false);
      setForm({ ...form, competenceId: val });
    }
  };

  const handleAddAlternative = () => {
    setForm(prev => ({
      ...prev,
      alternatives: [...prev.alternatives, { text: '', correct: false }]
    }));
  };

  const handleRemoveAlternative = (index: number) => {
    setForm(prev => ({
      ...prev,
      alternatives: prev.alternatives.filter((_, i) => i !== index)
    }));
  };

  const handleAlternativeTextChange = (index: number, text: string) => {
    setForm(prev => ({
      ...prev,
      alternatives: prev.alternatives.map((alt, i) => i === index ? { ...alt, text } : alt)
    }));
  };

  const handleAlternativeCorrectChange = (index: number, correct: boolean) => {
    setForm(prev => ({
      ...prev,
      alternatives: prev.alternatives.map((alt, i) => i === index ? { ...alt, correct } : alt)
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        listId: form.listId.trim() || null,
        type: form.type || null,
        statement: form.statement || null,
        attachmentId: form.attachmentId.trim() || null,
        resolution: form.resolution || null,
        subjectId: form.subjectId.trim() || null,
        topicId: form.topicId.trim() || null,
        disciplineId: form.disciplineId.trim() || null,
        competenceId: form.competenceId.trim() || null,
        difficult: form.difficult || null,
        alternatives: form.alternatives
      };

      if (editingId) {
        await apiRequest(`/exercises/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest('/exercises', { method: 'POST', body: JSON.stringify(payload) });
      }

      await loadItems();
      resetForm();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha ao salvar exercício');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir este exercício?')) return;
    await apiRequest<void>(`/exercises/${id}`, { method: 'DELETE' });
    await loadItems();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card><CardBody><SectionTitle title="Exercícios" description="Cadastro e manutenção dos exercícios da plataforma." /></CardBody></Card>

        {isAdmin ? (
          <Card>
            <CardBody>
              <form className="grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Lista">
                    <select 
                      className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                      value={form.listId} 
                      onChange={(event) => setForm({ ...form, listId: event.target.value })}
                    >
                      <option value="">Nenhuma lista selecionada</option>
                      {lists.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.title}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Tipo"><Input value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} /></Field>
                  <div className="border border-ink-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink-700">Arquivo de Anexo</span>
                      <label 
                        htmlFor="exercise-file-uploader" 
                        className={`px-3 py-1.5 rounded-xl bg-ink-900 text-white text-xs font-semibold hover:bg-ink-800 transition cursor-pointer flex items-center gap-1.5 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        {uploading ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Enviando...
                          </>
                        ) : (
                          <>📤 Enviar anexo</>
                        )}
                      </label>
                      <input 
                        id="exercise-file-uploader" 
                        type="file" 
                        className="hidden" 
                        onChange={handleFileUpload} 
                        disabled={uploading}
                      />
                    </div>
                    {uploadError ? (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 font-medium">
                        ⚠️ {uploadError}
                      </div>
                    ) : null}

                    {form.attachmentId ? (
                      (() => {
                        const meta = fileMetaCache[form.attachmentId];
                        return (
                          <div className="flex items-center justify-between bg-white border border-ink-100 px-3 py-2 rounded-xl text-xs">
                            <div className="flex items-center gap-2 truncate pr-2">
                              <span className="text-slate-400">📄</span>
                              <span className="font-medium text-ink-800 truncate" title={meta ? meta.filename : form.attachmentId}>
                                {meta ? meta.filename : `ID: ${form.attachmentId.slice(0, 8)}...`}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setForm((prev) => ({ ...prev, attachmentId: '' }));
                              }}
                              className="text-red-500 hover:text-red-700 font-bold px-1.5"
                              title="Remover anexo"
                            >
                              ✕
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <p className="text-xs text-ink-400 italic py-2">Nenhum anexo enviado.</p>
                    )}
                  </div>
                  <Field label="Dificuldade">
                    <select 
                      className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                      value={form.difficult} 
                      onChange={(event) => setForm({ ...form, difficult: event.target.value })}
                    >
                      <option value="EASY">Fácil</option>
                      <option value="MEDIUM">Médio</option>
                      <option value="HARD">Difícil</option>
                    </select>
                  </Field>
                  <Field label="Assunto">
                    {isNewSubject ? (
                      <div className="flex gap-2">
                        <Input 
                          value={form.subjectId} 
                          onChange={(event) => setForm({ ...form, subjectId: event.target.value })} 
                          placeholder="Digite o nome do novo assunto"
                        />
                        <SecondaryButton type="button" onClick={() => {
                          setIsNewSubject(false);
                          setForm({ ...form, subjectId: '' });
                        }}>
                          Selecionar existente
                        </SecondaryButton>
                      </div>
                    ) : (
                      <select 
                        className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                        value={form.subjectId} 
                        onChange={(event) => handleSubjectChange(event.target.value)}
                      >
                        <option value="">Nenhum assunto selecionado</option>
                        <option value="__NEW__">+ Criar novo assunto...</option>
                        {subjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                  <Field label="Tópico">
                    {isNewTopic ? (
                      <div className="flex gap-2">
                        <Input 
                          value={form.topicId} 
                          onChange={(event) => setForm({ ...form, topicId: event.target.value })} 
                          placeholder="Digite o nome do novo tópico"
                        />
                        <SecondaryButton type="button" onClick={() => {
                          setIsNewTopic(false);
                          setForm({ ...form, topicId: '' });
                        }}>
                          Selecionar existente
                        </SecondaryButton>
                      </div>
                    ) : (
                      <select 
                        className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                        value={form.topicId} 
                        onChange={(event) => handleTopicChange(event.target.value)}
                      >
                        <option value="">Nenhum tópico selecionado</option>
                        <option value="__NEW__">+ Criar novo tópico...</option>
                        {topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    )}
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
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                  <Field label="Competência">
                    {isNewCompetence ? (
                      <div className="flex gap-2">
                        <Input 
                          value={form.competenceId} 
                          onChange={(event) => setForm({ ...form, competenceId: event.target.value })} 
                          placeholder="Digite o nome da nova competência"
                        />
                        <SecondaryButton type="button" onClick={() => {
                          setIsNewCompetence(false);
                          setForm({ ...form, competenceId: '' });
                        }}>
                          Selecionar existente
                        </SecondaryButton>
                      </div>
                    ) : (
                      <select 
                        className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                        value={form.competenceId} 
                        onChange={(event) => handleCompetenceChange(event.target.value)}
                      >
                        <option value="">Nenhuma competência selecionada</option>
                        <option value="__NEW__">+ Criar nova competência...</option>
                        {competences.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                </div>
                <Field label="Enunciado"><TextArea value={form.statement} onChange={(event) => setForm({ ...form, statement: event.target.value })} /></Field>
                <Field label="Resolução"><TextArea value={form.resolution} onChange={(event) => setForm({ ...form, resolution: event.target.value })} /></Field>

                <div className="border-t border-ink-100 pt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-ink-900">Alternativas da Questão</h4>
                      <p className="text-xs text-ink-500">Adicione as alternativas e marque as corretas.</p>
                    </div>
                    <SecondaryButton type="button" onClick={handleAddAlternative} className="text-xs py-1.5 px-3">
                      + Adicionar Alternativa
                    </SecondaryButton>
                  </div>
                  
                  {form.alternatives.length > 0 ? (
                    <div className="space-y-3">
                      {form.alternatives.map((alt, index) => (
                        <div 
                          key={index} 
                          className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                            alt.correct 
                              ? 'border-emerald-200 bg-emerald-50/30' 
                              : 'border-ink-200 bg-white'
                          }`}
                        >
                          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold uppercase ${
                            alt.correct 
                              ? 'bg-emerald-500 text-white' 
                              : 'bg-ink-100 text-ink-600'
                          }`}>
                            {String.fromCharCode(65 + index)}
                          </span>
                          <div className="flex-1">
                            <Input
                              value={alt.text}
                              onChange={(e) => handleAlternativeTextChange(index, e.target.value)}
                              placeholder={`Texto da alternativa ${String.fromCharCode(65 + index)}`}
                              className="py-2"
                            />
                          </div>
                          <label className="flex items-center gap-2 cursor-pointer select-none px-2 text-sm text-ink-700">
                            <input
                              type="checkbox"
                              checked={alt.correct}
                              onChange={(e) => handleAlternativeCorrectChange(index, e.target.checked)}
                              className="w-4 h-4 rounded text-emerald-600 border-ink-300 focus:ring-emerald-500"
                            />
                            <span>Correta</span>
                          </label>
                          <SecondaryButton 
                            type="button" 
                            onClick={() => handleRemoveAlternative(index)} 
                            className="text-xs py-1.5 px-2.5 hover:text-red-600 border-red-200"
                          >
                            Remover
                          </SecondaryButton>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 border-2 border-dashed border-ink-200 rounded-xl bg-ink-50/50">
                      <p className="text-xs text-ink-500">Nenhuma alternativa adicionada ainda.</p>
                      <button 
                        type="button" 
                        onClick={handleAddAlternative} 
                        className="mt-2 text-xs font-semibold text-ink-700 hover:text-ink-900 underline"
                      >
                        Clique aqui para adicionar a primeira alternativa
                      </button>
                    </div>
                  )}
                </div>
                {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : editingId ? 'Atualizar' : 'Criar'}</Button>
                  {editingId ? <SecondaryButton type="button" onClick={resetForm}>Cancelar</SecondaryButton> : null}
                </div>
              </form>
            </CardBody>
          </Card>
        ) : null}

        <section className="grid gap-4 xl:grid-cols-2">
          {items.length ? items.map((item) => {
            const associatedList = lists.find((l) => l.id === item.listId);
            const associatedSubject = subjects.find((s) => s.id === item.subjectId);
            const associatedTopic = topics.find((t) => t.id === item.topicId);
            const associatedDiscipline = disciplines.find((d) => d.id === item.disciplineId);
            const associatedCompetence = competences.find((c) => c.id === item.competenceId);

            return (
              <Card key={item.id}>
                <CardBody className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-ink-900">{item.statement?.slice(0, 80) || 'Exercício sem enunciado'}</h3>
                      <p className="text-sm text-ink-500">{item.type || 'tipo não informado'}</p>
                    </div>
                    <Badge>{translateDifficult(item.difficult)}</Badge>
                  </div>
                  {item.statement ? <p className="text-sm leading-6 text-ink-600">{item.statement}</p> : null}

                  {item.attachmentId ? (
                    (() => {
                      const meta = fileMetaCache[item.attachmentId];
                      return (
                        <div className="pt-2">
                          <FileRenderer 
                            fileId={item.attachmentId}
                            filename={meta ? meta.filename : `Anexo-${item.attachmentId.slice(0, 8)}`}
                            contentType={meta ? meta.contentType : undefined}
                          />
                        </div>
                      );
                    })()
                  ) : null}

                  {item.alternatives && item.alternatives.length > 0 ? (
                    (() => {
                      const answerRecord = userAnswers.find(ua => ua.exerciseId === item.id);
                      const hasAnswered = !!answerRecord;
                      const selectedId = selectedAnswers[item.id] || (hasAnswered ? answerRecord.answerId : '');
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
                              {answerRecord.isCorrect ? (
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

                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-500 border-t border-ink-100 pt-3">
                    <span>Lista: <strong className="text-ink-700">{associatedList ? associatedList.title : 'n/a'}</strong></span>
                    <span>Assunto: <strong className="text-ink-700">{associatedSubject ? associatedSubject.name : 'n/a'}</strong></span>
                    <span>Tópico: <strong className="text-ink-700">{associatedTopic ? associatedTopic.name : 'n/a'}</strong></span>
                    <span>Disciplina: <strong className="text-ink-700">{associatedDiscipline ? associatedDiscipline.name : 'n/a'}</strong></span>
                    <span>Competência: <strong className="text-ink-700">{associatedCompetence ? associatedCompetence.name : 'n/a'}</strong></span>
                  </div>
                  {isAdmin ? (
                    <div className="flex flex-wrap gap-2">
                      <SecondaryButton type="button" onClick={() => startEdit(item)}>Editar</SecondaryButton>
                      <SecondaryButton type="button" onClick={() => void handleDelete(item.id)}>Excluir</SecondaryButton>
                    </div>
                  ) : null}
                </CardBody>
              </Card>
            );
          }) : <EmptyState title="Nenhum exercício cadastrado" />}
        </section>
      </div>
    </AppShell>
  );
}
