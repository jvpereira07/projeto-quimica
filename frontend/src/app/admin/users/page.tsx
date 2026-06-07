"use client";

import { useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Badge, Button, Card, CardBody, EmptyState, Field, Input, SectionTitle, SecondaryButton } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import type { AdminUserCreatePayload, AdminUserUpdatePayload, UserSummary, ExerciseItem, UserExerciseItem } from '@/lib/types';
import { PerformanceDashboard } from '@/components/PerformanceDashboard';

const emptyForm: AdminUserCreatePayload = {
  username: '',
  email: '',
  password: '',
  type: 'DEFAULT',
  active: true
};

export default function AdminUsersPage() {
  const { loading, isAdmin } = useRequireAuth();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState<AdminUserCreatePayload>(emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Performance Dashboard State
  const [performanceUser, setPerformanceUser] = useState<UserSummary | null>(null);
  const [performanceHistory, setPerformanceHistory] = useState<UserExerciseItem[]>([]);
  const [allExercises, setAllExercises] = useState<ExerciseItem[]>([]);
  const [loadingPerformance, setLoadingPerformance] = useState(false);
  const [performanceError, setPerformanceError] = useState('');

  const selectedUser = useMemo(() => users.find((user) => user.id === selectedId) ?? null, [users, selectedId]);

  const loadUsers = async () => {
    const data = await apiRequest<UserSummary[]>('/admin/users');
    setUsers(data);
  };

  useEffect(() => {
    if (!loading && isAdmin) {
      void loadUsers().catch((exception) => setError(exception instanceof Error ? exception.message : 'Falha ao carregar usuários'));
    }
  }, [loading, isAdmin]);

  useEffect(() => {
    if (selectedUser) {
      setForm({
        username: selectedUser.username,
        email: selectedUser.email,
        password: '',
        type: selectedUser.type,
        active: selectedUser.active
      });
    } else {
      setForm(emptyForm);
    }
  }, [selectedUser]);

  if (loading) {
    return <div className="py-16 text-center text-ink-500">Carregando...</div>;
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <Card><CardBody><p className="text-sm text-ink-600">Você não tem permissão para acessar esta página.</p></CardBody></Card>
      </AppShell>
    );
  }

  const clearForm = () => {
    setSelectedId('');
    setForm(emptyForm);
  };

  const submitCreate = async () => {
    await apiRequest<UserSummary>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(form)
    });
  };

  const submitUpdate = async () => {
    const payload: AdminUserUpdatePayload = {
      username: form.username,
      email: form.email,
      type: form.type,
      active: form.active
    };

    if (form.password.trim()) {
      payload.password = form.password;
    }

    await apiRequest<UserSummary>(`/admin/users/${selectedId}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSaving(true);

    try {
      if (selectedId) {
        await submitUpdate();
      } else {
        if (!form.password.trim()) {
          throw new Error('Senha é obrigatória para criar usuário');
        }
        await submitCreate();
      }

      await loadUsers();
      clearForm();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha ao salvar usuário');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id: string) => {
    setError('');
    try {
      await apiRequest<void>(`/admin/users/${id}`, { method: 'DELETE' });
      if (selectedId === id) {
        clearForm();
      }
      await loadUsers();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Falha ao desativar usuário');
    }
  };

  const handleEdit = (user: UserSummary) => {
    setSelectedId(user.id);
    setForm({
      username: user.username,
      email: user.email,
      password: '',
      type: user.type,
      active: user.active
    });
  };

  const handleViewPerformance = async (user: UserSummary) => {
    setPerformanceUser(user);
    setLoadingPerformance(true);
    setPerformanceError('');
    try {
      const [historyData, exercisesData] = await Promise.all([
        apiRequest<UserExerciseItem[]>(`/admin/users/${user.id}/exercises`),
        allExercises.length === 0 ? apiRequest<ExerciseItem[]>('/exercises') : Promise.resolve(allExercises)
      ]);
      setPerformanceHistory(historyData || []);
      if (allExercises.length === 0) {
        setAllExercises(exercisesData || []);
      }
    } catch (err) {
      setPerformanceError(err instanceof Error ? err.message : 'Erro ao carregar dados de desempenho');
    } finally {
      setLoadingPerformance(false);
    }
  };

  const closePerformanceModal = () => {
    setPerformanceUser(null);
    setPerformanceHistory([]);
    setPerformanceError('');
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionTitle title="Gestão de usuários" description="Área administrativa para criar, editar, listar e desativar usuários." />
              <Badge>ADMIN</Badge>
            </div>

            <form className="grid gap-4 lg:grid-cols-2" onSubmit={handleSubmit}>
              <Field label="Nome de usuário"><Input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></Field>
              <Field label="Email"><Input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
              <Field label={selectedId ? 'Nova senha (opcional)' : 'Senha'}><Input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={selectedId ? 'Deixe em branco para manter' : 'Senha inicial'} /></Field>
              <Field label="Tipo">
                <select className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-400 focus:ring-2 focus:ring-ink-200" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as AdminUserCreatePayload['type'] })}>
                  <option value="DEFAULT">Padrão</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </Field>
              <label className="flex items-center gap-2 text-sm text-ink-700 lg:col-span-2">
                <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
                Usuário ativo
              </label>
              <div className="flex flex-wrap gap-3 lg:col-span-2">
                <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : selectedId ? 'Atualizar usuário' : 'Criar usuário'}</Button>
                {selectedId ? <SecondaryButton type="button" onClick={clearForm}>Cancelar edição</SecondaryButton> : null}
              </div>
            </form>
          </CardBody>
        </Card>

        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <Card>
          <CardBody>
            <SectionTitle title="Usuários cadastrados" description="Clique em editar para carregar os dados no formulário." />
            <div className="mt-4 space-y-3">
              {users.length ? users.map((user) => (
                <div key={user.id} className="rounded-2xl border border-ink-200 bg-ink-50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink-900">{user.username}</p>
                      <p className="text-sm text-ink-600">{user.email}</p>
                      <p className="mt-1 text-xs text-ink-500">{user.id}</p>
                    </div>
                    <Badge>{user.type}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-600">
                    <span>Status: {user.active ? 'ativo' : 'inativo'}</span>
                    <SecondaryButton type="button" onClick={() => handleEdit(user)}>Editar</SecondaryButton>
                    <SecondaryButton type="button" onClick={() => void handleViewPerformance(user)}>Ver Desempenho</SecondaryButton>
                    <SecondaryButton type="button" onClick={() => void handleDeactivate(user.id)} disabled={!user.active}>Desativar</SecondaryButton>
                  </div>
                </div>
              )) : <EmptyState title="Nenhum usuário encontrado" />}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Performance Dashboard Modal */}
      {performanceUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block mb-0.5">Métricas de Aluno</span>
                <h2 className="text-xl font-bold text-ink-900">Desempenho de {performanceUser.username}</h2>
              </div>
              <button 
                onClick={closePerformanceModal}
                className="rounded-full p-2 text-ink-400 hover:bg-slate-100 hover:text-ink-700 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto flex-1">
              {loadingPerformance ? (
                <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
                  <div className="w-8 h-8 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm font-semibold">Carregando histórico do aluno...</span>
                </div>
              ) : performanceError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
                  <p className="font-semibold">Erro ao carregar dados:</p>
                  <p>{performanceError}</p>
                </div>
              ) : (
                <PerformanceDashboard history={performanceHistory} exercises={allExercises} />
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <SecondaryButton onClick={closePerformanceModal}>Fechar</SecondaryButton>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
