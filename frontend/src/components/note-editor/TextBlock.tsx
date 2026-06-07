'use client';

import React, { useEffect, useRef } from 'react';
import type { Block } from './types';

interface TextBlockProps {
  block: Block;
  index: number;
  onChange: (id: string, content: string) => void;
  onKeyDown: (e: React.KeyboardEvent, index: number) => void;
  onContextMenu: (e: React.MouseEvent, index: number) => void;
  focused?: boolean;
}

const tagMap: Record<string, React.ElementType> = {
  heading1: 'h1',
  heading2: 'h2',
  heading3: 'h3',
  bullet: 'li',
  numbered: 'li',
  code: 'code',
  paragraph: 'p',
};

const classMap: Record<string, string> = {
  heading1: 'text-3xl font-bold text-ink-900 tracking-tight leading-tight',
  heading2: 'text-2xl font-semibold text-ink-900 tracking-tight leading-snug',
  heading3: 'text-xl font-semibold text-ink-800 tracking-tight',
  bullet: 'text-base text-ink-700 list-disc ml-5',
  numbered: 'text-base text-ink-700 list-decimal ml-5',
  code: 'font-mono text-sm bg-ink-100 text-ink-800 px-3 py-2 rounded-lg block w-full',
  paragraph: 'text-base text-ink-700 leading-relaxed',
};

const PLACEHOLDER_MAP: Record<string, string> = {
  heading1: 'Título 1',
  heading2: 'Título 2',
  heading3: 'Título 3',
  bullet: 'Item da lista',
  numbered: 'Item numerado',
  code: 'Código...',
  paragraph: 'Digite algo ou pressione / para comandos...',
};

export function TextBlock({ block, index, onChange, onKeyDown, onContextMenu, focused }: TextBlockProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ref.current && ref.current.textContent !== block.content) {
      ref.current.textContent = block.content;
    }
  }, [block.content]);

  useEffect(() => {
    if (focused && ref.current) {
      ref.current.focus();
      const range = document.createRange();
      const sel = window.getSelection();
      range.selectNodeContents(ref.current);
      range.collapse(false);
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, [focused]);

  const Tag = tagMap[block.type] ?? 'p';
  const cls = classMap[block.type] ?? classMap.paragraph;
  const placeholder = PLACEHOLDER_MAP[block.type] ?? '';

  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-block-id={block.id}
      className={`${cls} outline-none min-h-[1.5em] w-full cursor-text empty:before:content-[attr(data-placeholder)] empty:before:text-ink-300 empty:before:pointer-events-none`}
      data-placeholder={placeholder}
      onInput={(e: React.FormEvent<HTMLElement>) => onChange(block.id, (e.target as HTMLElement).textContent ?? '')}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => onKeyDown(e, index)}
      onContextMenu={(e: React.MouseEvent<HTMLElement>) => onContextMenu(e, index)}
    />
  );
}
