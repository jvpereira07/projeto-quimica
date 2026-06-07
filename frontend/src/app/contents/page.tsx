"use client";

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Badge, Button, Card, CardBody, EmptyState, Field, Input, SectionTitle, SecondaryButton, TextArea } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import { readSession } from '@/lib/session';
import type { ContentItem, ModuleItem } from '@/lib/types';
import { FileRenderer } from '@/components/FileRenderer';

type ContentForm = {
  name: string;
  text: string;
  description: string;
  fileIds: string;
  type: string;
  subjectId: string;
  topicId: string;
  moduleId: string;
};

const emptyForm: ContentForm = {
  name: '', text: '', description: '', fileIds: '', type: '', subjectId: '', topicId: '', moduleId: ''
};

function parseIds(value: string) {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

export default function ContentsPage() {
  const { loading, session, isAdmin } = useRequireAuth();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [topics, setTopics] = useState<{ id: string; name: string }[]>([]);
  const [isNewSubject, setIsNewSubject] = useState(false);
  const [isNewTopic, setIsNewTopic] = useState(false);
  const [form, setForm] = useState<ContentForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [fileMetaCache, setFileMetaCache] = useState<Record<string, { id: string; filename: string; contentType?: string }>>({});
  const [uploading, setUploading] = useState(false);

  const loadItems = async () => {
    const [contentsData, modulesData, subjectsData, topicsData] = await Promise.all([
      apiRequest<ContentItem[]>('/contents'),
      apiRequest<ModuleItem[]>('/modules'),
      apiRequest<{ id: string; name: string }[]>('/subjects'),
      apiRequest<{ id: string; name: string }[]>('/topics')
    ]);
    setItems(contentsData);
    setModules(modulesData);
    setSubjects(subjectsData);
    setTopics(topicsData);
  };

  useEffect(() => {
    if (session) {
      void loadItems().catch((exception) => setError(exception instanceof Error ? exception.message : 'Falha ao carregar conteúdos'));
    }
  }, [session]);

  // Load metadata for all file IDs (both form files and items list files)
  useEffect(() => {
    if (!session) return;
    const formIds = form.fileIds.split(',').map((x) => x.trim()).filter(Boolean);
    const itemIds = items.flatMap((item) => item.fileIds || []);
    const allFileIds = Array.from(new Set([...formIds, ...itemIds]));

    allFileIds.forEach(async (id) => {
      if (id.length !== 36 || fileMetaCache[id]) return;
      try {
        const meta = await apiRequest<{ id: string; filename: string; contentType?: string }>(`/files/${id}/metadata`);
        if (meta) {
          setFileMetaCache((prev) => ({ ...prev, [id]: meta }));
        }
      } catch {}
    });
  }, [session, form.fileIds, items]);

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
      const newIds: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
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
        newIds.push(data.id);
        setFileMetaCache((prev) => ({ ...prev, [data.id]: data }));
      }

      const currentIds = form.fileIds.split(',').map((x) => x.trim()).filter(Boolean);
      const combined = [...currentIds, ...newIds].join(', ');
      setForm((prev) => ({ ...prev, fileIds: combined }));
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

  const startEdit = (item: ContentItem) => {
    setEditingId(item.id);
    setIsNewSubject(false);
    setIsNewTopic(false);
    setForm({
      name: item.name,
      text: item.text || '',
      description: item.description || '',
      fileIds: item.fileIds.join(', '),
      type: item.type,
      subjectId: item.subjectId || '',
      topicId: item.topicId || '',
      moduleId: item.moduleId || ''
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setIsNewSubject(false);
    setIsNewTopic(false);
    setForm(emptyForm);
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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        name: form.name,
        text: form.text || null,
        description: form.description || null,
        fileIds: parseIds(form.fileIds),
        type: form.type,
        subjectId: form.subjectId.trim() || null,
        topicId: form.topicId.trim() || null,
        moduleId: form.moduleId.trim() || null
      };

      if (editingId) {
        await apiRequest(`/contents/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest('/contents', { method: 'POST', body: JSON.stringify(payload) });
      }

      await loadItems();
      resetForm();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha ao salvar conteúdo');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir este conteúdo?')) return;
    await apiRequest<void>(`/contents/${id}`, { method: 'DELETE' });
    await loadItems();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card><CardBody><SectionTitle title="Conteúdos" description="Conteúdo textual e material vinculados aos módulos." /></CardBody></Card>

        {isAdmin ? (
          <Card>
            <CardBody>
              <form className="grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Nome"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
                  <Field label="Tipo"><Input value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} /></Field>
                  <Field label="Módulo">
                    <select 
                      className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200"
                      value={form.moduleId} 
                      onChange={(event) => setForm({ ...form, moduleId: event.target.value })}
                    >
                      <option value="">Nenhum módulo selecionado</option>
                      {modules.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.type})
                        </option>
                      ))}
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
                  <div className="md:col-span-2 border border-ink-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink-700">Arquivos Anexados</span>
                      <label 
                        htmlFor="file-uploader" 
                        className={`px-3 py-1.5 rounded-xl bg-ink-900 text-white text-xs font-semibold hover:bg-ink-800 transition cursor-pointer flex items-center gap-1.5 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        {uploading ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Enviando...
                          </>
                        ) : (
                          <>📤 Enviar arquivo</>
                        )}
                      </label>
                      <input 
                        id="file-uploader" 
                        type="file" 
                        multiple 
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

                    {/* Attachment List */}
                    <div className="grid grid-cols-1 gap-2 max-h-[160px] overflow-y-auto pr-1">
                      {form.fileIds.split(',').map(x => x.trim()).filter(Boolean).length === 0 ? (
                        <p className="text-xs text-ink-400 italic py-2">Nenhum arquivo enviado para este conteúdo.</p>
                      ) : (
                        form.fileIds.split(',').map(x => x.trim()).filter(Boolean).map((fileId) => {
                          const meta = fileMetaCache[fileId];
                          return (
                            <div key={fileId} className="flex items-center justify-between bg-white border border-ink-100 px-3 py-2 rounded-xl text-xs">
                              <div className="flex items-center gap-2 truncate pr-2">
                                <span className="text-slate-400">📄</span>
                                <span className="font-medium text-ink-800 truncate" title={meta ? meta.filename : fileId}>
                                  {meta ? meta.filename : `ID: ${fileId.slice(0, 8)}...`}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const currentIds = form.fileIds.split(',').map((x) => x.trim()).filter(Boolean);
                                  const filtered = currentIds.filter(id => id !== fileId).join(', ');
                                  setForm((prev) => ({ ...prev, fileIds: filtered }));
                                }}
                                className="text-red-500 hover:text-red-700 font-bold px-1.5"
                                title="Remover anexo"
                              >
                                ✕
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
                <Field label="Descrição"><TextArea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
                <Field label="Texto"><TextArea value={form.text} onChange={(event) => setForm({ ...form, text: event.target.value })} /></Field>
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
            const associatedModule = modules.find((m) => m.id === item.moduleId);
            const associatedSubject = subjects.find((s) => s.id === item.subjectId);
            const associatedTopic = topics.find((t) => t.id === item.topicId);

            return (
              <Card key={item.id}>
                <CardBody className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-ink-900">{item.name}</h3>
                      <p className="text-sm text-ink-500">{item.type}</p>
                    </div>
                  </div>
                  <p className="text-sm leading-6 text-ink-600">{item.description || 'Sem descrição'}</p>
                  {item.text ? <p className="rounded-2xl bg-ink-50 p-4 text-sm leading-6 text-ink-700">{item.text}</p> : null}
                  <div className="flex flex-wrap gap-3 text-xs text-ink-500">
                    <span>Módulo: <strong className="text-ink-700">{associatedModule ? associatedModule.name : 'Nenhum'}</strong></span>
                    <span>Assunto: <strong className="text-ink-700">{associatedSubject ? associatedSubject.name : 'Nenhum'}</strong></span>
                    <span>Tópico: <strong className="text-ink-700">{associatedTopic ? associatedTopic.name : 'Nenhum'}</strong></span>
                  </div>
                  {item.fileIds && item.fileIds.length ? (
                    <div className="flex flex-col gap-2 pt-2 border-t border-ink-100">
                      <span className="text-xs font-bold text-ink-700">Arquivos Anexados:</span>
                      <div className="flex flex-wrap gap-4 pt-1">
                        {item.fileIds.map((fileId) => {
                          const meta = fileMetaCache[fileId];
                          return (
                            <FileRenderer 
                              key={fileId} 
                              fileId={fileId}
                              filename={meta ? meta.filename : `Arquivo-${fileId.slice(0, 8)}`}
                              contentType={meta ? meta.contentType : undefined}
                              autoPreview={true}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                  {isAdmin ? (
                    <div className="flex flex-wrap gap-2">
                      <SecondaryButton type="button" onClick={() => startEdit(item)}>Editar</SecondaryButton>
                      <SecondaryButton type="button" onClick={() => void handleDelete(item.id)}>Excluir</SecondaryButton>
                    </div>
                  ) : null}
                </CardBody>
              </Card>
            );
          }) : <EmptyState title="Nenhum conteúdo cadastrado" />}
        </section>
      </div>
    </AppShell>
  );
}
