"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/app-shell';
import { Badge, Card, CardBody, EmptyState, SectionTitle, SecondaryButton } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { ContentItem, ModuleItem } from '@/lib/types';
import { FileRenderer } from '@/components/FileRenderer';

export default function ModuleDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { loading, session } = useRequireAuth();

  const [module, setModule] = useState<ModuleItem | null>(null);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [topics, setTopics] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState('');
  const [pageLoading, setPageLoading] = useState(true);
  const [fileMetaCache, setFileMetaCache] = useState<Record<string, { id: string; filename: string; contentType?: string }>>({});

  useEffect(() => {
    if (!session || !id) return;

    const loadData = async () => {
      try {
        setPageLoading(true);
        const [moduleData, allContents, subjectsData, topicsData] = await Promise.all([
          apiRequest<ModuleItem>(`/modules/${id}`),
          apiRequest<ContentItem[]>('/contents'),
          apiRequest<{ id: string; name: string }[]>('/subjects'),
          apiRequest<{ id: string; name: string }[]>('/topics')
        ]);

        setModule(moduleData);
        setContents(allContents.filter((c) => c.moduleId === id));
        setSubjects(subjectsData);
        setTopics(topicsData);
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Falha ao carregar os detalhes do módulo.');
      } finally {
        setPageLoading(false);
      }
    };

    void loadData();
  }, [session, id]);

  // Load metadata for all files across all contents
  useEffect(() => {
    if (!session || !contents.length) return;
    const allFileIds = Array.from(new Set(contents.flatMap((c) => c.fileIds || [])));
    allFileIds.forEach(async (fileId) => {
      if (fileId.length !== 36 || fileMetaCache[fileId]) return;
      try {
        const meta = await apiRequest<{ id: string; filename: string; contentType?: string }>(`/files/${fileId}/metadata`);
        if (meta) {
          setFileMetaCache((prev) => ({ ...prev, [fileId]: meta }));
        }
      } catch {}
    });
  }, [session, contents]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Botão Voltar */}
        <div className="flex items-center justify-between">
          <SecondaryButton 
            onClick={() => router.push('/modules')} 
            className="group flex items-center gap-2 hover:border-ink-400 transition duration-300"
          >
            <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1">←</span>
            Voltar para Módulos
          </SecondaryButton>
        </div>

        {pageLoading ? (
          <div className="py-16 text-center text-ink-500">Carregando detalhes do módulo...</div>
        ) : error ? (
          <Card>
            <CardBody>
              <p className="text-sm text-red-600 font-medium">{error}</p>
            </CardBody>
          </Card>
        ) : module ? (
          <div className="space-y-6">
            {/* Detalhes do Módulo */}
            <Card className="bg-gradient-to-br from-white to-ink-50/20 border border-ink-200 overflow-hidden">
              {module.image ? (
                <div className="h-48 w-full overflow-hidden bg-slate-100 border-b border-ink-100 flex items-center justify-center">
                  <img 
                    src={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/files/${module.image}`} 
                    alt={module.name} 
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}
              <CardBody className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-ink-900 tracking-tight">{module.name}</h1>
                    <p className="text-sm text-ink-500 font-medium mt-1">{module.type}</p>
                  </div>
                </div>
                {module.description ? (
                  <p className="text-base leading-relaxed text-ink-700">{module.description}</p>
                ) : (
                  <p className="text-sm text-ink-400 italic">Sem descrição disponível para este módulo.</p>
                )}
              </CardBody>
            </Card>

            {/* Listagem de Conteúdos Vinculados */}
            <div className="space-y-4">
              <SectionTitle 
                title={`Conteúdos Vinculados (${contents.length})`} 
                description="Todos os materiais textuais e arquivos associados a este módulo." 
              />

              {contents.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {contents.map((content) => {
                    const assocSubject = subjects.find((s) => s.id === content.subjectId);
                    const assocTopic = topics.find((t) => t.id === content.topicId);

                    return (
                      <Card key={content.id} className="hover:shadow-md transition-all duration-300">
                        <CardBody className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-semibold text-lg text-ink-900 leading-snug">{content.name}</h3>
                              <p className="text-xs text-ink-400 uppercase tracking-wider font-semibold mt-1">{content.type}</p>
                            </div>
                          </div>
                          
                          {content.description ? (
                            <p className="text-sm leading-relaxed text-ink-600">{content.description}</p>
                          ) : null}

                          {content.text ? (
                            <div className="space-y-2">
                              <div className="rounded-xl bg-ink-50/50 p-4 border border-ink-100 text-sm leading-relaxed text-ink-700 line-clamp-3">
                                {content.text}
                              </div>
                              <div className="flex justify-end">
                                <Link 
                                  href={`/contents/${content.id}`} 
                                  className="inline-flex items-center text-xs font-semibold text-ink-900 hover:text-ink-700 transition"
                                >
                                  Ver completo →
                                </Link>
                              </div>
                            </div>
                          ) : null}

                          {content.fileIds && content.fileIds.length ? (
                            <div className="flex flex-wrap gap-4 pt-2">
                              {content.fileIds.map((fileId) => {
                                const meta = fileMetaCache[fileId];
                                return (
                                  <FileRenderer 
                                    key={fileId} 
                                    fileId={fileId}
                                    filename={meta ? meta.filename : `Arquivo-${fileId.slice(0, 8)}`}
                                    contentType={meta ? meta.contentType : undefined}
                                  />
                                );
                              })}
                            </div>
                          ) : null}

                          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-500 border-t border-ink-100 pt-2 mt-2">
                            <span>Assunto: <strong className="text-ink-700">{assocSubject ? assocSubject.name : 'Nenhum'}</strong></span>
                            <span>Tópico: <strong className="text-ink-700">{assocTopic ? assocTopic.name : 'Nenhum'}</strong></span>
                          </div>
                        </CardBody>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <EmptyState 
                  title="Nenhum conteúdo vinculado" 
                  description="Este módulo ainda não possui conteúdos cadastrados na plataforma." 
                />
              )}
            </div>
          </div>
        ) : (
          <EmptyState 
            title="Módulo não encontrado" 
            description="O módulo solicitado não pôde ser encontrado no sistema." 
          />
        )}
      </div>
    </AppShell>
  );
}
