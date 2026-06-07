'use client';

import { useEffect, useRef, useState } from 'react';
import type { Block } from './types';
import {
  type PlotlyChartConfig,
  getStressStrainAnnotations,
} from './chartPresets';

interface ChartBlockProps {
  block: Block;
  onContextMenu: (e: React.MouseEvent, index: number) => void;
  index: number;
}

export function ChartBlock({ block, onContextMenu, index }: ChartBlockProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chartConfig, setChartConfig] = useState<PlotlyChartConfig | null>(null);

  useEffect(() => {
    if (!block.content) {
      setChartConfig(null);
      return;
    }
    try {
      const parsed = JSON.parse(block.content) as PlotlyChartConfig;
      setChartConfig(parsed);
      setError('');
    } catch {
      setError('Configuração do gráfico inválida');
      setChartConfig(null);
    }
  }, [block.content]);

  useEffect(() => {
    if (!chartConfig || !containerRef.current) return;

    let active = true;
    let plotlyInstance: any = null;

    const renderPlot = async () => {
      try {
        setLoading(true);
        const Plotly = (await import('plotly.js-dist-min') as any).default;

        if (!active || !containerRef.current) return;

        const xData = chartConfig.dataPoints.map((p) => p.x);
        const yData = chartConfig.dataPoints.map((p) => p.y);

        const traces: any[] = [];
        const annotations: any[] = [];

        // Custom styling and markers per preset
        let lineShape: 'linear' | 'spline' = 'spline';
        let traceColor = '#3b82f6';
        let fill: 'none' | 'tozeroy' = 'none';
        let fillcolor = 'rgba(59, 130, 246, 0.1)';

        if (chartConfig.type === 'tensao_deformacao') {
          if (chartConfig.preset === 'vidro') {
            traceColor = '#0f172a';
            lineShape = 'linear';
          } else if (chartConfig.preset === 'elastomero') {
            traceColor = '#ec4899';
            lineShape = 'spline';
          } else {
            traceColor = '#2563eb';
            lineShape = 'spline';
          }
          // Compute dynamic annotations for stress-strain
          const dynamicSS = getStressStrainAnnotations(chartConfig.dataPoints);
          annotations.push(...dynamicSS);
        }

        // Add main trace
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
            text: chartConfig.title,
            font: {
              family: 'Outfit, Inter, system-ui, sans-serif',
              size: 15,
              color: '#0f172a',
              weight: 'bold',
            },
            yref: 'container',
            y: 0.95,
          },
          margin: { t: 50, r: 25, l: 45, b: 45 },
          paper_bgcolor: 'rgba(0,0,0,0)',
          plot_bgcolor: 'rgba(0,0,0,0)',
          xaxis: {
            title: {
              text: chartConfig.xAxisTitle,
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 11,
                color: '#475569',
              },
            },
            gridcolor: '#f1f5f9',
            zerolinecolor: '#e2e8f0',
            tickfont: { size: 10, color: '#64748b' },
          },
          yaxis: {
            title: {
              text: chartConfig.yAxisTitle,
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 11,
                color: '#475569',
              },
            },
            gridcolor: '#f1f5f9',
            zerolinecolor: '#e2e8f0',
            tickfont: { size: 10, color: '#64748b' },
          },
          hovermode: 'closest',
          showlegend: false,
          annotations: annotations,
        };

        const config = {
          responsive: true,
          displayModeBar: false,
        };

        if (containerRef.current) {
          containerRef.current.innerHTML = '';
          plotlyInstance = await Plotly.newPlot(containerRef.current, traces, layout, config);
        }
      } catch (err) {
        console.error(err);
        setError('Erro ao desenhar o gráfico');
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
  }, [chartConfig]);

  if (!block.content) {
    return (
      <div
        className="flex flex-col items-center justify-center h-48 rounded-2xl border-2 border-dashed border-ink-200 text-ink-400 text-sm cursor-pointer hover:border-blue-400 hover:text-blue-500 transition-colors"
        onContextMenu={(e) => onContextMenu(e, index)}
      >
        <span>📊 Bloco de Gráfico Vazio</span>
        <span className="text-xs text-ink-300 mt-1">Clique com o botão direito para configurar o gráfico</span>
      </div>
    );
  }

  return (
    <div
      className="relative group p-6 rounded-2xl bg-white border border-slate-200 shadow-sm transition-all duration-300 hover:shadow-md cursor-pointer overflow-hidden"
      onContextMenu={(e) => onContextMenu(e, index)}
    >
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
          Plotly.js
        </span>
      </div>

      {error ? (
        <div className="text-center py-12 text-sm text-red-500 font-medium">
          ⚠️ {error}
        </div>
      ) : (
        <div className="w-full relative min-h-[300px]">
          {loading && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] flex items-center justify-center z-10">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
                <span className="text-xs font-semibold text-slate-500">Desenhando gráfico científico...</span>
              </div>
            </div>
          )}
          <div ref={containerRef} className="w-full" style={{ minHeight: '300px' }} />
        </div>
      )}
    </div>
  );
}
