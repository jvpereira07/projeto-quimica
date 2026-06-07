"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Badge, Button, Card, CardBody, EmptyState, Field, Input, SectionTitle, SecondaryButton, TextArea } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { ModuleItem } from '@/lib/types';
import { readSession } from '@/lib/session';

type ModuleForm = {
  name: string;
  type: string;
  imageId: string;
  description: string;
};

const emptyForm: ModuleForm = { name: '', type: '', imageId: '', description: '' };

export default function ModulesPage() {
  const router = useRouter();
  const { loading, session, isAdmin } = useRequireAuth();
  const [items, setItems] = useState<ModuleItem[]>([]);
  const [form, setForm] = useState<ModuleForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [fileMetaCache, setFileMetaCache] = useState<Record<string, { id: string; filename: string }>>({});

  // Load metadata for module cover images (both from form and list items)
  useEffect(() => {
    if (!session) return;
    const formId = form.imageId.trim();
    const itemIds = items.map((item) => item.image).filter(Boolean) as string[];
    const allIds = Array.from(new Set([formId, ...itemIds])).filter(id => id.length === 36);

    allIds.forEach(async (id) => {
      if (fileMetaCache[id]) return;
      try {
        const meta = await apiRequest<{ id: string; filename: string }>(`/files/${id}/metadata`);
        if (meta) {
          setFileMetaCache((prev) => ({ ...prev, [id]: meta }));
        }
      } catch {}
    });
  }, [session, form.imageId, items]);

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
      setFileMetaCache((prev) => ({ ...prev, [data.id]: data }));
      setForm((prev) => ({ ...prev, imageId: data.id }));
    } catch (err: any) {
      setUploadError(err.message || 'Erro durante o upload');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const loadItems = async () => {
    const modulesData = await apiRequest<ModuleItem[]>('/modules');
    setItems(modulesData);
  };

  useEffect(() => {
    if (session) {
      void loadItems().catch((exception) => setError(exception instanceof Error ? exception.message : 'Falha ao carregar módulos'));
    }
  }, [session]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  const startEdit = (item: ModuleItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      type: item.type,
      imageId: item.image || '',
      description: item.description || ''
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        name: form.name,
        type: form.type,
        imageId: form.imageId.trim() ? form.imageId.trim() : null,
        description: form.description || null
      };

      if (editingId) {
        await apiRequest(`/modules/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest('/modules', { method: 'POST', body: JSON.stringify(payload) });
      }

      await loadItems();
      resetForm();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha ao salvar módulo');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir este módulo?')) return;
    await apiRequest<void>(`/modules/${id}`, { method: 'DELETE' });
    await loadItems();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardBody>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionTitle title="Módulos" description="Listagem e manutenção dos módulos da plataforma." />
              <Badge>{isAdmin ? 'Edição liberada para admin' : 'Somente leitura'}</Badge>
            </div>
          </CardBody>
        </Card>

        {isAdmin ? (
          <Card>
            <CardBody>
              <form className="grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Nome"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
                  <Field label="Tipo"><Input value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} /></Field>
                  <div className="md:col-span-2 border border-ink-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink-700">Imagem de Capa (Módulo)</span>
                      <label 
                        htmlFor="module-image-uploader" 
                        className={`px-3 py-1.5 rounded-xl bg-ink-900 text-white text-xs font-semibold hover:bg-ink-800 transition cursor-pointer flex items-center gap-1.5 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        {uploading ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Enviando...
                          </>
                        ) : (
                          <>📤 Enviar imagem</>
                        )}
                      </label>
                      <input 
                        id="module-image-uploader" 
                        type="file" 
                        accept="image/*"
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

                    {/* Image Attachment Preview */}
                    <div className="pt-1">
                      {!form.imageId.trim() ? (
                        <p className="text-xs text-ink-400 italic py-2">Nenhuma imagem enviada para este módulo.</p>
                      ) : (
                        (() => {
                          const meta = fileMetaCache[form.imageId.trim()];
                          return (
                            <div className="flex items-center justify-between bg-white border border-ink-100 px-3 py-2 rounded-xl text-xs">
                              <div className="flex items-center gap-2 truncate pr-2">
                                <span className="text-slate-400">🖼️</span>
                                <span className="font-medium text-ink-800 truncate" title={meta ? meta.filename : form.imageId}>
                                  {meta ? meta.filename : `ID da Imagem: ${form.imageId.slice(0, 8)}...`}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setForm((prev) => ({ ...prev, imageId: '' }));
                                }}
                                className="text-red-500 hover:text-red-700 font-bold px-1.5"
                                title="Remover imagem"
                              >
                                ✕
                              </button>
                            </div>
                          );
                        })()
                      )}
                    </div>
                  </div>
                  <Field label="Descrição"><Input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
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

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.length ? items.map((item) => {
            return (
              <Card 
                key={item.id}
                className="cursor-pointer transition-all duration-300 hover:border-ink-400 hover:shadow-md overflow-hidden"
              >
                <div 
                  onClick={() => router.push(`/modules/${item.id}`)}
                  className="h-full flex flex-col justify-between"
                >
                  {item.image ? (
                    <div className="h-40 w-full overflow-hidden bg-slate-100 border-b border-ink-100 flex items-center justify-center">
                      <img 
                        src={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/files/${item.image}`} 
                        alt={item.name} 
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                      />
                    </div>
                  ) : null}
                  <CardBody className="space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold text-ink-900">{item.name}</h3>
                          <p className="text-sm text-ink-500">{item.type}</p>
                        </div>
                      </div>
                      <p className="text-sm leading-6 text-ink-600 mt-3">{item.description || 'Sem descrição'}</p>
                    </div>
                    
                    {isAdmin ? (
                      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-ink-100" onClick={(event) => event.stopPropagation()}>
                        <SecondaryButton type="button" onClick={() => startEdit(item)}>Editar</SecondaryButton>
                        <SecondaryButton type="button" onClick={() => void handleDelete(item.id)}>Excluir</SecondaryButton>
                      </div>
                    ) : null}
                  </CardBody>
                </div>
              </Card>
            );
          }) : <EmptyState title="Nenhum módulo cadastrado" />}
        </section>
      </div>
    </AppShell>
  );
}
