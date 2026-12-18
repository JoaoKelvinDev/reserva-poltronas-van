/**
 * ViagemList - Página de escolha da viagem (dia/horário)
 * Mobile-first: touch targets 48px, safe areas, CSS variables, better visual hierarchy
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarViagens } from '../lib/api';
import { Viagem, DIAS_SEMANA_LABELS } from '@reserva-poltronas/shared';
import { useToast } from '../components/Toast';

function formatDataBR(dataISO: string): string {
  return dataISO.split('-').reverse().join('/');
}

function getDiaSemanaLabel(dataISO: string): string {
  const data = new Date(dataISO + 'T00:00:00');
  return DIAS_SEMANA_LABELS[data.getDay() as keyof typeof DIAS_SEMANA_LABELS];
}

function formatHorario(horario: string): string {
  return horario.slice(0, 5);
}

function hojeLocalISO(): string {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function ViagemList() {
  const { error: showError } = useToast();
  const [viagens, setViagens] = useState<Viagem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoje, setHoje] = useState(hojeLocalISO);

  useEffect(() => {
    carregarViagens(hoje);
  }, []);

  async function carregarViagens(dataViagem: string) {
    try {
      setLoading(true);
      const data = await listarViagens({ data: dataViagem, status: 'aberta' });
      setViagens(data);
    } catch (err) {
      showError('Erro ao carregar viagens. Tente novamente.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="container py-6 flex-1 flex items-center justify-center safe-top">
        <div className="spinner" aria-label="Carregando viagens" />
      </div>
    );
  }

  return (
    <div className="container py-4 flex-1 safe-top safe-bottom">
      {/* Header */}
      <header className="mb-4 sticky top-0 z-[var(--z-sticky)] bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/80 px-4 py-3 safe-top" style={{ marginLeft: 'calc(-1 * var(--space-4))', marginRight: 'calc(-1 * var(--space-4))', paddingLeft: 'calc(var(--space-4) + var(--safe-left))', paddingRight: 'calc(var(--space-4) + var(--safe-right))' }}>
        <div className="flex-1">
          <h1 className="text-xl font-bold">Escolha sua viagem</h1>
          <p className="text-secondary text-sm">Teresina ↔ Paes Landim • A.M. Marcos Frete e Turismo</p>
        </div>
      </header>

      {/* Seletor de data */}
      <div className="card p-4 mb-4">
        <label htmlFor="data-viagem" className="label">Data da viagem</label>
        <input
          id="data-viagem"
          type="date"
          value={hoje}
          onChange={(e) => {
            const novaData = e.target.value;
            setHoje(novaData);
            carregarViagens(novaData);
          }}
          className="input touch-target-comfortable mt-2"
          min={hojeLocalISO()}
          inputMode="none"
        />
        <p className="text-xs text-muted mt-1">
          Hoje é {getDiaSemanaLabel(hojeLocalISO())}, {formatDataBR(hojeLocalISO())}
        </p>
      </div>

      {/* Lista de viagens */}
      {viagens.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="text-4xl mb-3">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="mx-auto text-muted">
              <path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v5M3 12l8 8 8-8" />
              <path d="M6 12a6 6 0 0 1 12 0" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-2">Nenhuma viagem disponível</h2>
          <p className="text-secondary mb-4">
            Não há viagens abertas para {formatDataBR(hoje)} ({getDiaSemanaLabel(hoje)}).
          </p>
          <p className="text-sm text-muted">
            Viagens recorrentes: Segunda e Quinta 05:00 (Paes Landim → Teresina) •
            Quarta e Sexta 13:00 (Teresina → Paes Landim)
          </p>
        </div>
      ) : (
        <ul className="space-y-2" role="list" aria-label="Viagens disponíveis">
          {viagens.map((viagem) => (
            <li key={viagem.id}>
              <Link
                to={`/viagem/${viagem.id}`}
                className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 touch-target-comfortable group"
                style={{ minHeight: '80px' }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="badge badge-confirmada" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <span className="hidden sm:inline">{getDiaSemanaLabel(viagem.data)}</span>
                    </span>
                    <span className="text-xl font-bold" style={{ color: 'var(--color-primary)' }}>
                      {formatHorario(viagem.horario)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-secondary">
                    <span className="flex items-center gap-1 truncate" style={{ maxWidth: '140px' }}>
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
                    <span className="truncate" style={{ maxWidth: '140px' }}>{viagem.modelo?.destino}</span>
                  </div>
                  {viagem.modelo?.paradas && viagem.modelo.paradas.length > 0 && (
                    <div className="mt-1 text-xs text-muted flex flex-wrap gap-1">
                      <span>Paradas:</span>
                      {viagem.modelo.paradas
                        .filter((p) => p !== viagem.modelo?.origem && p !== viagem.modelo?.destino)
                        .map((p, i) => (
                          <span key={p} className="flex items-center gap-1">
                            {i > 0 && <span aria-hidden="true">,</span>}
                            {p}
                          </span>
                        ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 sm:ml-4">
                  <span className="text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>
                    15 poltronas
                  </span>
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
            </li>
          ))}
        </ul>
      )}

      {/* Info rodapé */}
      <footer className="mt-6 pt-4 border-t text-center text-xs text-muted safe-bottom">
        <p>Dúvidas? Fale com a atendente pelo WhatsApp.</p>
        <p className="mt-1">A.M. Marcos Frete e Turismo</p>
      </footer>
    </div>
  );
}

export default ViagemList;