'use client';

import type { Block } from './types';
import { TextBlock } from './TextBlock';
import { ChemBlock } from './ChemBlock';
import { ChartBlock } from './ChartBlock';
import { CalculatorBlock } from './CalculatorBlock';

interface BlockRendererProps {
  block: Block;
  index: number;
  focusedIndex: number | null;
  onChange: (id: string, content: string) => void;
  onKeyDown: (e: React.KeyboardEvent, index: number) => void;
  onContextMenu: (e: React.MouseEvent, index: number) => void;
}

export function BlockRenderer({ block, index, focusedIndex, onChange, onKeyDown, onContextMenu }: BlockRendererProps) {
  if (block.type === 'divider') {
    return (
      <div onContextMenu={(e) => onContextMenu(e, index)} className="py-2 cursor-pointer group">
        <hr className="border-ink-200 group-hover:border-ink-400 transition-colors" />
      </div>
    );
  }

  if (block.type === 'formula_linear' || block.type === 'formula_smiles') {
    return <ChemBlock block={block} index={index} onContextMenu={onContextMenu} />;
  }

  if (block.type === 'chart_plotly') {
    return <ChartBlock block={block} index={index} onContextMenu={onContextMenu} />;
  }

  if (block.type === 'chem_calculator') {
    return <CalculatorBlock block={block} onChange={onChange} index={index} onContextMenu={onContextMenu} />;
  }

  return (
    <TextBlock
      block={block}
      index={index}
      onChange={onChange}
      onKeyDown={onKeyDown}
      onContextMenu={onContextMenu}
      focused={focusedIndex === index}
    />
  );
}
