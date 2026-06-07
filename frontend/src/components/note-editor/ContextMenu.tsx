'use client';

import { useEffect, useRef } from 'react';
import { BLOCK_ICONS, BLOCK_LABELS, type BlockType } from './types';

const BLOCK_GROUPS = [
  {
    label: 'Texto',
    types: ['paragraph', 'heading1', 'heading2', 'heading3', 'bullet', 'numbered'] as BlockType[],
  },
  {
    label: 'Química & Gráficos',
    types: ['formula_linear', 'formula_smiles', 'chart_plotly', 'chem_calculator'] as BlockType[],
  },
  {
    label: 'Outros',
    types: ['code', 'divider'] as BlockType[],
  },
];

interface ContextMenuProps {
  x: number;
  y: number;
  onSelect: (type: BlockType) => void;
  onClose: () => void;
}

export function ContextMenu({ x, y, onSelect, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  // Adjust position to not overflow viewport
  const adjustedX = Math.min(x, window.innerWidth - 240);
  const adjustedY = Math.min(y, window.innerHeight - 360);

  return (
    <div
      ref={ref}
      className="fixed z-50 bg-white rounded-2xl shadow-2xl border border-ink-100 overflow-y-auto max-h-[320px] w-56 py-2"
      style={{ left: adjustedX, top: adjustedY }}
    >
      <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-ink-400 sticky top-0 bg-white z-10">
        Inserir bloco
      </p>
      {BLOCK_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="px-3 pt-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-300">
            {group.label}
          </p>
          {group.types.map((type) => (
            <button
              key={type}
              className="w-full flex items-center gap-3 px-3 py-2 text-sm text-ink-700 hover:bg-ink-50 transition-colors text-left"
              onClick={() => { onSelect(type); onClose(); }}
            >
              <span className="w-7 h-7 rounded-lg bg-ink-100 flex items-center justify-center text-xs font-bold text-ink-600 flex-shrink-0">
                {BLOCK_ICONS[type]}
              </span>
              <span>{BLOCK_LABELS[type]}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
