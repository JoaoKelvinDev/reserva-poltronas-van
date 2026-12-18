/**
 * AdminDashboard - Lista de viagens para a atendente
 * Mobile-first: touch targets 48px, safe areas, organized cards, stats summary
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminListarViagens, adminGerarViagens, adminLogout } from '../../lib/api';
import { Viagem, DIAS_SEMANA_LABELS } from '@reserva-poltronas/shared';
import { useToast } from '../../components/Toast';

function getDiaSemanaLabel(dataISO: string): string {
  const data = new Date(dataISO + 'T00:00:00');
  return DIAS_SEMANA_LABELS[data.getDay() as keyof typeof DIAS_SEMANA_LABELS];
}

function formatHorario(horario: string): string {
  return horario.slice(0, 5);
}

function formatDataBR(dataISO: string): string {
  return dataISO.split('-').reverse().join('/');
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case 'aberta': return 'badge badge-livre';
    case 'fechada': return 'badge badge-bloqueada';
    case 'cancelada': return 'badge badge-error';
    default: return 'badge';
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'aberta':
      return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>;
    case 'fechada':
      return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /><line x1="19.07" y1="4.93" x2="4.93" y2="19.07" /></svg>;
    case 'cancelada':
      return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>;
    default:
      return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>;
  }
}

function getStatusText(status: string) {
  switch (status) {
    case 'aberta': return 'Aberta';
    case 'fechada': return 'Fechada';
    case 'cancelada': return 'Cancelada';
    default: return status;
  }
}

export function AdminDashboard() {
  const navigate = useNavigate();
  const { success: showSuccess, error: showError } = useToast();
  const [viagens, setViagens] = useState<Viagem[]>([]);
  const [loading, setLoading] = useState(true);
  const [gerando, setGerando] = useState(false);

  useEffect(() => {
    carregarViagens();
  }, []);

  async function carregarViagens() {
    try {
      setLoading(true);
      const data = await adminListarViagens();
      setViagens(data);
    } catch (err: any) {
      showError(err.message || 'Erro ao carregar viagens');
    } finally {
      setLoading(false);
    }
  }

  async function handleGerarViagens() {
    setGerando(true);
    try {
      const result = await adminGerarViagens(4);
      showSuccess(`${result.criadas} viagens geradas para as próximas 4 semanas`);
      await carregarViagens();
    } catch (err: any) {
      showError(err.message || 'Erro ao gerar viagens');
    } finally {
      setGerando(false);
    }
  }

  async function handleLogout() {
    adminLogout();
    navigate('/admin/login');
  }

  // Stats
  const stats = {
    total: viagens.length,
    abertas: viagens.filter(v => v.status === 'aberta').length,
    fechadas: viagens.filter(v => v.status === 'fechada').length,
    canceladas: viagens.filter(v => v.status === 'cancelada').length,
  };

  if (loading) {
    return (
      <div className="container py-6 flex-1 flex items-center justify-center safe-top">
        <div className="spinner" aria-label="Carregando" />
      </div>
    );
  }

  return (
    <div className="container py-4 flex-1 safe-top safe-bottom">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 sticky top-0 z-[var(--z-sticky)] bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/80 px-4 py-3 safe-top" style={{ marginLeft: 'calc(-1 * var(--space-4))', marginRight: 'calc(-1 * var(--space-4))', paddingLeft: 'calc(var(--space-4) + var(--safe-left))', paddingRight: 'calc(var(--space-4) + var(--safe-right))' }}>
        <div className="min-w-0">
          <h1 className="text-xl font-bold truncate">Painel da Atendente</h1>
          <p className="text-secondary text-sm">A.M. Marcos Frete e Turismo</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleGerarViagens}
            className="btn btn-primary btn-sm touch-target-comfortable"
            disabled={gerando}
          >
            {gerando ? (
              <>
                <div className="spinner" style={{width:16, height:16}} />
                Gerando...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                Gerar 4 semanas
              </>
            )}
          </button>
          <button onClick={handleLogout} className="btn btn-ghost btn-sm touch-target-comfortable">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sair
          </button>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4" role="region" aria-label="Resumo das viagens">
        <StatCard
          label="Total"
          value={stats.total}
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>}
          color="var(--color-primary)"
        />
        <StatCard
          label="Abertas"
          value={stats.abertas}
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>}
          color="var(--color-success)"
        />
        <StatCard
          label="Fechadas"
          value={stats.fechadas}
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg>}
          color="var(--color-blocked)"
        />
        <StatCard
          label="Canceladas"
          value={stats.canceladas}
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /></svg>}
          color="var(--color-destructive)"
        />
      </div>

      {/* Lista de viagens */}
      {viagens.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="text-4xl mb-3">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="mx-auto text-muted">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-2">Nenhuma viagem cadastrada</h2>
          <p className="text-secondary mb-4">
            Toque em "Gerar próximas 4 semanas" para criar as viagens a partir dos modelos.
          </p>
          <button onClick={handleGerarViagens} className="btn btn-primary touch-target-comfortable" disabled={gerando}>
            {gerando ? 'Gerando...' : 'Gerar viagens'}
          </button>
        </div>
      ) : (
        <div className="space-y-2" role="list" aria-label="Viagens">
          {viagens.map((viagem) => (
            <Link
              key={viagem.id}
              to={`/admin/viagem/${viagem.id}`}
              className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 touch-target-comfortable group"
              style={{ minHeight: '88px' }}
            >
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className={getStatusBadgeClass(viagem.status)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    {getStatusIcon(viagem.status)}
                    <span className="hidden sm:inline">{getStatusText(viagem.status)}</span>
                  </span>
                  <span className="badge badge-confirmada">{getDiaSemanaLabel(viagem.data)}</span>
                  <span className="text-xl font-semibold" style={{ color: 'var(--color-primary)' }}>{formatHorario(viagem.horario)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-secondary">
                  <span className="flex items-center gap-1 truncate" style={{ maxWidth: '160px' }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    {viagem.modelo?.origem}
                  </span>
                  <span aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </span>
                  <span className="truncate" style={{ maxWidth: '160px' }}>{viagem.modelo?.destino}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    {formatDataBR(viagem.data)}
                  </span>
                  <span className="flex items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    15 poltronas
                  </span>
                  {viagem.status === 'aberta' && (
                    <span className="badge badge-livre" style={{ fontSize: '10px', padding: '2px 6px' }}>
                      Aceitando reservas
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 sm:ml-4">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-muted group-hover:text-foreground transition-colors"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Rodapé */}
      <footer className="mt-8 pt-4 border-t text-center text-xs text-muted safe-bottom">
        <p>A.M. Marcos Frete e Turismo</p>
        <p className="mt-1">Teresina ↔ Paes Landim</p>
      </footer>
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className="card p-4 text-center" style={{ minHeight: '96px' }}>
      <div className="flex items-center justify-center mb-2" style={{ color }}>
        {icon}
      </div>
      <div className="text-3xl font-bold" style={{ color }}>{value}</div>
      <div className="text-xs text-muted mt-1">{label}</div>
    </div>
  );
}

export default AdminDashboard;