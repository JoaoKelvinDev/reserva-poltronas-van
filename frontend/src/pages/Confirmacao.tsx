/**
 * Confirmacao - Página de confirmação da reserva com resumo e instruções
 * Mobile-first: touch targets 48px, safe areas, better spacing, CSS variables
 */

import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useToast } from '../components/Toast';

interface ReservaConfirmada {
  id: number;
  viagemId: number;
  poltrona: number;
  nome: string;
  telefone: string;
  embarque: string;
  desembarque: string | null;
  status: string;
  pagamentoForma: string;
  pagamentoStatus: string;
  expiraEm: string;
  whatsappUrl: string;
  codigoReserva: string;
}

function formatDataHora(expiraEm: string): string {
  const data = new Date(expiraEm);
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getPagamentoLabel(forma: string): string {
  return forma === 'pix_antecipado' ? 'Pix antecipado' : 'No embarque';
}

function formatTelefone(tel: string): string {
  return tel.replace(/(\d{2})(\d{1})(\d{4})(\d{4})/, '($1) $2 $3-$4');
}

export function Confirmacao() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { error: showError, info: showInfo } = useToast();

  const [reserva, setReserva] = useState<ReservaConfirmada | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiado, setCopiado] = useState(false);

  const reservaId = Number(id);

  useEffect(() => {
    // Tentar buscar da sessionStorage (dados passados na criação)
    const stored = sessionStorage.getItem(`reserva_${reservaId}`);
    if (stored) {
      try {
        setReserva(JSON.parse(stored));
      } catch {
        setLoading(false);
      }
    } else {
      // Se não tem dados, redirecionar para home
      navigate('/');
    }
    setLoading(false);
  }, [reservaId, navigate]);

  async function copiarCodigo() {
    if (!reserva) return;
    try {
      await navigator.clipboard.writeText(reserva.codigoReserva);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
      showInfo('Código copiado!');
    } catch {
      showError('Erro ao copiar');
    }
  }

  async function abrirWhatsApp() {
    if (!reserva) return;
    window.open(reserva.whatsappUrl, '_blank');
  }

  if (loading) {
    return (
      <div className="container py-6 flex-1 flex items-center justify-center safe-top">
        <div className="spinner" aria-label="Carregando confirmação" />
      </div>
    );
  }

  if (!reserva) {
    return (
      <div className="container py-6 flex-1 flex flex-col items-center justify-center text-center safe-top safe-bottom">
        <div className="text-4xl mb-3">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="mx-auto text-muted">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold mb-2">Reserva não encontrada</h2>
        <p className="text-secondary mb-4">Os dados da reserva não estão disponíveis.</p>
        <Link to="/" className="btn btn-primary touch-target-comfortable">Voltar ao início</Link>
      </div>
    );
  }

  const expiracao = new Date(reserva.expiraEm);
  const agora = new Date();
  const expirando = expiracao < agora;

  return (
    <div className="container py-4 flex-1 safe-top safe-bottom">
      {/* Header */}
      <header className="mb-6 sticky top-0 z-[var(--z-sticky)] bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/80 px-4 py-3 safe-top" style={{ marginLeft: 'calc(-1 * var(--space-4))', marginRight: 'calc(-1 * var(--space-4))', paddingLeft: 'calc(var(--space-4) + var(--safe-left))', paddingRight: 'calc(var(--space-4) + var(--safe-right))' }}>
        <div className="card p-4 text-center">
          <div className="text-4xl mb-3">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mx-auto" style={{ color: 'var(--color-success)' }}>
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h1 className="text-xl font-bold mb-1">Reserva registrada!</h1>
          <p className="text-secondary">
            Código: <strong className="text-primary">{reserva.codigoReserva}</strong>
          </p>
        </div>
      </header>

      {/* Detalhes da reserva */}
      <section className="card p-4 mb-4" aria-labelledby="detalhes-title">
        <h2 id="detalhes-title" className="text-lg font-semibold mb-4 flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ color: 'var(--color-primary)' }}>
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          Detalhes da reserva
        </h2>

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between items-center">
            <dt className="text-secondary">Poltrona</dt>
            <dd className="font-bold text-2xl" style={{ color: 'var(--color-primary)' }}>{reserva.poltrona}</dd>
          </div>
          <div className="flex justify-between border-b border-border py-2">
            <dt className="text-secondary">Nome</dt>
            <dd className="font-medium">{reserva.nome}</dd>
          </div>
          <div className="flex justify-between border-b border-border py-2">
            <dt className="text-secondary">WhatsApp</dt>
            <dd className="font-medium font-mono text-sm">{formatTelefone(reserva.telefone)}</dd>
          </div>
          <div className="flex justify-between border-b border-border py-2">
            <dt className="text-secondary">Embarque</dt>
            <dd className="font-medium truncate" style={{ maxWidth: '60%' }}>{reserva.embarque}</dd>
          </div>
          {reserva.desembarque && (
            <div className="flex justify-between border-b border-border py-2">
              <dt className="text-secondary">Desembarque</dt>
              <dd className="font-medium truncate" style={{ maxWidth: '60%' }}>{reserva.desembarque}</dd>
            </div>
          )}
          <div className="flex justify-between border-b border-border py-2">
            <dt className="text-secondary">Pagamento</dt>
            <dd className="font-medium">{getPagamentoLabel(reserva.pagamentoForma)}</dd>
          </div>
          <div className="flex justify-between py-2">
            <dt className="text-secondary">Status</dt>
            <dd className="font-medium" style={{ color: expirando ? 'var(--color-error)' : 'var(--color-primary)' }}>
              {expirando ? 'Expirada' : 'Em reserva (aguardando confirmação)'}
            </dd>
          </div>
        </dl>

        {/* Alerta de expiração */}
        {!expirando && (
          <div className="mt-4 p-3 rounded-xl border" style={{ backgroundColor: 'var(--color-warning-light)', borderColor: 'var(--color-warning)', color: 'var(--color-warning-dark)' }}>
            <div className="flex items-center gap-2 text-sm">
              <span aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </span>
              <span>
                Reserva válida até <strong>{formatDataHora(reserva.expiraEm)}</strong>
                {reserva.pagamentoForma === 'pix_antecipado' && ' (30 min para Pix)'}
                {reserva.pagamentoForma === 'no_embarque' && ' (10 min para confirmação)'}
              </span>
            </div>
          </div>
        )}

        {expirando && (
          <div className="mt-4 p-3 rounded-xl border" style={{ backgroundColor: 'var(--color-error-light)', borderColor: 'var(--color-error)', color: 'var(--color-error-dark)' }}>
            <div className="flex items-center gap-2 text-sm">
              <span aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </span>
              <span><strong>Reserva expirada!</strong> A poltrona foi liberada.</span>
            </div>
          </div>
        )}
      </section>

      {/* Instruções Pix */}
      {reserva.pagamentoForma === 'pix_antecipado' && !expirando && (
        <section className="card p-4 mb-4" aria-labelledby="pix-title">
          <h2 id="pix-title" className="text-lg font-semibold mb-3 flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ color: 'var(--color-accent)' }}>
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
              <line x1="12" y1="4" x2="12" y2="20" />
            </svg>
            Pagamento Pix
          </h2>
          <div className="space-y-3 text-sm">
            <p className="text-secondary">
              A atendente enviará a chave Pix pelo WhatsApp após você confirmar a reserva.
            </p>
            <div className="p-3 rounded-xl bg-bg border border-border">
              <p className="font-mono text-base break-all" id="codigo-reserva">
                {reserva.codigoReserva}
              </p>
              <p className="text-xs text-muted mt-1">Código da reserva - informe à atendente</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={copiarCodigo}
                className="btn btn-secondary btn-sm flex-1 touch-target-comfortable"
                aria-label={copiado ? 'Copiado!' : 'Copiar código'}
              >
                {copiado ? (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Copiado
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    Copiar código
                  </>
                )}
              </button>
              <button
                onClick={abrirWhatsApp}
                className="btn btn-primary btn-sm flex-1 touch-target-comfortable"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
                Abrir WhatsApp
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Ações para pagamento no embarque */}
      {reserva.pagamentoForma === 'no_embarque' && !expirando && (
        <section className="card p-4 mb-4" aria-labelledby="embarque-title">
          <h2 id="embarque-title" className="text-lg font-semibold mb-3 flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ color: 'var(--color-primary)' }}>
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            Próximos passos
          </h2>
          <div className="space-y-3 text-sm">
            <p className="text-secondary">
              A atendente entrará em contato pelo WhatsApp para confirmar sua reserva.
            </p>
            <div className="p-3 rounded-xl bg-bg border border-border">
              <p className="font-mono text-base break-all">{reserva.codigoReserva}</p>
              <p className="text-xs text-muted mt-1">Código da reserva</p>
            </div>
            <button
              onClick={abrirWhatsApp}
              className="btn btn-primary w-full touch-target-comfortable"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
              Abrir WhatsApp e confirmar
            </button>
          </div>
        </section>
      )}

      {/* Botão voltar */}
      <div className="text-center mb-4">
        <Link to="/" className="btn btn-secondary touch-target-comfortable">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Nova reserva
        </Link>
      </div>

      {/* Rodapé */}
      <footer className="mt-8 pt-4 border-t text-center text-xs text-muted safe-bottom">
        <p>A.M. Marcos Frete e Turismo</p>
        <p className="mt-1">Teresina ↔ Paes Landim</p>
      </footer>
    </div>
  );
}

export default Confirmacao;