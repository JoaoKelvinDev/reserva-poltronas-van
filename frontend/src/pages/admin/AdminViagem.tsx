/**
 * AdminViagem - Detalhes da viagem no painel admin
 * Mobile-first: touch targets 48px, safe areas, organized sidebar, bottom sheet on mobile
 */

import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminBuscarViagem, adminAtualizarReserva, adminBloquearPoltrona, adminLiberarBloqueio, adminFecharViagem, adminReabrirViagem, adminCancelarViagem, adminListarPassageiros } from '../../lib/api';
import { SeatMap } from '../../components/SeatMap';
import { PoltronaComStatus, Viagem, LABELS_STATUS_RESERVA, LABELS_FORMA_PAGAMENTO, LABELS_STATUS_PAGAMENTO } from '@reserva-poltronas/shared';
import { useToast } from '../../components/Toast';

interface ReservaAdmin {
  id: number;
  poltrona: number;
  nome: string;
  telefone: string;
  embarque: string;
  desembarque: string | null;
  status: string;
  pagamentoForma: string;
  pagamentoStatus: string;
  compareceu: boolean | null;
}

function formatDataBR(dataISO: string): string {
  return dataISO.split('-').reverse().join('/');
}

function getDiaSemanaLabel(dataISO: string): string {
  const data = new Date(dataISO + 'T00:00:00');
  const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  return dias[data.getDay()];
}

function formatHorario(horario: string): string {
  return horario.slice(0, 5);
}

function formatTelefone(tel: string): string {
  return tel.replace(/(\d{2})(\d{1})(\d{4})(\d{4})/, '($1) $2 $3-$4');
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case 'confirmada': return 'badge-confirmada';
    case 'em_reserva': return 'badge-em-reserva';
    case 'cancelada': return 'badge-error';
    case 'bloqueada': return 'badge-bloqueada';
    default: return 'badge';
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'confirmada':
      return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>;
    case 'em_reserva':
      return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>;
    case 'cancelada':
      return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>;
    case 'bloqueada':
      return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg>;
    default:
      return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /></svg>;
  }
}

function getStatusText(status: string) {
  return LABELS_STATUS_RESERVA[status as keyof typeof LABELS_STATUS_RESERVA] || status;
}

export function AdminViagem() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success: showSuccess, error: showError } = useToast();

  const [viagem, setViagem] = useState<Viagem & { poltronas: PoltronaComStatus[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPoltrona, setSelectedPoltrona] = useState<number | null>(null);
  const [showBloqueio, setShowBloqueio] = useState(false);
  const [motivoBloqueio, setMotivoBloqueio] = useState('');
  const [passageiros, setPassageiros] = useState<ReservaAdmin[]>([]);
  const [showPassageiros, setShowPassageiros] = useState(false);
  const [imprimindo, setImprimindo] = useState(false);
  const [showMobilePanel, setShowMobilePanel] = useState(false);
  const bottomSheetRef = useRef<HTMLDivElement>(null);
  const viagemId = Number(id);

  // Prevent body scroll when mobile panel is open
  useEffect(() => {
    if (showMobilePanel) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [showMobilePanel]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showMobilePanel) {
        e.preventDefault();
        setShowMobilePanel(false);
        setSelectedPoltrona(null);
        setShowBloqueio(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showMobilePanel]);

  useEffect(() => {
    carregarViagem();
  }, [viagemId]);

  // Tempo real (Etapa 6): recarrega em silêncio a cada 10s, exceto com painel de ação aberto
  const painelAbertoRef = useRef(false);
  painelAbertoRef.current = showMobilePanel || showBloqueio;
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden && !painelAbertoRef.current) carregarViagem(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [viagemId]);

  async function carregarViagem(silencioso = false) {
    try {
      if (!silencioso) setLoading(true);
      const [viagemData, passageirosData] = await Promise.all([
        adminBuscarViagem(viagemId),
        adminListarPassageiros(viagemId),
      ]);
      setViagem(viagemData);
      // Mapear PassageiroViagem para ReservaAdmin
      setPassageiros(passageirosData.passageiros.map((p) => ({
        id: p.reservaId,
        poltrona: p.poltrona,
        nome: p.nome,
        telefone: p.telefone,
        embarque: p.embarque,
        desembarque: p.desembarque,
        status: p.status,
        pagamentoForma: p.pagamentoForma,
        pagamentoStatus: p.pagamentoStatus,
        compareceu: p.compareceu,
      })));
    } catch (err: any) {
      if (silencioso) return; // falha pontual no polling: tenta no próximo ciclo
      showError(err.message || 'Erro ao carregar viagem');
      navigate('/admin');
    } finally {
      if (!silencioso) setLoading(false);
    }
  }

  // Ações de reserva
  async function handleConfirmar(reservaId: number) {
    try {
      await adminAtualizarReserva(reservaId, { status: 'confirmada' });
      showSuccess('Reserva confirmada!');
      carregarViagem();
      setShowMobilePanel(false);
    } catch (err: any) {
      showError(err.message);
    }
  }

  async function handleMarcarPago(reservaId: number) {
    try {
      await adminAtualizarReserva(reservaId, { pagamentoStatus: 'pago' });
      showSuccess('Marcado como pago!');
      carregarViagem();
      setShowMobilePanel(false);
    } catch (err: any) {
      showError(err.message);
    }
  }

  async function handleCancelar(reservaId: number) {
    if (!window.confirm('Cancelar esta reserva? A poltrona ficará livre.')) return;
    try {
      await adminAtualizarReserva(reservaId, { status: 'cancelada' });
      showSuccess('Reserva cancelada');
      carregarViagem();
      setShowMobilePanel(false);
    } catch (err: any) {
      showError(err.message);
    }
  }

  async function handleMarcarNaoCompareceu(reservaId: number, compareceu: boolean) {
    try {
      await adminAtualizarReserva(reservaId, { compareceu });
      showSuccess(compareceu ? 'Marcado como compareceu' : 'Marcado como não compareceu');
      carregarViagem();
      setShowMobilePanel(false);
    } catch (err: any) {
      showError(err.message);
    }
  }

  // Bloqueio manual
  async function handleBloquear() {
    if (!motivoBloqueio.trim() || !selectedPoltrona) return;
    try {
      await adminBloquearPoltrona(viagemId, { poltrona: selectedPoltrona, motivo: motivoBloqueio.trim() });
      showSuccess('Poltrona bloqueada');
      setShowBloqueio(false);
      setMotivoBloqueio('');
      setSelectedPoltrona(null);
      setShowMobilePanel(false);
      carregarViagem();
    } catch (err: any) {
      showError(err.message);
    }
  }

  async function handleLiberarBloqueio(poltrona: number) {
    if (!window.confirm('Liberar esta poltrona bloqueada?')) return;
    try {
      await adminLiberarBloqueio(viagemId, poltrona);
      showSuccess('Bloqueio removido');
      carregarViagem();
    } catch (err: any) {
      showError(err.message);
    }
  }

  // Ações da viagem
  async function handleFechar() {
    if (!window.confirm('Fechar viagem para novas reservas?')) return;
    try {
      await adminFecharViagem(viagemId);
      showSuccess('Viagem fechada');
      carregarViagem();
    } catch (err: any) {
      showError(err.message);
    }
  }

  async function handleReabrir() {
    try {
      await adminReabrirViagem(viagemId);
      showSuccess('Viagem reaberta');
      carregarViagem();
    } catch (err: any) {
      showError(err.message);
    }
  }

  async function handleCancelarViagem() {
    if (!window.confirm('Cancelar esta viagem? Todas as reservas serão canceladas.')) return;
    if (!window.confirm('TEM CERTEZA? Esta ação não pode ser desfeita.')) return;
    try {
      await adminCancelarViagem(viagemId);
      showSuccess('Viagem cancelada');
      navigate('/admin');
    } catch (err: any) {
      showError(err.message);
    }
  }

  // Imprimir lista de passageiros
  function handleImprimir() {
    setImprimindo(true);
    setTimeout(() => {
      window.print();
      setImprimindo(false);
    }, 100);
  }

  function handlePoltronaClick(numero: number) {
    const poltrona = viagem?.poltronas.find((p) => p.numero === numero);
    if (!poltrona) return;

    if (poltrona.status === 'livre') {
      setSelectedPoltrona(numero);
      setShowBloqueio(true);
      setShowMobilePanel(true);
    } else if (poltrona.status === 'bloqueada') {
      handleLiberarBloqueio(numero);
    } else {
      // Para reservas, abre painel lateral/detalhes
      setSelectedPoltrona(numero);
      setShowMobilePanel(true);
    }
  }

  function handleCloseMobilePanel() {
    setShowMobilePanel(false);
    setSelectedPoltrona(null);
    setShowBloqueio(false);
  }

  if (loading) {
    return (
      <div className="container py-6 flex-1 flex items-center justify-center safe-top">
        <div className="spinner" aria-label="Carregando" />
      </div>
    );
  }

  if (!viagem) return null;

  // Encontrar reserva selecionada para mostrar detalhes
  const reservaSelecionada = selectedPoltrona
    ? passageiros.find((p) => p.poltrona === selectedPoltrona) ?? null
    : null;

  const stats = {
    livres: viagem.poltronas.filter((p) => p.status === 'livre').length,
    reservadas: viagem.poltronas.filter((p) => p.status === 'em_reserva').length,
    confirmadas: viagem.poltronas.filter((p) => p.status === 'confirmada').length,
    bloqueadas: viagem.poltronas.filter((p) => p.status === 'bloqueada').length,
  };

  return (
    <div className="container py-4 flex-1 safe-top safe-bottom">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 sticky top-0 z-[var(--z-sticky)] bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/80 px-4 py-3 safe-top" style={{ marginLeft: 'calc(-1 * var(--space-4))', marginRight: 'calc(-1 * var(--space-4))', paddingLeft: 'calc(var(--space-4) + var(--safe-left))', paddingRight: 'calc(var(--space-4) + var(--safe-right))' }}>
        <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm touch-target-comfortable" aria-label="Voltar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Voltar
        </button>
        <div className="flex-1 text-center sm:text-left min-w-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
            <span className={viagem.status === 'aberta' ? 'badge badge-livre' : 'badge badge-bloqueada'} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                {viagem.status === 'aberta' ? (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </>
                ) : (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                  </>
                )}
              </svg>
              <span className="hidden sm:inline">{viagem.status === 'aberta' ? 'Aberta' : 'Fechada'}</span>
            </span>
            <span className="badge badge-confirmada">{getDiaSemanaLabel(viagem.data)}</span>
            <span className="text-lg font-semibold">{formatHorario(viagem.horario)}</span>
            <span className="text-sm text-secondary">{formatDataBR(viagem.data)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-secondary truncate">
            <span className="flex items-center gap-1">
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
            <span>{viagem.modelo?.destino}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleImprimir} className="btn btn-secondary btn-sm touch-target-comfortable" disabled={imprimindo}>
            {imprimindo ? (
              <>
                <div className="spinner" style={{width:14, height:14}} />
                Imprimindo...
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                Lista
              </>
            )}
          </button>
        </div>
      </header>

      {/* Stats Cards - Mobile Stack, Desktop Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4" role="region" aria-label="Resumo das poltronas">
        <StatCard
          label="Livres"
          value={stats.livres}
          icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>}
          color="var(--color-success)"
        />
        <StatCard
          label="Pendentes"
          value={stats.reservadas}
          icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>}
          color="var(--color-accent)"
        />
        <StatCard
          label="Confirmadas"
          value={stats.confirmadas}
          icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>}
          color="var(--color-primary)"
        />
        <StatCard
          label="Bloqueadas"
          value={stats.bloqueadas}
          icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg>}
          color="var(--color-blocked)"
        />
      </div>

      {/* Layout principal: Mapa + Painel lateral (desktop) */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Mapa de poltronas */}
        <section className="flex-1 lg:w-2/3" aria-labelledby="mapa-title">
          <h2 id="mapa-title" className="sr-only">Mapa de poltronas</h2>
          <SeatMap
            poltronas={viagem.poltronas}
            onSelect={handlePoltronaClick}
            selectedPoltrona={selectedPoltrona}
            showLegend={true}
            showNames={true}
            showPhoto={false}
          />
        </section>

        {/* Painel lateral: Detalhes da reserva ou ações da viagem (Desktop) */}
        <aside className="lg:w-1/3 flex flex-col gap-4 hidden lg:block">
          {/* Detalhes da reserva selecionada ou formulário de bloqueio */}
          <ReservaDetailPanel
            reserva={reservaSelecionada}
            showBloqueio={showBloqueio}
            selectedPoltrona={selectedPoltrona}
            motivoBloqueio={motivoBloqueio}
            setMotivoBloqueio={setMotivoBloqueio}
            onBloquear={handleBloquear}
            onCancelarBloqueio={() => { setShowBloqueio(false); setSelectedPoltrona(null); }}
            onConfirmar={handleConfirmar}
            onMarcarPago={handleMarcarPago}
            onCancelar={handleCancelar}
            onMarcarNaoCompareceu={handleMarcarNaoCompareceu}
          />

          {/* Ações da viagem */}
          <ViagemActionsPanel
            status={viagem.status}
            onFechar={handleFechar}
            onReabrir={handleReabrir}
            onCancelar={handleCancelarViagem}
          />

          {/* Lista de passageiros */}
          <PassageirosPanel
            passageiros={passageiros}
            showPassageiros={showPassageiros}
            setShowPassageiros={setShowPassageiros}
            getStatusBadgeClass={getStatusBadgeClass}
          />
        </aside>
      </div>

      {/* Mobile Bottom Sheet Panel */}
      {showMobilePanel && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 z-[var(--z-bottom-sheet)] animate-fade-in"
            onClick={handleCloseMobilePanel}
            aria-hidden="true"
          />
          {/* Sheet */}
          <div
            ref={bottomSheetRef}
            className="fixed bottom-0 left-0 right-0 z-[calc(var(--z-bottom-sheet)+1)] bg-bg-elevated rounded-t-[var(--radius-xl)] shadow-[var(--shadow-xl)] animate-slide-up bottom-sheet-safe safe-horizontal max-h-[85vh] overflow-hidden flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-panel-title"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3">
              <div className="w-10 h-1 bg-border rounded-full" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 pb-6">
              {(showBloqueio && selectedPoltrona && !reservaSelecionada) ? (
                // Formulário de bloqueio
                <BloqueioForm
                  selectedPoltrona={selectedPoltrona}
                  motivoBloqueio={motivoBloqueio}
                  setMotivoBloqueio={setMotivoBloqueio}
                  onBloquear={handleBloquear}
                  onCancelar={handleCloseMobilePanel}
                />
              ) : reservaSelecionada ? (
                // Detalhes da reserva + ações
                <ReservaMobileDetail
                  reserva={reservaSelecionada}
                  formatTelefone={formatTelefone}
                  onConfirmar={handleConfirmar}
                  onMarcarPago={handleMarcarPago}
                  onCancelar={handleCancelar}
                  onMarcarNaoCompareceu={handleMarcarNaoCompareceu}
                  onClose={handleCloseMobilePanel}
                />
              ) : null}
            </div>
          </div>
        </>
      )}

      {/* Versão móvel da lista de passageiros (fora do bottom sheet) */}
      <div className="lg:hidden mt-4">
        <PassageirosPanel
          passageiros={passageiros}
          showPassageiros={showPassageiros}
          setShowPassageiros={setShowPassageiros}
          getStatusBadgeClass={getStatusBadgeClass}
        />
      </div>
    </div>
  );
}

// ============================================================
// Sub-componentes para organização
// ============================================================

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

function ReservaDetailPanel({
  reserva,
  showBloqueio,
  selectedPoltrona,
  motivoBloqueio,
  setMotivoBloqueio,
  onBloquear,
  onCancelarBloqueio,
  onConfirmar,
  onMarcarPago,
  onCancelar,
  onMarcarNaoCompareceu,
}: {
  reserva: ReservaAdmin | null;
  showBloqueio: boolean;
  selectedPoltrona: number | null;
  motivoBloqueio: string;
  setMotivoBloqueio: (v: string) => void;
  onBloquear: () => void;
  onCancelarBloqueio: () => void;
  onConfirmar: (id: number) => void;
  onMarcarPago: (id: number) => void;
  onCancelar: (id: number) => void;
  onMarcarNaoCompareceu: (id: number, compareceu: boolean) => void;
}) {
  if (!reserva && !showBloqueio) {
    return (
      <div className="card p-6 text-center" style={{ minHeight: '200px' }}>
        <div className="text-4xl mb-3">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="mx-auto text-muted">
            <rect x="2" y="2" width="20" height="20" rx="4" />
            <path d="M6 10h12M6 14h8" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold mb-2">Selecione uma poltrona</h3>
        <p className="text-secondary text-sm">Toque em uma poltrona no mapa para ver detalhes ou bloquear.</p>
      </div>
    );
  }

  if (showBloqueio && selectedPoltrona && !reserva) {
    return (
      <div className="card p-4" style={{ minHeight: '300px' }}>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ color: 'var(--color-blocked)' }}>
            <rect x="2" y="6" width="20" height="12" rx="2" />
            <line x1="6" y1="6" x2="6.01" y2="6" />
          </svg>
          Bloquear poltrona {selectedPoltrona}
        </h3>
        <div className="mb-4">
          <label htmlFor="motivo-bloqueio" className="label">Motivo *</label>
          <textarea
            id="motivo-bloqueio"
            value={motivoBloqueio}
            onChange={(e) => setMotivoBloqueio(e.target.value)}
            className="input touch-target-comfortable"
            rows={3}
            placeholder="Ex: Reservada por telefone, poltrona danificada, etc."
            autoFocus
          />
        </div>
        <div className="flex gap-2">
          <button onClick={onCancelarBloqueio} className="btn btn-secondary flex-1 touch-target-comfortable">Cancelar</button>
          <button onClick={onBloquear} className="btn btn-primary flex-1 touch-target-comfortable" disabled={!motivoBloqueio.trim()}>Bloquear</button>
        </div>
      </div>
    );
  }

  if (reserva) {
    return (
      <div className="card p-4" style={{ minHeight: '300px' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Poltrona {reserva.poltrona}</h3>
          <span className={`badge ${getStatusBadgeClass(reserva.status)}`} style={{ fontSize: '11px' }}>
            {getStatusIcon(reserva.status)}
            {getStatusText(reserva.status)}
          </span>
        </div>

        <dl className="space-y-3 text-sm mb-4">
          <ReservaDetailRow label="Nome" value={reserva.nome} />
          <ReservaDetailRow label="WhatsApp" value={<a href={`https://wa.me/55${reserva.telefone}`} target="_blank" rel="noopener" className="font-mono text-sm underline">{formatTelefone(reserva.telefone)}</a>} />
          <ReservaDetailRow label="Embarque" value={reserva.embarque} />
          {reserva.desembarque && <ReservaDetailRow label="Desembarque" value={reserva.desembarque} />}
          <ReservaDetailRow label="Pagamento" value={LABELS_FORMA_PAGAMENTO[reserva.pagamentoForma as keyof typeof LABELS_FORMA_PAGAMENTO]} />
          <ReservaDetailRow label="Status reserva" value={<span className="font-medium">{getStatusText(reserva.status)}</span>} />
          <ReservaDetailRow label="Pagamento" value={<span className={`font-medium ${reserva.pagamentoStatus === 'pago' ? 'text-primary' : 'text-secondary'}`}>{LABELS_STATUS_PAGAMENTO[reserva.pagamentoStatus as keyof typeof LABELS_STATUS_PAGAMENTO]}</span>} />
        </dl>

        {/* Ações conforme status */}
        <ReservaActions
          status={reserva.status}
          pagamentoStatus={reserva.pagamentoStatus}
          onConfirmar={() => onConfirmar(reserva.id)}
          onMarcarPago={() => onMarcarPago(reserva.id)}
          onCancelar={() => onCancelar(reserva.id)}
          onMarcarNaoCompareceu={(compareceu) => onMarcarNaoCompareceu(reserva.id, compareceu)}
        />
      </div>
    );
  }

  return null;
}

function ReservaDetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-border py-2">
      <dt className="text-secondary">{label}</dt>
      <dd className="font-medium text-right max-w-[60%] truncate">{value}</dd>
    </div>
  );
}

function ReservaActions({
  status,
  pagamentoStatus,
  onConfirmar,
  onMarcarPago,
  onCancelar,
  onMarcarNaoCompareceu,
}: {
  status: string;
  pagamentoStatus: string;
  onConfirmar: () => void;
  onMarcarPago: () => void;
  onCancelar: () => void;
  onMarcarNaoCompareceu: (compareceu: boolean) => void;
}) {
  if (status === 'em_reserva') {
    return (
      <div className="space-y-2">
        <button onClick={onConfirmar} className="btn btn-primary w-full touch-target-comfortable">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="mr-1">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          Confirmar reserva
        </button>
        <button onClick={onMarcarPago} className="btn btn-secondary w-full touch-target-comfortable">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
          Marcar como pago
        </button>
        <button onClick={onCancelar} className="btn btn-danger w-full touch-target-comfortable">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          Cancelar reserva
        </button>
      </div>
    );
  }

  if (status === 'confirmada') {
    return (
      <div className="space-y-2">
        {pagamentoStatus === 'pendente' && (
          <button onClick={onMarcarPago} className="btn btn-primary w-full touch-target-comfortable">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
              <rect x="1" y="4" width="22" height="16" rx="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            Marcar como pago
          </button>
        )}
        <div className="flex gap-2">
          <button onClick={() => onMarcarNaoCompareceu(true)} className="btn btn-secondary btn-sm flex-1 touch-target-comfortable">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="mr-1" style={{ color: 'var(--color-success)' }}>
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Compareceu
          </button>
          <button onClick={() => onMarcarNaoCompareceu(false)} className="btn btn-danger btn-sm flex-1 touch-target-comfortable">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="mr-1">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            Não compareceu
          </button>
        </div>
        <button onClick={onCancelar} className="btn btn-danger w-full touch-target-comfortable">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          Cancelar reserva
        </button>
      </div>
    );
  }

  return null;
}

function ViagemActionsPanel({
  status,
  onFechar,
  onReabrir,
  onCancelar,
}: {
  status: string;
  onFechar: () => void;
  onReabrir: () => void;
  onCancelar: () => void;
}) {
  return (
    <div className="card p-4">
      <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="9" y1="9" x2="15" y2="15" />
          <line x1="15" y1="9" x2="9" y2="15" />
        </svg>
        Ações da viagem
      </h3>
      <div className="space-y-2">
        {status === 'aberta' ? (
          <button onClick={onFechar} className="btn btn-secondary w-full touch-target-comfortable">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <line x1="6" y1="6" x2="6.01" y2="6" />
            </svg>
            Fechar para reservas
          </button>
        ) : (
          <button onClick={onReabrir} className="btn btn-primary w-full touch-target-comfortable">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <line x1="12" y1="6" x2="12" y2="18" />
              <line x1="18" y1="12" x2="6" y2="12" />
            </svg>
            Reabrir para reservas
          </button>
        )}
        <button onClick={onCancelar} className="btn btn-danger w-full touch-target-comfortable">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mr-1">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          Cancelar viagem
        </button>
      </div>
    </div>
  );
}

function PassageirosPanel({
  passageiros,
  showPassageiros,
  setShowPassageiros,
  getStatusBadgeClass,
}: {
  passageiros: ReservaAdmin[];
  showPassageiros: boolean;
  setShowPassageiros: (v: boolean) => void;
  getStatusBadgeClass: (status: string) => string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          Passageiros ({passageiros.length})
        </h3>
        <button
          onClick={() => setShowPassageiros(!showPassageiros)}
          className="btn btn-ghost btn-sm touch-target-comfortable"
        >
          {showPassageiros ? 'Ocultar' : 'Ver todos'}
        </button>
      </div>
      {showPassageiros && (
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {passageiros.length === 0 ? (
            <p className="text-center text-secondary text-sm py-4">Nenhum passageiro</p>
          ) : (
            passageiros.map((p) => (
              <div key={p.id} className="p-3 bg-bg rounded-xl border border-border text-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-1">
                  <span className="font-medium">Poltrona {p.poltrona}</span>
                  <span className={`badge ${getStatusBadgeClass(p.status)}`} style={{ fontSize: '10px', whiteSpace: 'nowrap' }}>
                    {getStatusIcon(p.status)}
                    {LABELS_STATUS_RESERVA[p.status as keyof typeof LABELS_STATUS_RESERVA]}
                  </span>
                </div>
                <div className="text-secondary font-medium mb-1">{p.nome}</div>
                <div className="flex flex-wrap gap-2 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    {p.embarque}
                  </span>
                  <span className="flex items-center gap-1">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="1" y="4" width="22" height="16" rx="2" />
                      <line x1="12" y1="4" x2="12" y2="20" />
                    </svg>
                    {LABELS_FORMA_PAGAMENTO[p.pagamentoForma as keyof typeof LABELS_FORMA_PAGAMENTO]}
                  </span>
                  <span className={`flex items-center gap-1 ${p.pagamentoStatus === 'pago' ? 'text-primary' : ''}`}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      {p.pagamentoStatus === 'pago' ? (
                        <polyline points="20 6 9 17 4 12" />
                      ) : (
                        <>
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                        </>
                      )}
                    </svg>
                    {LABELS_STATUS_PAGAMENTO[p.pagamentoStatus as keyof typeof LABELS_STATUS_PAGAMENTO]}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function BloqueioForm({
  selectedPoltrona,
  motivoBloqueio,
  setMotivoBloqueio,
  onBloquear,
  onCancelar,
}: {
  selectedPoltrona: number;
  motivoBloqueio: string;
  setMotivoBloqueio: (v: string) => void;
  onBloquear: () => void;
  onCancelar: () => void;
}) {
  return (
    <div>
      <h3 id="mobile-panel-title" className="text-lg font-semibold mb-4 flex items-center gap-2">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ color: 'var(--color-blocked)' }}>
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <line x1="6" y1="6" x2="6.01" y2="6" />
        </svg>
        Bloquear poltrona {selectedPoltrona}
      </h3>
      <div className="mb-4">
        <label htmlFor="motivo-bloqueio-mobile" className="label">Motivo *</label>
        <textarea
          id="motivo-bloqueio-mobile"
          value={motivoBloqueio}
          onChange={(e) => setMotivoBloqueio(e.target.value)}
          className="input touch-target-comfortable"
          rows={3}
          placeholder="Ex: Reservada por telefone, poltrona danificada, etc."
          autoFocus
        />
      </div>
      <div className="flex gap-2">
        <button onClick={onCancelar} className="btn btn-secondary flex-1 touch-target-comfortable">Cancelar</button>
        <button onClick={onBloquear} className="btn btn-primary flex-1 touch-target-comfortable" disabled={!motivoBloqueio.trim()}>Bloquear</button>
      </div>
    </div>
  );
}

function ReservaMobileDetail({
  reserva,
  formatTelefone,
  onConfirmar,
  onMarcarPago,
  onCancelar,
  onMarcarNaoCompareceu,
  onClose,
}: {
  reserva: ReservaAdmin;
  formatTelefone: (tel: string) => string;
  onConfirmar: (id: number) => void;
  onMarcarPago: (id: number) => void;
  onCancelar: (id: number) => void;
  onMarcarNaoCompareceu: (id: number, compareceu: boolean) => void;
  onClose: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 id="mobile-panel-title" className="text-lg font-semibold">Poltrona {reserva.poltrona}</h3>
        <span className={`badge ${getStatusBadgeClass(reserva.status)}`}>
          {getStatusIcon(reserva.status)}
          {getStatusText(reserva.status)}
        </span>
      </div>

      <dl className="space-y-3 text-sm mb-4">
        <ReservaDetailRow label="Nome" value={reserva.nome} />
        <ReservaDetailRow label="WhatsApp" value={<a href={`https://wa.me/55${reserva.telefone}`} target="_blank" rel="noopener" className="font-mono text-sm underline">{formatTelefone(reserva.telefone)}</a>} />
        <ReservaDetailRow label="Embarque" value={reserva.embarque} />
        {reserva.desembarque && <ReservaDetailRow label="Desembarque" value={reserva.desembarque} />}
        <ReservaDetailRow label="Pagamento" value={LABELS_FORMA_PAGAMENTO[reserva.pagamentoForma as keyof typeof LABELS_FORMA_PAGAMENTO]} />
        <ReservaDetailRow label="Status reserva" value={<span className="font-medium">{getStatusText(reserva.status)}</span>} />
        <ReservaDetailRow label="Pagamento" value={<span className={`font-medium ${reserva.pagamentoStatus === 'pago' ? 'text-primary' : 'text-secondary'}`}>{LABELS_STATUS_PAGAMENTO[reserva.pagamentoStatus as keyof typeof LABELS_STATUS_PAGAMENTO]}</span>} />
      </dl>

      <ReservaActions
        status={reserva.status}
        pagamentoStatus={reserva.pagamentoStatus}
        onConfirmar={() => { onConfirmar(reserva.id); onClose(); }}
        onMarcarPago={() => { onMarcarPago(reserva.id); onClose(); }}
        onCancelar={() => { onCancelar(reserva.id); onClose(); }}
        onMarcarNaoCompareceu={(c) => { onMarcarNaoCompareceu(reserva.id, c); onClose(); }}
      />
    </div>
  );
}

export default AdminViagem;