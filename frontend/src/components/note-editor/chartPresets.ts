export interface DataPoint {
  x: number;
  y: number;
}

export interface SecondaryDataPoint {
  x: number;
  y: number;
}

export type ChartCategory = 'tensao_deformacao' | 'custom';

export interface PlotlyChartConfig {
  type: ChartCategory;
  preset: string;
  title: string;
  xAxisTitle: string;
  yAxisTitle: string;
  dataPoints: DataPoint[];
  secondaryDataPoints?: DataPoint[]; // E.g., for reactant + product in kinetics
}

export const CHART_CATEGORIES: { value: ChartCategory; label: string }[] = [
  { value: 'tensao_deformacao', label: 'Ensaio de Tração (Tensão x Deformação)' },
  { value: 'custom', label: 'Gráfico Personalizado (X x Y)' },
];

export const PRESETS_BY_CATEGORY: Record<ChartCategory, { value: string; label: string }[]> = {
  tensao_deformacao: [
    { value: 'aco', label: 'Aço Estrutural (Metal Dúctil c/ Escoamento)' },
    { value: 'cobre', label: 'Cobre Recozido (Dúctil Sem Escoamento)' },
    { value: 'vidro', label: 'Vidro Borossilicato (Comportamento Frágil)' },
    { value: 'elastomero', label: 'Borracha Natural (Elastômero)' },
  ],
  custom: [
    { value: 'custom', label: 'Pontos Personalizados' },
  ],
};

export const DEFAULT_PRESET_DATA: Record<string, Omit<PlotlyChartConfig, 'type' | 'preset'>> = {
  // --- stress-strain curves ---
  aco: {
    title: 'Ensaio de Tração - Aço Estrutural',
    xAxisTitle: 'Deformação (%)',
    yAxisTitle: 'Tensão (MPa)',
    dataPoints: [
      { x: 0, y: 0 },
      { x: 0.1, y: 150 },
      { x: 0.2, y: 250 }, // Yield strength start
      { x: 0.4, y: 252 }, // Yield plateau
      { x: 0.8, y: 250 },
      { x: 1.2, y: 250 },
      { x: 2.0, y: 280 }, // Strain hardening
      { x: 4.0, y: 340 },
      { x: 8.0, y: 410 },
      { x: 12.0, y: 450 }, // Ultimate tensile strength (UTS)
      { x: 14.0, y: 430 }, // Necking
      { x: 16.0, y: 390 },
      { x: 17.5, y: 340 }, // Fracture
    ],
  },
  cobre: {
    title: 'Ensaio de Tração - Cobre Recozido',
    xAxisTitle: 'Deformação (%)',
    yAxisTitle: 'Tensão (MPa)',
    dataPoints: [
      { x: 0, y: 0 },
      { x: 0.2, y: 45 }, // Elastic range
      { x: 0.5, y: 70 }, // Yield begins smoothly
      { x: 1.0, y: 110 },
      { x: 2.0, y: 150 },
      { x: 5.0, y: 190 },
      { x: 10.0, y: 215 },
      { x: 20.0, y: 230 }, // UTS
      { x: 30.0, y: 220 },
      { x: 40.0, y: 180 },
      { x: 45.0, y: 140 }, // Fracture
    ],
  },
  vidro: {
    title: 'Ensaio de Tração - Vidro Borossilicato',
    xAxisTitle: 'Deformação (%)',
    yAxisTitle: 'Tensão (MPa)',
    dataPoints: [
      { x: 0, y: 0 },
      { x: 0.05, y: 40 },
      { x: 0.1, y: 80 },
      { x: 0.15, y: 120 },
      { x: 0.2, y: 160 },
      { x: 0.25, y: 200 },
      { x: 0.3, y: 240 }, // Sudden brittle fracture (no yield, no UTS drop)
    ],
  },
  elastomero: {
    title: 'Ensaio de Tração - Borracha Natural',
    xAxisTitle: 'Deformação (%)',
    yAxisTitle: 'Tensão (MPa)',
    dataPoints: [
      { x: 0, y: 0 },
      { x: 50, y: 0.4 },
      { x: 100, y: 0.7 },
      { x: 200, y: 1.1 },
      { x: 300, y: 1.3 }, // Softening
      { x: 400, y: 1.8 },
      { x: 500, y: 3.2 }, // Hardening due to chain crystallization
      { x: 600, y: 6.5 },
      { x: 650, y: 9.8 }, // Fracture
    ],
  },

  // --- custom ---
  custom: {
    title: 'Gráfico Personalizado',
    xAxisTitle: 'Eixo X',
    yAxisTitle: 'Eixo Y',
    dataPoints: [
      { x: 0, y: 0 },
      { x: 10, y: 20 },
      { x: 20, y: 35 },
      { x: 30, y: 55 },
      { x: 40, y: 80 },
    ],
  },
};

export function getPresetConfig(category: ChartCategory, preset: string): PlotlyChartConfig {
  const defaults = DEFAULT_PRESET_DATA[preset] || DEFAULT_PRESET_DATA.custom;
  return {
    type: category,
    preset,
    ...defaults,
  };
}

// Compute dynamic annotations for Stress-Strain curves
export function getStressStrainAnnotations(dataPoints: DataPoint[]) {
  const annotations: any[] = [];
  if (!dataPoints || dataPoints.length < 2) return annotations;

  const rupturePt = dataPoints[dataPoints.length - 1];

  // Find Ultimate Tensile Strength (UTS) - Max Y value
  let utsPt = dataPoints[0];
  let utsIdx = 0;
  for (let i = 1; i < dataPoints.length; i++) {
    if (dataPoints[i].y > utsPt.y) {
      utsPt = dataPoints[i];
      utsIdx = i;
    }
  }

  // Find Yield Point (Escoamento)
  // We compute consecutive slopes and find where it drops below 50% of the initial elastic slope.
  let yieldPt = null;
  if (utsIdx > 1) {
    const initialSlope = (dataPoints[1].y - dataPoints[0].y) / (dataPoints[1].x - dataPoints[0].x);
    for (let i = 2; i <= utsIdx; i++) {
      const dx = dataPoints[i].x - dataPoints[i - 1].x;
      if (dx > 0) {
        const slope = (dataPoints[i].y - dataPoints[i - 1].y) / dx;
        if (slope < 0.5 * initialSlope) {
          yieldPt = dataPoints[i - 1];
          break;
        }
      }
    }
  }

  // 1. Escoamento
  if (yieldPt) {
    annotations.push({
      x: yieldPt.x,
      y: yieldPt.y,
      xref: 'x',
      yref: 'y',
      text: `Escoamento (${yieldPt.y.toFixed(0)} MPa)`,
      showarrow: true,
      arrowhead: 2,
      ax: -40,
      ay: -30,
      font: { size: 10, color: '#1e293b' },
      bgcolor: '#f1f5f9',
      bordercolor: '#cbd5e1',
      borderwidth: 1,
      borderpad: 2,
    });
  }

  // 2. UTS (only show if it's distinct from the rupture point)
  if (utsPt.x !== rupturePt.x || utsPt.y !== rupturePt.y) {
    annotations.push({
      x: utsPt.x,
      y: utsPt.y,
      xref: 'x',
      yref: 'y',
      text: `Limite de Tração / UTS (${utsPt.y.toFixed(0)} MPa)`,
      showarrow: true,
      arrowhead: 2,
      ax: 0,
      ay: -35,
      font: { size: 10, color: '#1e293b' },
      bgcolor: '#f1f5f9',
      bordercolor: '#cbd5e1',
      borderwidth: 1,
      borderpad: 2,
    });
  }

  // 3. Ruptura
  const ruptureText = yieldPt
    ? `Ruptura (${rupturePt.y.toFixed(0)} MPa)`
    : `Fratura Súbita / Frágil (${rupturePt.y.toFixed(0)} MPa)`;

  annotations.push({
    x: rupturePt.x,
    y: rupturePt.y,
    xref: 'x',
    yref: 'y',
    text: ruptureText,
    showarrow: true,
    arrowhead: 2,
    ax: 40,
    ay: yieldPt ? 30 : -30,
    font: { size: 10, color: '#1e293b' },
    bgcolor: '#f1f5f9',
    bordercolor: '#cbd5e1',
    borderwidth: 1,
    borderpad: 2,
  });

  return annotations;
}
