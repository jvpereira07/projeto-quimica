'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { SecondaryButton } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { UserAnnotationItem } from '@/lib/types';
import { BlockRenderer } from '@/components/note-editor/BlockRenderer';
import { ContextMenu } from '@/components/note-editor/ContextMenu';
import { BlockModal } from '@/components/note-editor/BlockModal';
import { ChartModal } from '@/components/note-editor/ChartModal';
import {
  type Block,
  type BlockType,
  type NoteDocument,
  createBlock,
  parseNoteContent,
} from '@/components/note-editor/types';

// Import KaTeX CSS globally
import 'katex/dist/katex.min.css';

const AUTOSAVE_DELAY = 1500;

export default function NoteEditorPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { session, loading } = useRequireAuth();

  const [doc, setDoc] = useState<NoteDocument>({ title: '', blocks: [] });
  const [pageLoading, setPageLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [slashMenuIndex, setSlashMenuIndex] = useState<number | null>(null);

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; blockIndex: number } | null>(null);

  // Block modal state (for formula blocks)
  const [blockModal, setBlockModal] = useState<{
    type: BlockType;
    editingId?: string;
    insertAfterIndex?: number;
  } | null>(null);

  // Chart modal state
  const [chartModal, setChartModal] = useState<{
    editingId?: string;
    insertAfterIndex?: number;
  } | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const docRef = useRef(doc);
  docRef.current = doc;

  // --- Load note ---
  useEffect(() => {
    if (!session || !id) return;
    apiRequest<UserAnnotationItem[]>('/me/annotations')
      .then((allNotes) => {
        const found = allNotes.find((n) => n.id === id);
        if (found) {
          setDoc(parseNoteContent(found.content));
        } else {
          setDoc({ title: 'Nova nota', blocks: [createBlock('paragraph')] });
        }
      })
      .catch(() => {})
      .finally(() => setPageLoading(false));
  }, [session, id]);


  // --- Auto-save ---
  const scheduleSave = useCallback(() => {
    setSaveStatus('unsaved');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      try {
        await apiRequest(`/me/annotations/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ content: JSON.stringify(docRef.current) }),
        });
        setSaveStatus('saved');
      } catch {
        setSaveStatus('unsaved');
      }
    }, AUTOSAVE_DELAY);
  }, [id]);

  // --- Manual save ---
  const handleManualSave = useCallback(async () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveStatus('saving');
    try {
      await apiRequest(`/me/annotations/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ content: JSON.stringify(docRef.current) }),
      });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('unsaved');
    }
  }, [id]);

  // --- Block update ---
  const updateBlock = useCallback((blockId: string, content: string) => {
    setDoc((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === blockId ? { ...b, content } : b)),
    }));
    scheduleSave();
  }, [scheduleSave]);

  // --- Insert block after index ---
  const insertBlock = useCallback((type: BlockType, content: string, afterIndex: number) => {
    const newBlock = createBlock(type, content);
    setDoc((prev) => {
      const blocks = [...prev.blocks];
      blocks.splice(afterIndex + 1, 0, newBlock);
      return { ...prev, blocks };
    });
    setFocusedIndex(afterIndex + 1);
    scheduleSave();
    return newBlock;
  }, [scheduleSave]);

  // --- Delete block ---
  const deleteBlock = useCallback((index: number) => {
    setDoc((prev) => {
      if (prev.blocks.length <= 1) return prev;
      const blocks = [...prev.blocks];
      blocks.splice(index, 1);
      return { ...prev, blocks };
    });
    setFocusedIndex(Math.max(0, index - 1));
    scheduleSave();
  }, [scheduleSave]);

  // --- Keyboard handler ---
  const handleKeyDown = useCallback((e: React.KeyboardEvent, index: number) => {
    const block = docRef.current.blocks[index];

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      // If block content ends with '/', cancel slash
      if (block.content === '/') {
        updateBlock(block.id, '');
      }
      insertBlock('paragraph', '', index);
    }

    if (e.key === 'Backspace' && block.content === '') {
      e.preventDefault();
      deleteBlock(index);
    }

    if (e.key === '/') {
      setSlashMenuIndex(index);
    } else {
      setSlashMenuIndex(null);
    }

    // Close slash menu on Escape
    if (e.key === 'Escape') {
      setSlashMenuIndex(null);
      setContextMenu(null);
    }
  }, [insertBlock, deleteBlock, updateBlock]);

  // --- Context menu ---
  const handleContextMenu = useCallback((e: React.MouseEvent, blockIndex: number) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, blockIndex });
  }, []);

  const handleContextMenuSelect = useCallback((type: BlockType) => {
    if (!contextMenu) return;
    const index = contextMenu.blockIndex;
    if (type === 'formula_linear' || type === 'formula_smiles') {
      setBlockModal({ type, insertAfterIndex: index });
    } else if (type === 'chart_plotly') {
      setChartModal({ insertAfterIndex: index });
    } else {
      insertBlock(type, '', index);
    }
    setContextMenu(null);
  }, [contextMenu, insertBlock]);

  // --- Modal confirm ---
  const handleModalConfirm = useCallback((content: string) => {
    if (!blockModal) return;
    if (blockModal.editingId) {
      // Edit existing
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) => b.id === blockModal.editingId ? { ...b, content } : b),
      }));
    } else {
      insertBlock(blockModal.type, content, blockModal.insertAfterIndex ?? doc.blocks.length - 1);
    }
    scheduleSave();
    setBlockModal(null);
  }, [blockModal, insertBlock, scheduleSave, doc.blocks.length]);

  // --- Chart modal confirm ---
  const handleChartModalConfirm = useCallback((content: string) => {
    if (!chartModal) return;
    if (chartModal.editingId) {
      // Edit existing
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) => b.id === chartModal.editingId ? { ...b, content } : b),
      }));
    } else {
      insertBlock('chart_plotly', content, chartModal.insertAfterIndex ?? doc.blocks.length - 1);
    }
    scheduleSave();
    setChartModal(null);
  }, [chartModal, insertBlock, scheduleSave, doc.blocks.length]);

  // Slash menu block select
  const handleSlashSelect = useCallback((type: BlockType) => {
    if (slashMenuIndex === null) return;
    const block = docRef.current.blocks[slashMenuIndex];
    // Clear the '/' from content
    updateBlock(block.id, '');
    if (type === 'formula_linear' || type === 'formula_smiles') {
      setBlockModal({ type, insertAfterIndex: slashMenuIndex });
    } else if (type === 'chart_plotly') {
      setChartModal({ insertAfterIndex: slashMenuIndex });
    } else {
      // Change the block type instead of inserting
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b, i) => i === slashMenuIndex ? { ...b, type } : b),
      }));
      setFocusedIndex(slashMenuIndex);
      scheduleSave();
    }
    setSlashMenuIndex(null);
  }, [slashMenuIndex, updateBlock, scheduleSave]);

  if (loading || !session) return <div className="py-16 text-center text-ink-500">Carregando...</div>;

  return (
    <AppShell>
      {/* Header bar */}
      <div className="flex items-center justify-between mb-6 gap-4">
        <SecondaryButton
          onClick={() => router.push('/notes')}
          className="group flex items-center gap-2 hover:border-ink-400 transition duration-300"
        >
          <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1">←</span>
          Notas
        </SecondaryButton>

        <div className="flex items-center gap-3">
          <span className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-colors ${
            saveStatus === 'saved' ? 'bg-emerald-50 text-emerald-600' :
            saveStatus === 'saving' ? 'bg-amber-50 text-amber-600 animate-pulse' :
            'bg-ink-100 text-ink-500'
          }`}>
            {saveStatus === 'saved' ? '✓ Salvo' : saveStatus === 'saving' ? '⏳ Salvando...' : '● Não salvo'}
          </span>

          <button
            onClick={handleManualSave}
            disabled={saveStatus === 'saving' || saveStatus === 'saved'}
            className="text-xs px-4 py-1.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Salvar agora
          </button>

          <button
            onClick={() => {
              if (window.confirm('Excluir esta nota?')) {
                void apiRequest(`/me/annotations/${id}`, { method: 'DELETE' }).then(() => router.push('/notes'));
              }
            }}
            className="text-xs px-3 py-1.5 rounded-xl border border-red-200 text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            Excluir
          </button>
        </div>
      </div>

      {pageLoading ? (
        <div className="py-20 text-center text-ink-500">Carregando nota...</div>
      ) : (
        <div className="max-w-3xl mx-auto">
          {/* Title */}
          <div className="mb-8">
            <input
              type="text"
              value={doc.title}
              onChange={(e) => {
                setDoc((prev) => ({ ...prev, title: e.target.value }));
                scheduleSave();
              }}
              placeholder="Título da nota..."
              className="w-full text-4xl font-bold text-ink-900 tracking-tight outline-none bg-transparent placeholder:text-ink-200 border-none"
            />
          </div>

          {/* Blocks */}
          <div className="space-y-2">
            {doc.blocks.map((block, index) => (
              <div
                key={block.id}
                className="group relative"
                onClick={() => setFocusedIndex(index)}
              >
                {/* Block drag handle / type indicator */}
                <div className="absolute -left-8 top-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                  <button
                    className="w-5 h-5 flex items-center justify-center text-ink-300 hover:text-ink-600 hover:bg-ink-100 rounded text-xs"
                    onContextMenu={(e) => handleContextMenu(e, index)}
                    onClick={(e) => { e.stopPropagation(); handleContextMenu(e, index); }}
                  >
                    ⋮⋮
                  </button>
                </div>

                <BlockRenderer
                  block={block}
                  index={index}
                  focusedIndex={focusedIndex}
                  onChange={updateBlock}
                  onKeyDown={handleKeyDown}
                  onContextMenu={handleContextMenu}
                />

                {/* Edit button for chem, chart and calculator blocks */}
                {(block.type === 'formula_linear' || block.type === 'formula_smiles' || block.type === 'chart_plotly' || block.type === 'chem_calculator') && (
                  <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
                    {block.type !== 'chem_calculator' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (block.type === 'chart_plotly') {
                            setChartModal({ editingId: block.id });
                          } else {
                            setBlockModal({ type: block.type as BlockType, editingId: block.id });
                          }
                        }}
                        className="text-xs px-2 py-1 bg-white border border-ink-200 rounded-lg text-ink-600 hover:bg-ink-50 shadow-sm"
                      >
                        ✏️ Editar
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteBlock(index); }}
                      className="text-xs px-2 py-1 bg-white border border-red-200 rounded-lg text-red-400 hover:bg-red-50 shadow-sm"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            ))}

            {/* Add new block button */}
            <button
              onClick={() => insertBlock('paragraph', '', doc.blocks.length - 1)}
              className="w-full text-left px-3 py-3 text-sm text-ink-300 hover:text-ink-500 hover:bg-ink-50 rounded-xl transition-colors mt-4"
            >
              + Clique para adicionar um bloco, ou clique com botão direito em um bloco existente
            </button>
          </div>
        </div>
      )}

      {/* Slash command menu */}
      {slashMenuIndex !== null && (
        <ContextMenu
          x={200}
          y={300}
          onSelect={handleSlashSelect}
          onClose={() => setSlashMenuIndex(null)}
        />
      )}

      {/* Right-click context menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onSelect={handleContextMenuSelect}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* Formula/SMILES modal */}
      {blockModal && (
        <BlockModal
          blockType={blockModal.type}
          initial={blockModal.editingId ? doc.blocks.find(b => b.id === blockModal.editingId)?.content : ''}
          onConfirm={handleModalConfirm}
          onClose={() => setBlockModal(null)}
        />
      )}

      {/* Chart modal */}
      {chartModal && (
        <ChartModal
          initial={chartModal.editingId ? doc.blocks.find(b => b.id === chartModal.editingId)?.content : ''}
          onConfirm={handleChartModalConfirm}
          onClose={() => setChartModal(null)}
        />
      )}
    </AppShell>
  );
}
