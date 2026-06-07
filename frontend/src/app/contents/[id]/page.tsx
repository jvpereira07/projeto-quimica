"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Badge, Card, CardBody, EmptyState, SectionTitle, SecondaryButton } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { ContentItem, ModuleItem } from '@/lib/types';
import { FileRenderer } from '@/components/FileRenderer';

export default function ContentDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { loading, session } = useRequireAuth();

  const [content, setContent] = useState<ContentItem | null>(null);
  const [module, setModule] = useState<ModuleItem | null>(null);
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
        // 1. Fetch content details
        const contentData = await apiRequest<ContentItem>(`/contents/${id}`);
        console.log("Content data loaded:", contentData);
        setContent(contentData);

        // 2. Fetch dependencies
        const [modulesData, subjectsData, topicsData] = await Promise.all([
          apiRequest<ModuleItem[]>('/modules'),
          apiRequest<{ id: string; name: string }[]>('/subjects'),
          apiRequest<{ id: string; name: string }[]>('/topics')
        ]);

        if (contentData.moduleId) {
          const matchedModule = modulesData.find((m) => m.id === contentData.moduleId);
          if (matchedModule) setModule(matchedModule);
        }

        setSubjects(subjectsData);
        setTopics(topicsData);
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Falha ao carregar o conteúdo.');
      } finally {
        setPageLoading(false);
      }
    };

    void loadData();
  }, [session, id]);

  // Load metadata for attachments
  useEffect(() => {
    if (!session || !content?.fileIds) return;
    content.fileIds.forEach(async (fileId) => {
      if (fileId.length !== 36 || fileMetaCache[fileId]) return;
      try {
        const meta = await apiRequest<{ id: string; filename: string; contentType?: string }>(`/files/${fileId}/metadata`);
        if (meta) {
          setFileMetaCache((prev) => ({ ...prev, [fileId]: meta }));
        }
      } catch {}
    });
  }, [session, content?.fileIds]);

  if (loading || !session) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  const handleBack = () => {
    if (content?.moduleId) {
      router.push(`/modules/${content.moduleId}`);
    } else {
      router.push('/modules');
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Botão de Voltar */}
        <div className="flex items-center">
          <SecondaryButton 
            onClick={handleBack} 
            className="group flex items-center gap-2 hover:border-ink-400 transition duration-300"
          >
            <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1">←</span>
            Voltar para o Módulo
          </SecondaryButton>
        </div>

        {pageLoading ? (
          <div className="py-16 text-center text-ink-500">Carregando o conteúdo...</div>
        ) : error ? (
          <Card>
            <CardBody>
              <p className="text-sm text-red-600 font-medium">{error}</p>
            </CardBody>
          </Card>
        ) : content ? (
          <div className="space-y-6">
            {/* Cabeçalho do Conteúdo */}
            <Card className="bg-gradient-to-br from-white to-ink-50/10 border border-ink-200">
              <CardBody className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h1 className="text-3xl font-extrabold text-ink-900 tracking-tight leading-tight">{content.name}</h1>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-ink-500">
                      <span className="font-semibold text-ink-700 uppercase tracking-wider text-xs bg-ink-100 px-2 py-0.5 rounded">
                        {content.type}
                      </span>
                      {module ? (
                        <span>
                          Módulo: <strong className="text-ink-700 font-semibold">{module.name}</strong>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {content.description ? (
                  <p className="text-base text-ink-600 leading-relaxed border-l-2 border-ink-300 pl-4 italic">
                    {content.description}
                  </p>
                ) : null}
              </CardBody>
            </Card>

            {/* Texto Principal */}
            {content.text ? (
              <Card className="border border-ink-200 shadow-sm leading-relaxed">
                <CardBody className="prose max-w-none text-ink-800 text-base space-y-4 whitespace-pre-wrap">
                  {content.text}
                </CardBody>
              </Card>
            ) : (
              <Card className="bg-ink-50/50 border border-dashed border-ink-200">
                <CardBody className="text-center py-10 text-ink-400 italic">
                  Este conteúdo não possui texto principal cadastrado.
                </CardBody>
              </Card>
            )}

            {/* Metadados adicionais e arquivos */}
            <div className="grid gap-4 md:grid-cols-2">
              {/* Metadados */}
              <Card>
                <CardBody className="space-y-3">
                  <SectionTitle title="Classificação" />
                  <div className="space-y-2 text-sm text-ink-700 pt-1">
                    <div className="flex justify-between border-b border-ink-100 pb-1.5">
                      <span className="text-ink-500 font-medium">Assunto:</span>
                      <span className="font-semibold text-ink-900">
                        {subjects.find((s) => s.id === content.subjectId)?.name || 'Nenhum'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-500 font-medium">Tópico:</span>
                      <span className="font-semibold text-ink-900">
                        {topics.find((t) => t.id === content.topicId)?.name || 'Nenhum'}
                      </span>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Arquivos */}
              <Card>
                <CardBody className="space-y-3">
                  <SectionTitle title="Arquivos Anexados" />
                  {content.fileIds && content.fileIds.length ? (
                    <div className="flex flex-col gap-4 pt-2">
                      {content.fileIds.map((fileId) => {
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
                  ) : (
                    <p className="text-xs text-ink-400 italic pt-1">Nenhum arquivo anexado a este conteúdo.</p>
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        ) : (
          <EmptyState 
            title="Conteúdo não encontrado" 
            description="O conteúdo solicitado não pôde ser encontrado no sistema." 
          />
        )}
      </div>
    </AppShell>
  );
}
