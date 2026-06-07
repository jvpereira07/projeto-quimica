'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  type ChartCategory,
  type PlotlyChartConfig,
  type DataPoint,
  CHART_CATEGORIES,
  PRESETS_BY_CATEGORY,
  getPresetConfig,
  getStressStrainAnnotations,
} from './chartPresets';

interface ChartModalProps {
  initial?: string; // Serialized JSON PlotlyChartConfig
  onConfirm: (content: string) => void;
  onClose: () => void;
}

// Live Plotly preview component inside the modal
function LiveChartPreview({ config }: { config: PlotlyChartConfig }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!containerRef.current) return;

    let active = true;
    let plotlyInstance: any = null;

    const renderPlot = async () => {
      try {
        setLoading(true);
        const Plotly = (await import('plotly.js-dist-min') as any).default;

        if (!active || !containerRef.current) return;

        const xData = config.dataPoints.map((p) => p.x);
        const yData = config.dataPoints.map((p) => p.y);

        const traces: any[] = [];
        let lineShape: 'linear' | 'spline' = 'spline';
        let traceColor = '#3b82f6';
        let fill: 'none' | 'tozeroy' = 'none';
        let fillcolor = 'rgba(59, 130, 246, 0.1)';

        const annotations: any[] = [];

        if (config.type === 'tensao_deformacao') {
          if (config.preset === 'vidro') {
            traceColor = '#0f172a';
            lineShape = 'linear';
          } else if (config.preset === 'elastomero') {
            traceColor = '#ec4899';
            lineShape = 'spline';
          } else {
            traceColor = '#2563eb';
            lineShape = 'spline';
          }
          annotations.push(...getStressStrainAnnotations(config.dataPoints));
        }

        traces.push({
          x: xData,
          y: yData,
          type: 'scatter',
          mode: 'lines+markers',
          name: 'Dados',
          line: {
            color: traceColor,
            width: 3,
            shape: lineShape,
          },
          marker: {
            size: 6,
            color: traceColor,
          },
          fill: fill,
          fillcolor: fillcolor,
        });

        const layout = {
          title: {
            text: config.title || 'Preview do Gráfico',
            font: {
              family: 'Outfit, Inter, system-ui, sans-serif',
              size: 13,
              color: '#0f172a',
              weight: 'bold',
            },
            yref: 'container',
            y: 0.95,
          },
          margin: { t: 40, r: 15, l: 35, b: 35 },
          paper_bgcolor: 'rgba(0,0,0,0)',
          plot_bgcolor: 'rgba(0,0,0,0)',
          xaxis: {
            title: {
              text: config.xAxisTitle,
              font: { size: 9, color: '#64748b' },
            },
            gridcolor: '#f8fafc',
            zerolinecolor: '#f1f5f9',
            tickfont: { size: 8, color: '#64748b' },
          },
          yaxis: {
            title: {
              text: config.yAxisTitle,
              font: { size: 9, color: '#64748b' },
            },
            gridcolor: '#f8fafc',
            zerolinecolor: '#f1f5f9',
            tickfont: { size: 8, color: '#64748b' },
          },
          showlegend: false,
          annotations: annotations,
        };

        const plotConfig = {
          responsive: true,
          displayModeBar: false,
        };

        if (containerRef.current) {
          containerRef.current.innerHTML = '';
          plotlyInstance = await Plotly.newPlot(containerRef.current, traces, layout, plotConfig);
        }
      } catch (err) {
        setError('Erro ao desenhar o preview');
      } finally {
        if (active) setLoading(false);
      }
    };

    void renderPlot();

    return () => {
      active = false;
      if (plotlyInstance) {
        import('plotly.js-dist-min')
          .then((m) => {
            m.default.purge(containerRef.current!);
          })
          .catch(() => {});
      }
    };
  }, [config]);

  return (
    <div className="relative w-full h-[220px] bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center overflow-hidden">
      {loading && (
        <div className="absolute inset-0 bg-slate-50/80 flex items-center justify-center z-10">
          <div className="flex items-center gap-2">
            <div className="w-3.5 h-3.5 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
            <span className="text-[10px] text-slate-400 font-semibold">Atualizando preview...</span>
          </div>
        </div>
      )}
      {error && <div className="text-xs text-red-500 font-medium">⚠️ {error}</div>}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}

export function ChartModal({ initial = '', onConfirm, onClose }: ChartModalProps) {
  // Setup default config
  const defaultConf: PlotlyChartConfig = {
    type: 'tensao_deformacao',
    preset: 'aco',
    title: 'Ensaio de Tração - Aço Estrutural',
    xAxisTitle: 'Deformação (%)',
    yAxisTitle: 'Tensão (MPa)',
    dataPoints: [
      { x: 0, y: 0 },
      { x: 0.2, y: 250 },
      { x: 1.2, y: 250 },
      { x: 12.0, y: 450 },
      { x: 17.5, y: 340 },
    ],
  };

  const [config, setConfig] = useState<PlotlyChartConfig>(() => {
    if (initial) {
      try {
        return JSON.parse(initial) as PlotlyChartConfig;
      } catch {}
    }
    return defaultConf;
  });

  const [pointsText, setPointsText] = useState<string>('');
  const [pointsError, setPointsError] = useState<string>('');

  // Synchronize data points array to coordinates text area on load or config preset change
  useEffect(() => {
    const mainStr = config.dataPoints.map((p) => `${p.x}, ${p.y}`).join('\n');
    setPointsText(mainStr);
    setPointsError('');
  }, [config.preset, config.type]); // Run on preset/type change only

  // Validate coordinates input and update config
  const handlePointsChange = (text: string) => {
    setPointsText(text);
    setPointsError('');

    try {
      const lines = text.split('\n').filter((l) => l.trim() !== '');
      const parsedPoints: DataPoint[] = [];

      for (const line of lines) {
        const parts = line.split(',');
        if (parts.length !== 2) {
          throw new Error('Cada linha deve ter exatamente dois valores separados por vírgula (X, Y)');
        }
        const x = parseFloat(parts[0].trim());
        const y = parseFloat(parts[1].trim());

        if (isNaN(x) || isNaN(y)) {
          throw new Error('As coordenadas devem ser números válidos');
        }
        parsedPoints.push({ x, y });
      }

      setConfig((prev) => {
        const updated = { ...prev };
        updated.dataPoints = parsedPoints;
        // If they manually edit points, automatically set preset to 'custom'
        if (prev.preset !== 'custom') {
          updated.preset = 'custom';
        }
        return updated;
      });
    } catch (err: any) {
      setPointsError(err.message || 'Erro de formatação nos pontos');
    }
  };

  const handleCategoryChange = (cat: ChartCategory) => {
    const presets = PRESETS_BY_CATEGORY[cat];
    const defaultPreset = presets[0]?.value || 'custom';
    const newConfig = getPresetConfig(cat, defaultPreset);
    setConfig(newConfig);
  };

  const handlePresetChange = (presetVal: string) => {
    const newConfig = getPresetConfig(config.type, presetVal);
    setConfig(newConfig);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pointsError) return;
    onConfirm(JSON.stringify(config));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm overflow-y-auto py-8">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📊</span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Configurar Gráfico Científico</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Escolha um preset químico/físico ou crie a sua própria curva de pontos.
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Form Area */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          
          {/* Live Preview */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Visualização Interativa</label>
            <LiveChartPreview config={config} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Categoria do Gráfico</label>
              <select
                value={config.type}
                onChange={(e) => handleCategoryChange(e.target.value as ChartCategory)}
                className="w-full text-sm rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 cursor-pointer"
              >
                {CHART_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Preset Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Preset / Curva de Exemplo</label>
              <select
                value={config.preset}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="w-full text-sm rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 cursor-pointer"
              >
                {PRESETS_BY_CATEGORY[config.type]?.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                {config.preset === 'custom' && (
                  <option value="custom">Personalizado (Modificado)</option>
                )}
              </select>
            </div>
          </div>

          {/* Titles customization */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Título do Gráfico</label>
              <input
                type="text"
                value={config.title}
                onChange={(e) => setConfig((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Ex: Curva de Escoamento - Aço"
                className="w-full text-sm rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Eixo X (Rótulo)</label>
                <input
                  type="text"
                  value={config.xAxisTitle}
                  onChange={(e) => setConfig((prev) => ({ ...prev, xAxisTitle: e.target.value }))}
                  placeholder="Ex: Deformação (%)"
                  className="w-full text-sm rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Eixo Y (Rótulo)</label>
                <input
                  type="text"
                  value={config.yAxisTitle}
                  onChange={(e) => setConfig((prev) => ({ ...prev, yAxisTitle: e.target.value }))}
                  placeholder="Ex: Tensão (MPa)"
                  className="w-full text-sm rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
                />
              </div>
            </div>
          </div>

          {/* Coordinates Input */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-semibold text-slate-700">
                Pontos de Coordenadas (X, Y)
              </label>
              {config.preset !== 'custom' && (
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                  Preset ativo
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400">
              Digite uma coordenada por linha no formato: <strong>X, Y</strong> (ex: 5, 2.5). Modificar os pontos mudará automaticamente para Personalizado.
            </p>

            <div>
              <textarea
                value={pointsText}
                onChange={(e) => handlePointsChange(e.target.value)}
                placeholder="0, 0&#10;1, 10&#10;2, 25"
                className="w-full h-32 text-xs font-mono rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-blue-400 leading-relaxed"
              />
            </div>

            {pointsError && (
              <p className="text-xs text-red-500 font-medium">⚠️ {pointsError}</p>
            )}
          </div>
        </form>

        {/* Actions bar */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!!pointsError}
            className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Confirmar e Inserir
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
