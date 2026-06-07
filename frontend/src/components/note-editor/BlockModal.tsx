'use client';

import { useEffect, useRef, useState } from 'react';
import type { Block, BlockType } from './types';

interface BlockModalProps {
  blockType: BlockType;
  initial?: string;
  onConfirm: (content: string) => void;
  onClose: () => void;
}

// Live KaTeX preview
function LatexPreview({ formula }: { formula: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current || !formula) return;
    const render = async () => {
      const k = await import('katex');
      await import('katex/contrib/mhchem/mhchem.js');
      try {
        k.default.render(`\\ce{${formula}}`, ref.current!, {
          throwOnError: false,
          displayMode: true,
        });
      } catch {}
    };
    void render();
  }, [formula]);

  if (!formula) return <p className="text-ink-400 text-sm text-center py-4">Digite uma fórmula para ver o preview</p>;
  return <div ref={ref} className="overflow-x-auto text-center py-4" />;
}

// Live SMILES preview
function SmilesPreview({ smiles }: { smiles: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!smiles || !canvasRef.current) return;
    setError('');
    const render = async () => {
      try {
        const SmilesDrawer = (await import('smiles-drawer')).default;
        const drawer = new SmilesDrawer.Drawer({ width: 380, height: 240,
          themes: { light: { C: '#1e293b', O: '#dc2626', N: '#2563eb', S: '#d97706', P: '#7c3aed', F: '#059669', CL: '#059669', BR: '#ea580c', I: '#6d28d9', H: '#1e293b', DEFAULT: '#1e293b', BACKGROUND: '#f8fafc' } }
        });
        SmilesDrawer.parse(smiles, (tree: unknown) => {
          drawer.draw(tree, canvasRef.current, 'light', false);
        }, (err: any) => setError(err?.message || String(err)));
      } catch (e) { setError(String(e)); }
    };
    void render();
  }, [smiles]);

  if (!smiles) return <p className="text-ink-400 text-sm text-center py-4">Digite uma notação SMILES para ver a estrutura</p>;
  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <canvas ref={canvasRef} width={380} height={240} className="rounded-xl border border-ink-100 bg-slate-50 max-w-full" />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function BlockModal({ blockType, initial = '', onConfirm, onClose }: BlockModalProps) {
  const [value, setValue] = useState(initial);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const isFormula = blockType === 'formula_linear' || blockType === 'formula_smiles';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) onConfirm(value.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl mx-4 overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-ink-100">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{blockType === 'formula_linear' ? '⚗️' : '🧬'}</span>
            <div>
              <h2 className="text-lg font-bold text-ink-900">
                {blockType === 'formula_linear' ? 'Fórmula Química Linear' : 'Estrutura Molecular (SMILES)'}
              </h2>
              <p className="text-xs text-ink-400 mt-0.5">
                {blockType === 'formula_linear'
                  ? 'Use notação \ce{} — ex: H2SO4, Ca(OH)2, C6H12O6'
                  : 'Use notação SMILES — ex: CC(=O)O para ácido acético'}
              </p>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="px-6 py-4 bg-slate-50/50 border-b border-ink-100 min-h-[120px] flex items-center justify-center">
          {blockType === 'formula_linear' ? (
            <LatexPreview formula={value} />
          ) : (
            <SmilesPreview smiles={value} />
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-2">
              {blockType === 'formula_linear' ? 'Fórmula (sem \\ce{})' : 'Notação SMILES'}
            </label>
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={blockType === 'formula_linear' ? 'ex: H2SO4' : 'ex: CC(=O)O'}
              className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm font-mono text-ink-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {blockType === 'formula_linear' && (
            <div className="bg-blue-50 rounded-xl px-4 py-3 text-xs text-blue-700 space-y-1">
              <p className="font-semibold">Exemplos:</p>
              <div className="grid grid-cols-2 gap-1 font-mono">
                {['H2O', 'H2SO4', 'Ca(OH)2', 'C6H12O6', 'NaCl', 'CO2', 'HCl', 'NH3'].map(ex => (
                  <button key={ex} type="button" onClick={() => setValue(ex)}
                    className="text-left px-2 py-0.5 hover:bg-blue-100 rounded cursor-pointer">
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          )}

          {blockType === 'formula_smiles' && (
            <div className="bg-purple-50 rounded-xl px-4 py-3 text-xs text-purple-700 space-y-1">
              <p className="font-semibold">Exemplos de SMILES:</p>
              <div className="grid grid-cols-1 gap-1 font-mono">
                {[
                  ['CC(=O)O', 'Ácido acético'],
                  ['C1CCCCC1', 'Ciclohexano'],
                  ['c1ccccc1', 'Benzeno'],
                  ['OCC(O)C(O)C(O)CO', 'Glicose (abrev.)'],
                ].map(([smiles, name]) => (
                  <button key={smiles} type="button" onClick={() => setValue(smiles)}
                    className="text-left px-2 py-0.5 hover:bg-purple-100 rounded cursor-pointer flex gap-2">
                    <span className="font-mono">{smiles}</span>
                    <span className="text-purple-400">— {name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={!value.trim()}
              className="flex-1 px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              Inserir bloco
            </button>
            <button type="button" onClick={onClose}
              className="px-4 py-2.5 border border-ink-200 text-ink-700 text-sm font-semibold rounded-xl hover:bg-ink-50 transition-colors">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
