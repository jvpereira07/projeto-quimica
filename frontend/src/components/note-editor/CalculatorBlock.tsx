'use client';

import { useEffect, useRef, useState } from 'react';
import type { Block } from './types';
import { balanceChemicalEquation } from './chemBalancer';

// Dynamically load KaTeX to avoid SSR problems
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

interface CalculatorBlockProps {
  block: Block;
  onChange: (id: string, content: string) => void;
  onContextMenu: (e: React.MouseEvent, index: number) => void;
  index: number;
}

interface CalculatorState {
  activeTab: 'molarity' | 'equilibrium' | 'conductivity';
  // Molarity
  molSolveFor: 'M' | 'm' | 'V' | 'MM';
  molMass: string;
  molMolarMass: string;
  molVolume: string;
  molVolumeUnit: 'L' | 'mL';
  // Equilibrium
  eqEquationInput: string;
  eqKcCoeffs: { a: string; b: string; c: string; d: string };
  eqKcConcs: { A: string; B: string; C: string; D: string };
  // Conductivity
  condPreset: string;
  condResistance: string;
  condLength: string;
  condAreaMode: 'area' | 'diameter';
  condArea: string;
  condDiameter: string;
}

const MATERIAL_PRESETS: Record<
  string,
  { label: string; sigma: number; rho: number }
> = {
  custom: { label: 'Personalizado', sigma: 0, rho: 0 },
  cobre: { label: 'Cobre Recozido', sigma: 5.8e7, rho: 1.72e-8 },
  aluminio: { label: 'Alumínio', sigma: 3.5e7, rho: 2.82e-8 },
  ferro: { label: 'Ferro', sigma: 1.0e7, rho: 1.0e-7 },
  silicio: { label: 'Silício (Semicondutor)', sigma: 1.56e-3, rho: 640 },
  vidro: { label: 'Vidro Borossilicato (Isolante)', sigma: 1.0e-12, rho: 1.0e12 },
  agua_destilada: { label: 'Água Destilada', sigma: 5.5e-6, rho: 1.82e5 },
};

export function CalculatorBlock({ block, onChange, onContextMenu, index }: CalculatorBlockProps) {
  const balancedFormulaRef = useRef<HTMLDivElement>(null);

  // Initialize state
  const [state, setState] = useState<CalculatorState>(() => {
    const defaultState: CalculatorState = {
      activeTab: 'molarity',
      molSolveFor: 'M',
      molMass: '5.84',
      molMolarMass: '58.44',
      molVolume: '500',
      molVolumeUnit: 'mL',
      eqEquationInput: 'C6H12O6 + O2 -> CO2 + H2O',
      eqKcCoeffs: { a: '1', b: '1', c: '1', d: '1' },
      eqKcConcs: { A: '0.1', B: '0.2', C: '0.3', D: '0.4' },
      condPreset: 'cobre',
      condResistance: '0.15',
      condLength: '10',
      condAreaMode: 'diameter',
      condArea: '1.5',
      condDiameter: '1.38',
    };

    if (block.content) {
      try {
        const parsed = JSON.parse(block.content);
        return { ...defaultState, ...parsed };
      } catch {}
    }
    return defaultState;
  });

  // Balanced equation result
  const [balancerResult, setBalancerResult] = useState<{
    success: boolean;
    equationLatex?: string;
    error?: string;
  } | null>(null);

  // Save changes helper
  const updateState = (updater: (prev: CalculatorState) => Partial<CalculatorState>) => {
    setState((prev) => {
      const next = { ...prev, ...updater(prev) };
      onChange(block.id, JSON.stringify(next));
      return next;
    });
  };

  // Re-run balancing on tab load or input change
  useEffect(() => {
    if (state.activeTab === 'equilibrium' && state.eqEquationInput) {
      const res = balanceChemicalEquation(state.eqEquationInput);
      if (res.success) {
        setBalancerResult({ success: true, equationLatex: res.balancedEquation });
      } else {
        setBalancerResult({ success: false, error: res.error });
      }
    }
  }, [state.activeTab, state.eqEquationInput]);

  // Render balanced KaTeX formula
  useEffect(() => {
    if (balancerResult?.success && balancerResult.equationLatex && balancedFormulaRef.current) {
      const render = async () => {
        const k = await loadKatex();
        if (k && balancedFormulaRef.current) {
          try {
            k.default.render(balancerResult.equationLatex!, balancedFormulaRef.current, {
              throwOnError: false,
              displayMode: true,
            });
          } catch {}
        }
      };
      void render();
    }
  }, [balancerResult]);

  // Helper format scientific notation
  const formatScientific = (num: number): string => {
    if (num === 0) return '0';
    if (Math.abs(num) >= 1e4 || Math.abs(num) <= 1e-3) {
      return num.toExponential(4).replace('e', ' × 10^{') + '}';
    }
    return num.toLocaleString('pt-BR', { maximumFractionDigits: 5 });
  };

  // Molarity Calculations
  const calculateMolarity = () => {
    const mass = parseFloat(state.molMass) || 0;
    const mm = parseFloat(state.molMolarMass) || 0;
    const volInput = parseFloat(state.molVolume) || 0;
    const vol = state.molVolumeUnit === 'mL' ? volInput / 1000 : volInput;

    if (state.molSolveFor === 'M') {
      if (mm <= 0 || vol <= 0) return 'Valores inválidos';
      const M = mass / (mm * vol);
      return `${M.toFixed(4)} mol/L`;
    } else if (state.molSolveFor === 'm') {
      // Solving mass (m = M * MM * V)
      // Standard dummy molarity value if empty
      const M = parseFloat(state.molMass) || 0; // Using Mass field as Molarity input in this mode
      const m = M * mm * vol;
      return `${m.toFixed(3)} g`;
    } else if (state.molSolveFor === 'V') {
      // Solving Volume (V = m / (M * MM))
      const M = parseFloat(state.molVolume) || 0; // Using Volume field as Molarity input
      if (M <= 0 || mm <= 0) return 'Valores inválidos';
      const V = mass / (M * mm); // Volume in Liters
      return state.molVolumeUnit === 'mL'
        ? `${(V * 1000).toFixed(1)} mL`
        : `${V.toFixed(3)} L`;
    } else {
      // Solving MM (MM = m / (M * V))
      const M = parseFloat(state.molMolarMass) || 0; // Using MM field as Molarity input
      if (M <= 0 || vol <= 0) return 'Valores inválidos';
      const MM = mass / (M * vol);
      return `${MM.toFixed(2)} g/mol`;
    }
  };

  // Equilibrium Kc Calculations
  const calculateKc = () => {
    const a = parseFloat(state.eqKcCoeffs.a) || 1;
    const b = parseFloat(state.eqKcCoeffs.b) || 1;
    const c = parseFloat(state.eqKcCoeffs.c) || 1;
    const d = parseFloat(state.eqKcCoeffs.d) || 1;

    const concA = parseFloat(state.eqKcConcs.A) || 0;
    const concB = parseFloat(state.eqKcConcs.B) || 0;
    const concC = parseFloat(state.eqKcConcs.C) || 0;
    const concD = parseFloat(state.eqKcConcs.D) || 0;

    if (concA < 0 || concB < 0 || concC < 0 || concD < 0) return 'Negativos!';

    const num = Math.pow(concC, c) * Math.pow(concD, d);
    const den = Math.pow(concA, a) * Math.pow(concB, b);

    if (den === 0) return 'Divisão por zero';
    return num / den;
  };

  // Conductivity / Resistivity Calculations
  const calculateResistivityAndConductivity = () => {
    const R = parseFloat(state.condResistance) || 0;
    const L = parseFloat(state.condLength) || 0;

    let A = 0;
    if (state.condAreaMode === 'area') {
      const areaMm2 = parseFloat(state.condArea) || 0;
      A = areaMm2 * 1e-6; // mm2 to m2
    } else {
      const diaMm = parseFloat(state.condDiameter) || 0;
      const r = (diaMm * 1e-3) / 2; // radius in meters
      A = Math.PI * r * r;
    }

    if (L <= 0 || A <= 0) return { rho: 0, sigma: 0, error: 'Comprimento e Área devem ser maiores que zero.' };

    const preset = MATERIAL_PRESETS[state.condPreset];

    if (state.condPreset !== 'custom') {
      // Material preset is active. We calculate resistance, resistivity is fixed.
      const rhoVal = preset.rho;
      const calculatedR = rhoVal * (L / A);
      return {
        rho: rhoVal,
        sigma: preset.sigma,
        calculatedR: calculatedR,
      };
    } else {
      // Custom mode: calculate resistivity based on input resistance
      if (R <= 0) return { rho: 0, sigma: 0, error: 'A resistência deve ser maior que zero em modo personalizado.' };
      const rhoVal = R * (A / L);
      const sigmaVal = 1 / rhoVal;
      return {
        rho: rhoVal,
        sigma: sigmaVal,
      };
    }
  };

  const condResults = calculateResistivityAndConductivity();

  return (
    <div
      className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 relative group overflow-hidden"
      onContextMenu={(e) => onContextMenu(e, index)}
    >
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <span className="text-[10px] uppercase font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
          🧮 Calculadora
        </span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 pb-3 mb-4 gap-2">
        {(
          [
            { id: 'molarity', label: '⚗️ Molaridade' },
            { id: 'equilibrium', label: '⚖️ Equilíbrio Reação' },
            { id: 'conductivity', label: '⚡ Resistividade & Condutividade' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => updateState(() => ({ activeTab: tab.id }))}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
              state.activeTab === tab.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Contents */}

      {/* --- MOLARITY --- */}
      {state.activeTab === 'molarity' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3 bg-slate-50 p-3 rounded-xl">
            <span className="text-xs font-semibold text-slate-700">O que você deseja calcular?</span>
            <select
              value={state.molSolveFor}
              onChange={(e) => updateState(() => ({ molSolveFor: e.target.value as any }))}
              className="text-xs bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg font-medium outline-none focus:border-blue-400 cursor-pointer"
            >
              <option value="M">Molaridade (M, mol/L)</option>
              <option value="m">Massa do Soluto (m, g)</option>
              <option value="V">Volume da Solução (V)</option>
              <option value="MM">Massa Molar (MM, g/mol)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Input 1 */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                {state.molSolveFor === 'm' ? 'Molaridade Alvo (M, mol/L)' : 'Massa do Soluto (m, g)'}
              </label>
              <input
                type="number"
                step="any"
                value={state.molMass}
                onChange={(e) => updateState(() => ({ molMass: e.target.value }))}
                className="w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
              />
            </div>

            {/* Input 2 */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                {state.molSolveFor === 'MM' ? 'Molaridade Alvo (M, mol/L)' : 'Massa Molar (MM, g/mol)'}
              </label>
              <input
                type="number"
                step="any"
                value={state.molMolarMass}
                onChange={(e) => updateState(() => ({ molMolarMass: e.target.value }))}
                className="w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
              />
            </div>

            {/* Input 3 */}
            <div className="flex gap-1.5 items-end">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  {state.molSolveFor === 'V' ? 'Molaridade Alvo (M, mol/L)' : 'Volume da Solução'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={state.molVolume}
                  onChange={(e) => updateState(() => ({ molVolume: e.target.value }))}
                  className="w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
                />
              </div>
              <select
                value={state.molVolumeUnit}
                onChange={(e) => updateState(() => ({ molVolumeUnit: e.target.value as any }))}
                className="text-xs border border-slate-200 px-2 py-2 rounded-xl outline-none focus:border-blue-400 bg-white cursor-pointer self-end"
              >
                <option value="mL">mL</option>
                <option value="L">L</option>
              </select>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h4 className="text-xs font-bold text-blue-800">Resultado Calculado</h4>
              <p className="text-lg font-bold text-blue-900 mt-1">{calculateMolarity()}</p>
            </div>
            <div className="text-[10px] text-blue-700 font-mono space-y-0.5">
              <p className="font-bold">Fórmula básica:</p>
              <p>M = m / (MM * V)</p>
            </div>
          </div>
        </div>
      )}

      {/* --- EQUILIBRIUM / BALANCER --- */}
      {state.activeTab === 'equilibrium' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Equation Balancer Form */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 border-b border-slate-50 pb-1 flex items-center gap-1.5">
                <span>⚡</span> Balanceador de Reações Químicas
              </h4>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Reação não balanceada
                </label>
                <input
                  type="text"
                  value={state.eqEquationInput}
                  onChange={(e) => updateState(() => ({ eqEquationInput: e.target.value }))}
                  placeholder="ex: Fe + O2 -> Fe2O3"
                  className="w-full text-xs font-mono rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
                />
              </div>

              {balancerResult && (
                <div className="p-3 rounded-xl border text-xs">
                  {balancerResult.success ? (
                    <div className="space-y-2">
                      <p className="font-semibold text-emerald-700 flex items-center gap-1">
                        <span>✓</span> Equação Balanceada:
                      </p>
                      <div ref={balancedFormulaRef} className="py-2 px-1 bg-slate-50 rounded-lg overflow-x-auto" />
                    </div>
                  ) : (
                    <p className="text-red-500 font-medium">⚠️ {balancerResult.error}</p>
                  )}
                </div>
              )}
            </div>

            {/* Kc Constant Calculator */}
            <div className="space-y-3 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-4">
              <h4 className="text-xs font-bold text-slate-700 border-b border-slate-50 pb-1 flex items-center gap-1.5">
                <span>⚖️</span> Constante de Equilíbrio (Kc)
              </h4>
              <p className="text-[10px] text-slate-400">
                Fórmula: [C]ᶜ [D]ᵈ / [A]ª [B]ᵇ para a reação aA + bB ⇌ cC + dD
              </p>

              {/* Coefficients row */}
              <div className="grid grid-cols-4 gap-1.5">
                {['a', 'b', 'c', 'd'].map((coeff) => (
                  <div key={coeff}>
                    <label className="block text-[9px] font-bold text-slate-500 uppercase text-center mb-0.5">
                      Coeff {coeff}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={state.eqKcCoeffs[coeff as keyof typeof state.eqKcCoeffs]}
                      onChange={(e) =>
                        updateState((prev) => ({
                          eqKcCoeffs: { ...prev.eqKcCoeffs, [coeff]: e.target.value },
                        }))
                      }
                      className="w-full text-center text-xs rounded-lg border border-slate-200 px-1 py-1 outline-none focus:border-blue-400"
                    />
                  </div>
                ))}
              </div>

              {/* Concentrations row */}
              <div className="grid grid-cols-4 gap-1.5">
                {['A', 'B', 'C', 'D'].map((conc) => (
                  <div key={conc}>
                    <label className="block text-[9px] font-bold text-slate-500 uppercase text-center mb-0.5">
                      [{conc}] (eq)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={state.eqKcConcs[conc as keyof typeof state.eqKcConcs]}
                      onChange={(e) =>
                        updateState((prev) => ({
                          eqKcConcs: { ...prev.eqKcConcs, [conc]: e.target.value },
                        }))
                      }
                      className="w-full text-center text-xs rounded-lg border border-slate-200 px-1 py-1 outline-none focus:border-blue-400"
                    />
                  </div>
                ))}
              </div>

              <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 flex justify-between items-center">
                <span className="text-xs font-bold text-purple-800">Resultado Kc</span>
                <span className="text-sm font-bold text-purple-950">
                  {typeof calculateKc() === 'number'
                    ? (calculateKc() as number).toLocaleString('pt-BR', { maximumFractionDigits: 4 })
                    : calculateKc()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- RESISTIVITY & CONDUCTIVITY --- */}
      {state.activeTab === 'conductivity' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Inputs Column */}
            <div className="space-y-3">
              {/* Preset Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Material de Referência</label>
                <select
                  value={state.condPreset}
                  onChange={(e) => updateState(() => ({ condPreset: e.target.value }))}
                  className="w-full text-xs rounded-xl border border-slate-200 bg-white px-2.5 py-2 outline-none focus:border-blue-400 cursor-pointer"
                >
                  {Object.entries(MATERIAL_PRESETS).map(([key, item]) => (
                    <option key={key} value={key}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Resistance input (Custom only) */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  {state.condPreset === 'custom'
                    ? 'Resistência Elétrica (R, Ω)'
                    : 'Resistência Calculada (Resultado)'}
                </label>
                <input
                  type="number"
                  step="any"
                  disabled={state.condPreset !== 'custom'}
                  value={
                    state.condPreset !== 'custom'
                      ? (condResults.calculatedR || 0).toFixed(4)
                      : state.condResistance
                  }
                  onChange={(e) => updateState(() => ({ condResistance: e.target.value }))}
                  className={`w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400 ${
                    state.condPreset !== 'custom' ? 'bg-slate-50 text-slate-500 font-semibold' : ''
                  }`}
                />
              </div>

              {/* Wire Length */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Comprimento do Condutor (L, m)
                </label>
                <input
                  type="number"
                  step="any"
                  value={state.condLength}
                  onChange={(e) => updateState(() => ({ condLength: e.target.value }))}
                  className="w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
                />
              </div>

              {/* Area Input Mode Toggle & Field */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Seção Transversal</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => updateState(() => ({ condAreaMode: 'area' }))}
                      className={`text-[9px] px-1.5 py-0.5 rounded font-semibold ${
                        state.condAreaMode === 'area'
                          ? 'bg-slate-200 text-slate-800'
                          : 'text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      Área direta
                    </button>
                    <button
                      type="button"
                      onClick={() => updateState(() => ({ condAreaMode: 'diameter' }))}
                      className={`text-[9px] px-1.5 py-0.5 rounded font-semibold ${
                        state.condAreaMode === 'diameter'
                          ? 'bg-slate-200 text-slate-800'
                          : 'text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      Diâmetro
                    </button>
                  </div>
                </div>

                {state.condAreaMode === 'area' ? (
                  <div>
                    <input
                      type="number"
                      step="any"
                      value={state.condArea}
                      onChange={(e) => updateState(() => ({ condArea: e.target.value }))}
                      placeholder="Área em mm²"
                      className="w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
                    />
                    <p className="text-[9px] text-slate-400 mt-1">Valor inserido em mm²</p>
                  </div>
                ) : (
                  <div>
                    <input
                      type="number"
                      step="any"
                      value={state.condDiameter}
                      onChange={(e) => updateState(() => ({ condDiameter: e.target.value }))}
                      placeholder="Diâmetro em mm"
                      className="w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-blue-400"
                    />
                    <p className="text-[9px] text-slate-400 mt-1">
                      Calcula A = π × (d/2)² automaticamente.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Results Column */}
            <div className="flex flex-col justify-between space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <span>⚙️</span> Propriedades do Material
              </h4>

              {condResults.error ? (
                <div className="flex-1 flex items-center justify-center text-xs text-red-500 font-medium py-8">
                  ⚠️ {condResults.error}
                </div>
              ) : (
                <div className="flex-1 grid grid-cols-1 gap-3 py-2">
                  {/* Resistivity */}
                  <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">
                      Resistividade (ρ)
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 mt-1 font-mono">
                      {formatScientific(condResults.rho || 0)} Ω·m
                    </span>
                  </div>

                  {/* Conductivity */}
                  <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                    <span className="text-[9px] font-bold text-slate-400 uppercase font-mono">
                      Condutividade (σ)
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 mt-1 font-mono">
                      {formatScientific(condResults.sigma || 0)} S/m
                    </span>
                  </div>
                </div>
              )}

              <div className="text-[9px] text-slate-400 space-y-0.5 leading-relaxed font-mono">
                <p className="font-bold">Fórmulas Elétricas:</p>
                <p>ρ = R * A / L</p>
                <p>σ = 1 / ρ</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
