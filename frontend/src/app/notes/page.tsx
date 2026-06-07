'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Card, CardBody, EmptyState, SectionTitle } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { UserAnnotationItem } from '@/lib/types';
import { parseNoteContent } from '@/components/note-editor/types';

export default function NotesPage() {
  const router = useRouter();
  const { session, loading } = useRequireAuth();
  const [notes, setNotes] = useState<UserAnnotationItem[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const loadNotes = async () => {
    const data = await apiRequest<UserAnnotationItem[]>('/me/annotations');
    setNotes(data);
  };

  useEffect(() => {
    if (!session) return;
    void loadNotes()
      .catch(() => {})
      .finally(() => setPageLoading(false));
  }, [session]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  const handleNewNote = async () => {
    setCreating(true);
    try {
      const initial = JSON.stringify({
        title: 'Nova nota',
        blocks: [{ id: crypto.randomUUID(), type: 'paragraph', content: '' }],
      });
      const created = await apiRequest<UserAnnotationItem>('/me/annotations', {
        method: 'POST',
        body: JSON.stringify({ content: initial }),
      });
      router.push(`/notes/${created.id}`);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Excluir esta nota?')) return;
    await apiRequest(`/me/annotations/${id}`, { method: 'DELETE' });
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const getNoteTitle = (note: UserAnnotationItem) => {
    const doc = parseNoteContent(note.content);
    return doc.title || 'Sem título';
  };

  const getNotePreview = (note: UserAnnotationItem) => {
    const doc = parseNoteContent(note.content);
    const textBlock = doc.blocks.find((b) => b.content && b.type !== 'formula_linear' && b.type !== 'formula_smiles' && b.type !== 'divider');
    return textBlock?.content?.slice(0, 100) || '';
  };

  const getBlockSummary = (note: UserAnnotationItem) => {
    const doc = parseNoteContent(note.content);
    const hasFormula = doc.blocks.some((b) => b.type === 'formula_linear');
    const hasSmiles = doc.blocks.some((b) => b.type === 'formula_smiles');
    const tags: string[] = [];
    if (hasFormula) tags.push('⚗️ Fórmulas');
    if (hasSmiles) tags.push('🧬 Estruturas');
    return tags;
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-ink-900 tracking-tight">Minhas Notas</h1>
            <p className="text-sm text-ink-500 mt-1">Anotações pessoais com suporte a fórmulas químicas</p>
          </div>
          <button
            onClick={handleNewNote}
            disabled={creating}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-all shadow-sm hover:shadow-md"
          >
            <span className="text-lg leading-none">+</span>
            {creating ? 'Criando...' : 'Nova nota'}
          </button>
        </div>

        {pageLoading ? (
          <div className="py-16 text-center text-ink-500">Carregando notas...</div>
        ) : notes.length === 0 ? (
          <Card>
            <CardBody>
              <EmptyState
                title="Nenhuma nota ainda"
                description="Crie sua primeira nota para começar a anotar conceitos e fórmulas químicas."
              />
              <div className="mt-6 flex justify-center">
                <button
                  onClick={handleNewNote}
                  disabled={creating}
                  className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
                >
                  Criar primeira nota
                </button>
              </div>
            </CardBody>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {notes.map((note) => {
              const tags = getBlockSummary(note);
              return (
                <div
                  key={note.id}
                  onClick={() => router.push(`/notes/${note.id}`)}
                  className="group relative bg-white rounded-2xl border border-ink-200 p-5 cursor-pointer hover:border-blue-300 hover:shadow-md transition-all duration-200"
                >
                  {/* Delete button */}
                  <button
                    onClick={(e) => void handleDelete(note.id, e)}
                    className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity w-7 h-7 rounded-lg bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 flex items-center justify-center text-xs"
                  >
                    ✕
                  </button>

                  {/* Note icon */}
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold mb-3">
                    📝
                  </div>

                  <h3 className="font-semibold text-ink-900 leading-tight mb-1 pr-6 line-clamp-1">
                    {getNoteTitle(note)}
                  </h3>

                  <p className="text-sm text-ink-500 leading-relaxed line-clamp-2 min-h-[2.5rem]">
                    {getNotePreview(note) || <span className="italic">Nota vazia</span>}
                  </p>

                  {tags.length > 0 && (
                    <div className="flex gap-1.5 mt-3 flex-wrap">
                      {tags.map((tag) => (
                        <span key={tag} className="text-xs px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full border border-blue-100">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
