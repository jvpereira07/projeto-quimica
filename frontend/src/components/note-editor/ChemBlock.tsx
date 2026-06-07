'use client';

import { useEffect, useRef, useState } from 'react';
import type { Block } from './types';

// Dynamically import KaTeX to avoid SSR issues
let katexLoaded = false;
let katexModule: typeof import('katex') | null = null;

async function loadKatex() {
  if (katexLoaded) return katexModule;
  const k = await import('katex');
  await import('katex/contrib/mhchem/mhchem.js');
  katexModule = k;
  katexLoaded = true;
  return k;
}

interface ChemBlockProps {
  block: Block;
  onContextMenu: (e: React.MouseEvent, index: number) => void;
  index: number;
}

export function ChemBlock({ block, onContextMenu, index }: ChemBlockProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!block.content) return;

    if (block.type === 'formula_linear') {
      // Render with KaTeX + mhchem
      const renderLatex = async () => {
        const k = await loadKatex();
        if (!k || !containerRef.current) return;
        try {
          setError('');
          k.default.render(`\\ce{${block.content}}`, containerRef.current, {
            throwOnError: false,
            displayMode: true,
          });
        } catch (e) {
          setError(String(e));
        }
      };
      void renderLatex();
    } else if (block.type === 'formula_smiles') {
      // Render SMILES with smiles-drawer
      const renderSmiles = async () => {
        if (!canvasRef.current) return;
        try {
          setError('');
          const SmilesDrawer = (await import('smiles-drawer')).default;
          const drawer = new SmilesDrawer.Drawer({
            width: 400,
            height: 280,
            bondThickness: 1.2,
            fontSizeLarge: 8,
            fontSizeSmall: 6,
            themes: {
              dark: {
                C: '#e2e8f0', O: '#f87171', N: '#60a5fa', S: '#fbbf24',
                P: '#a78bfa', F: '#34d399', CL: '#34d399', BR: '#f97316',
                I: '#8b5cf6', H: '#e2e8f0', DEFAULT: '#e2e8f0',
                BACKGROUND: '#1e293b',
              },
              light: {
                C: '#1e293b', O: '#dc2626', N: '#2563eb', S: '#d97706',
                P: '#7c3aed', F: '#059669', CL: '#059669', BR: '#ea580c',
                I: '#6d28d9', H: '#1e293b', DEFAULT: '#1e293b',
                BACKGROUND: '#f8fafc',
              },
            },
          });
          SmilesDrawer.parse(block.content, (tree: unknown) => {
            drawer.draw(tree, canvasRef.current, 'light', false);
          }, (err: any) => {
            setError(err?.message || String(err));
          });
        } catch (e) {
          setError(String(e));
        }
      };
      void renderSmiles();
    }
  }, [block.content, block.type]);

  if (!block.content) {
    return (
      <div
        className="flex items-center justify-center h-24 rounded-xl border-2 border-dashed border-ink-200 text-ink-400 text-sm cursor-pointer"
        onContextMenu={(e) => onContextMenu(e, index)}
      >
        {block.type === 'formula_linear' ? '⚗️ Fórmula química vazia — clique com botão direito para editar' : '🧬 Estrutura molecular vazia — clique com botão direito para editar'}
      </div>
    );
  }

  return (
    <div
      className="relative group flex flex-col items-center py-4 px-6 rounded-xl bg-gradient-to-br from-slate-50 to-blue-50/30 border border-slate-200 cursor-pointer"
      onContextMenu={(e) => onContextMenu(e, index)}
    >
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <span className="text-xs text-ink-400 bg-white px-2 py-0.5 rounded border border-ink-100">
          {block.type === 'formula_linear' ? '⚗️ LaTeX \ce{}' : '🧬 SMILES'}
        </span>
      </div>

      {block.type === 'formula_linear' && (
        <div ref={containerRef} className="overflow-x-auto max-w-full" />
      )}

      {block.type === 'formula_smiles' && (
        <canvas
          ref={canvasRef}
          width={400}
          height={280}
          className="max-w-full rounded-lg"
          style={{ maxHeight: 280 }}
        />
      )}

      {error && (
        <p className="mt-2 text-xs text-red-500 font-mono">{error}</p>
      )}

      <p className="mt-2 text-xs text-ink-400 font-mono truncate max-w-full">{block.content}</p>
    </div>
  );
}
