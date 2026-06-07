'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import type { ExerciseItem, UserExerciseItem } from '@/lib/types';
import { Card, CardBody, Badge } from './ui';

interface PerformanceDashboardProps {
  history: UserExerciseItem[];
  exercises: ExerciseItem[];
}

interface MetaItem {
  id: string;
  name: string;
}

export function PerformanceDashboard({ history, exercises }: PerformanceDashboardProps) {
  const [subjects, setSubjects] = useState<MetaItem[]>([]);
  const [competences, setCompetences] = useState<MetaItem[]>([]);
  const [disciplines, setDisciplines] = useState<MetaItem[]>([]);
  const [topics, setTopics] = useState<MetaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        setLoading(true);
        const [subjectsData, competencesData, disciplinesData, topicsData] = await Promise.all([
          apiRequest<MetaItem[]>('/subjects'),
          apiRequest<MetaItem[]>('/competences'),
          apiRequest<MetaItem[]>('/disciplines'),
          apiRequest<MetaItem[]>('/topics'),
        ]);
        setSubjects(subjectsData || []);
        setCompetences(competencesData || []);
        setDisciplines(disciplinesData || []);
        setTopics(topicsData || []);
      } catch (e) {
        console.error('Erro ao buscar metadados de desempenho', e);
      } finally {
        setLoading(false);
      }
    };
    void fetchMeta();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold">Calculando métricas de desempenho...</span>
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="text-center py-12 px-4 border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
        <span className="text-3xl">🎯</span>
        <h3 className="text-sm font-bold text-slate-800 mt-3">Nenhum dado de desempenho</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          Responda a exercícios para ver estatísticas sobre sua taxa de acertos, pontos fortes e áreas de melhoria.
        </p>
      </div>
    );
  }

  // 1. Overall Metrics
  const totalAttempts = history.length;
  const correctAttempts = history.filter((x) => x.isCorrect).length;
  const overallAccuracy = Math.round((correctAttempts / totalAttempts) * 100);

  // 2. Difficulty Breakdown
  const diffStats = {
    EASY: { total: 0, correct: 0 },
    MEDIUM: { total: 0, correct: 0 },
    HARD: { total: 0, correct: 0 },
  };

  // 3. Category Groupings (Competences, Subjects, Topics, Disciplines)
  const competenceMap: Record<string, { total: number; correct: number }> = {};
  const subjectMap: Record<string, { total: number; correct: number }> = {};
  const disciplineMap: Record<string, { total: number; correct: number }> = {};
  const topicMap: Record<string, { total: number; correct: number }> = {};

  history.forEach((attempt) => {
    const ex = exercises.find((item) => item.id === attempt.exerciseId);
    if (!ex) return;

    // Difficulty
    const diff = (ex.difficult || 'EASY').toUpperCase() as 'EASY' | 'MEDIUM' | 'HARD';
    if (diffStats[diff]) {
      diffStats[diff].total++;
      if (attempt.isCorrect) diffStats[diff].correct++;
    }

    // Competence
    if (ex.competenceId) {
      if (!competenceMap[ex.competenceId]) competenceMap[ex.competenceId] = { total: 0, correct: 0 };
      competenceMap[ex.competenceId].total++;
      if (attempt.isCorrect) competenceMap[ex.competenceId].correct++;
    }

    // Subject
    if (ex.subjectId) {
      if (!subjectMap[ex.subjectId]) subjectMap[ex.subjectId] = { total: 0, correct: 0 };
      subjectMap[ex.subjectId].total++;
      if (attempt.isCorrect) subjectMap[ex.subjectId].correct++;
    }

    // Discipline
    if (ex.disciplineId) {
      if (!disciplineMap[ex.disciplineId]) disciplineMap[ex.disciplineId] = { total: 0, correct: 0 };
      disciplineMap[ex.disciplineId].total++;
      if (attempt.isCorrect) disciplineMap[ex.disciplineId].correct++;
    }

    // Topic
    if (ex.topicId) {
      if (!topicMap[ex.topicId]) topicMap[ex.topicId] = { total: 0, correct: 0 };
      topicMap[ex.topicId].total++;
      if (attempt.isCorrect) topicMap[ex.topicId].correct++;
    }
  });

  const getAccuracyRate = (correct: number, total: number) => {
    return total > 0 ? Math.round((correct / total) * 100) : 0;
  };

  // Convert Groupings to sorted list
  const getGroupList = (
    map: Record<string, { total: number; correct: number }>,
    metaList: MetaItem[],
    categoryLabel: string
  ) => {
    return Object.keys(map).map((id) => {
      const name = metaList.find((x) => x.id === id)?.name || `ID: ${id.slice(0, 8)}`;
      const { total, correct } = map[id];
      const errors = total - correct;
      return {
        id,
        name,
        category: categoryLabel,
        total,
        correct,
        errors,
        accuracy: getAccuracyRate(correct, total),
      };
    });
  };

  const allCategoryStats = [
    ...getGroupList(competenceMap, competences, 'Competência'),
    ...getGroupList(subjectMap, subjects, 'Assunto'),
    ...getGroupList(disciplineMap, disciplines, 'Disciplina'),
    ...getGroupList(topicMap, topics, 'Tópico'),
  ];

  // Strengths: accuracy >= 70% (min 1 attempt)
  const strengths = allCategoryStats
    .filter((x) => x.accuracy >= 70)
    .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total)
    .slice(0, 4);

  // Weaknesses: accuracy < 50% (min 1 attempt)
  const weaknesses = allCategoryStats
    .filter((x) => x.accuracy < 50)
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total)
    .slice(0, 4);

  // Error lists sorted descending by absolute error count
  const errorsBySubject = allCategoryStats
    .filter((x) => x.category === 'Assunto' && x.errors > 0)
    .sort((a, b) => b.errors - a.errors || b.total - a.total);

  const errorsByCompetence = allCategoryStats
    .filter((x) => x.category === 'Competência' && x.errors > 0)
    .sort((a, b) => b.errors - a.errors || b.total - a.total);

  const errorsByTopic = allCategoryStats
    .filter((x) => x.category === 'Tópico' && x.errors > 0)
    .sort((a, b) => b.errors - a.errors || b.total - a.total);

  return (
    <div className="space-y-6">
      {/* Top Section: Overall Accuracy + Difficulty */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr,2fr] gap-6">
        {/* Overall Score Circle */}
        <Card className="flex flex-col items-center justify-center p-6 bg-white border border-ink-100">
          <CardBody className="flex flex-col items-center p-0">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-400 mb-4">Aproveitamento Geral</h4>
            
            {/* Visual Ring */}
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#f1f5f9"
                  strokeWidth="3.5"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#18181b"
                  strokeWidth="3.5"
                  fill="transparent"
                  strokeDasharray="264"
                  strokeDashoffset={264 - (264 * overallAccuracy) / 100}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-extrabold text-ink-900">{overallAccuracy}%</span>
                <span className="text-[9px] text-ink-400 font-bold uppercase mt-0.5">Acertos</span>
              </div>
            </div>

            <div className="mt-4 flex gap-3 text-xs text-ink-500 font-medium">
              <span>{correctAttempts} corretas</span>
              <span className="text-ink-200">•</span>
              <span>{totalAttempts - correctAttempts} incorretas</span>
            </div>
          </CardBody>
        </Card>

        {/* Difficulty Breakdown */}
        <Card className="border border-ink-100 bg-white">
          <CardBody className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-400">Estatísticas por Dificuldade</h4>
            
            <div className="space-y-4 pt-1">
              {/* Easy */}
              <div>
                <div className="flex justify-between items-center text-xs font-semibold text-ink-700 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span>Fácil</span>
                    <span className="text-[10px] text-ink-400 font-mono">({diffStats.EASY.correct}/{diffStats.EASY.total})</span>
                  </div>
                  <span className="font-bold">{getAccuracyRate(diffStats.EASY.correct, diffStats.EASY.total)}%</span>
                </div>
                <div className="w-full h-1 rounded-full bg-ink-50 overflow-hidden">
                  <div
                    className="h-full bg-ink-700 rounded-full transition-all duration-1000"
                    style={{ width: `${getAccuracyRate(diffStats.EASY.correct, diffStats.EASY.total)}%` }}
                  />
                </div>
              </div>

              {/* Medium */}
              <div>
                <div className="flex justify-between items-center text-xs font-semibold text-ink-700 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span>Médio</span>
                    <span className="text-[10px] text-ink-400 font-mono">({diffStats.MEDIUM.correct}/{diffStats.MEDIUM.total})</span>
                  </div>
                  <span className="font-bold">{getAccuracyRate(diffStats.MEDIUM.correct, diffStats.MEDIUM.total)}%</span>
                </div>
                <div className="w-full h-1 rounded-full bg-ink-50 overflow-hidden">
                  <div
                    className="h-full bg-ink-700 rounded-full transition-all duration-1000"
                    style={{ width: `${getAccuracyRate(diffStats.MEDIUM.correct, diffStats.MEDIUM.total)}%` }}
                  />
                </div>
              </div>

              {/* Hard */}
              <div>
                <div className="flex justify-between items-center text-xs font-semibold text-ink-700 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span>Difícil</span>
                    <span className="text-[10px] text-ink-400 font-mono">({diffStats.HARD.correct}/{diffStats.HARD.total})</span>
                  </div>
                  <span className="font-bold">{getAccuracyRate(diffStats.HARD.correct, diffStats.HARD.total)}%</span>
                </div>
                <div className="w-full h-1 rounded-full bg-ink-50 overflow-hidden">
                  <div
                    className="h-full bg-ink-700 rounded-full transition-all duration-1000"
                    style={{ width: `${getAccuracyRate(diffStats.HARD.correct, diffStats.HARD.total)}%` }}
                  />
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        <Card className="border border-ink-100 bg-white">
          <CardBody className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-400">Pontos Fortes</h4>
            
            <div className="space-y-4 pt-1">
              {strengths.length > 0 ? (
                strengths.map((item) => (
                  <div key={item.id} className="border-b border-ink-50 pb-3 last:border-b-0 last:pb-0 space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <span className="text-[9px] font-extrabold text-ink-400 uppercase tracking-widest block">
                          {item.category}
                        </span>
                        <h5 className="text-xs font-bold text-ink-800 truncate" title={item.name}>{item.name}</h5>
                      </div>
                      <span className="text-xs font-bold text-ink-800 font-mono">{item.accuracy}%</span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-ink-50 overflow-hidden">
                      <div
                        className="h-full bg-ink-700 rounded-full"
                        style={{ width: `${item.accuracy}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-ink-400 block font-medium">
                      {item.correct} de {item.total} acertos
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-ink-400 italic py-4">Ainda sem dados suficientes de pontos fortes (mínimo de 70% de acerto).</p>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Weaknesses */}
        <Card className="border border-ink-100 bg-white">
          <CardBody className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-400">Pontos Fracos</h4>

            <div className="space-y-4 pt-1">
              {weaknesses.length > 0 ? (
                weaknesses.map((item) => (
                  <div key={item.id} className="border-b border-ink-50 pb-3 last:border-b-0 last:pb-0 space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <span className="text-[9px] font-extrabold text-ink-400 uppercase tracking-widest block">
                          {item.category}
                        </span>
                        <h5 className="text-xs font-bold text-ink-800 truncate" title={item.name}>{item.name}</h5>
                      </div>
                      <span className="text-xs font-bold text-ink-800 font-mono">{item.accuracy}%</span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-ink-50 overflow-hidden">
                      <div
                        className="h-full bg-ink-700 rounded-full"
                        style={{ width: `${item.accuracy}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-ink-400 block font-medium">
                      {item.correct} de {item.total} acertos
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-ink-400 italic py-4">Ainda sem dados suficientes de pontos fracos (abaixo de 50% de acerto).</p>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Detailed Error Distribution Section */}
      <Card className="border border-ink-100 bg-white">
        <CardBody className="space-y-4">
          <div className="border-b border-ink-50 pb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-400">Análise de Erros por Metadados</h4>
            <p className="text-[10px] text-ink-400 mt-0.5">Distribuição absoluta de erros e taxa de erro acumulada nos assuntos, competências e tópicos.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
            {/* Errors by Subject */}
            <div className="space-y-4">
              <h5 className="text-[10px] font-extrabold text-ink-400 uppercase tracking-widest border-b border-ink-50 pb-2">
                Erros por Assunto ({errorsBySubject.length})
              </h5>
              <div className="space-y-4">
                {errorsBySubject.length > 0 ? (
                  errorsBySubject.slice(0, 4).map((item) => {
                    const errorRate = Math.round((item.errors / item.total) * 100);
                    return (
                      <div key={item.id} className="space-y-1.5">
                        <div className="flex justify-between items-start gap-2">
                          <h6 className="text-xs font-bold text-ink-800 truncate max-w-[170px]" title={item.name}>{item.name}</h6>
                          <span className="text-xs font-bold text-ink-700 font-mono">
                            {item.errors} {item.errors === 1 ? 'erro' : 'erros'}
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-ink-50 overflow-hidden">
                          <div
                            className="h-full bg-ink-700 rounded-full"
                            style={{ width: `${errorRate}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] text-ink-400 font-medium">
                          <span>Taxa de erro: {errorRate}%</span>
                          <span>Tentativas: {item.total}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-ink-400 italic py-4 text-center">Nenhum erro registrado</p>
                )}
              </div>
            </div>

            {/* Errors by Competence */}
            <div className="space-y-4">
              <h5 className="text-[10px] font-extrabold text-ink-400 uppercase tracking-widest border-b border-ink-50 pb-2">
                Erros por Competência ({errorsByCompetence.length})
              </h5>
              <div className="space-y-4">
                {errorsByCompetence.length > 0 ? (
                  errorsByCompetence.slice(0, 4).map((item) => {
                    const errorRate = Math.round((item.errors / item.total) * 100);
                    return (
                      <div key={item.id} className="space-y-1.5">
                        <div className="flex justify-between items-start gap-2">
                          <h6 className="text-xs font-bold text-ink-800 truncate max-w-[170px]" title={item.name}>{item.name}</h6>
                          <span className="text-xs font-bold text-ink-700 font-mono">
                            {item.errors} {item.errors === 1 ? 'erro' : 'erros'}
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-ink-50 overflow-hidden">
                          <div
                            className="h-full bg-ink-700 rounded-full"
                            style={{ width: `${errorRate}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] text-ink-400 font-medium">
                          <span>Taxa de erro: {errorRate}%</span>
                          <span>Tentativas: {item.total}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-ink-400 italic py-4 text-center">Nenhum erro registrado</p>
                )}
              </div>
            </div>

            {/* Errors by Topic */}
            <div className="space-y-4">
              <h5 className="text-[10px] font-extrabold text-ink-400 uppercase tracking-widest border-b border-ink-50 pb-2">
                Erros por Tópico ({errorsByTopic.length})
              </h5>
              <div className="space-y-4">
                {errorsByTopic.length > 0 ? (
                  errorsByTopic.slice(0, 4).map((item) => {
                    const errorRate = Math.round((item.errors / item.total) * 100);
                    return (
                      <div key={item.id} className="space-y-1.5">
                        <div className="flex justify-between items-start gap-2">
                          <h6 className="text-xs font-bold text-ink-800 truncate max-w-[170px]" title={item.name}>{item.name}</h6>
                          <span className="text-xs font-bold text-ink-700 font-mono">
                            {item.errors} {item.errors === 1 ? 'erro' : 'erros'}
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-ink-50 overflow-hidden">
                          <div
                            className="h-full bg-ink-700 rounded-full"
                            style={{ width: `${errorRate}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] text-ink-400 font-medium">
                          <span>Taxa de erro: {errorRate}%</span>
                          <span>Tentativas: {item.total}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-ink-400 italic py-4 text-center">Nenhum erro registrado</p>
                )}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );

}
