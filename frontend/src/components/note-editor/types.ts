// Block types for the Notion-style chemistry editor
export type BlockType =
  | 'paragraph'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bullet'
  | 'numbered'
  | 'formula_linear'
  | 'formula_smiles'
  | 'divider'
  | 'code'
  | 'chart_plotly'
  | 'chem_calculator';

export interface Block {
  id: string;
  type: BlockType;
  content: string;
  attrs?: Record<string, string>;
}

export interface NoteDocument {
  title: string;
  blocks: Block[];
}

export const BLOCK_LABELS: Record<BlockType, string> = {
  paragraph: 'Parágrafo',
  heading1: 'Título 1',
  heading2: 'Título 2',
  heading3: 'Título 3',
  bullet: 'Lista',
  numbered: 'Lista Numerada',
  formula_linear: 'Fórmula Química (LaTeX)',
  formula_smiles: 'Estrutura Molecular (SMILES)',
  divider: 'Divisor',
  code: 'Código',
  chart_plotly: 'Gráfico Científico (Plotly)',
  chem_calculator: 'Calculadoras Científicas',
};

export const BLOCK_ICONS: Record<BlockType, string> = {
  paragraph: '¶',
  heading1: 'H1',
  heading2: 'H2',
  heading3: 'H3',
  bullet: '•',
  numbered: '1.',
  formula_linear: '⚗️',
  formula_smiles: '🧬',
  divider: '—',
  code: '</>',
  chart_plotly: '📊',
  chem_calculator: '🧮',
};

export function createBlock(type: BlockType, content = ''): Block {
  return {
    id: crypto.randomUUID(),
    type,
    content,
  };
}

export function parseNoteContent(raw: string | null): NoteDocument {
  if (!raw) return { title: 'Nova nota', blocks: [createBlock('paragraph')] };
  try {
    const parsed = JSON.parse(raw) as NoteDocument;
    if (parsed.blocks && Array.isArray(parsed.blocks)) return parsed;
  } catch {}
  // Fallback: treat as plain text paragraph
  return { title: 'Nota importada', blocks: [createBlock('paragraph', raw)] };
}
