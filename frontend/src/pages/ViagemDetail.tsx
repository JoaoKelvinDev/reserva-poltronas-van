/**
 * ViagemDetail - Página da viagem com mapa de poltronas e formulário de reserva
 * Mobile-first: bottom sheet form, touch targets 48px, inputmode, safe areas, progressive disclosure
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { buscarPoltronasViagem, criarReserva } from '../lib/api';
import { SeatMap } from '../components/SeatMap';
import { PoltronaComStatus, FormaPagamento, LABELS_FORMA_PAGAMENTO, DIAS_SEMANA_LABELS, listarPontosEmbarque } from '@reserva-poltronas/shared';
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

interface FormData {
  nome: string;
  telefone: string;
  embarque: string;
  desembarque: string;
  pagamentoForma: FormaPagamento;
}

const INITIAL_FORM: FormData = {
  nome: '',
  telefone: '',
  embarque: '',
  desembarque: '',
  pagamentoForma: 'no_embarque',
};

// Stepper steps para progressive disclosure
type Step = 'seat' | 'form' | 'confirm';
const STEP_LABELS: Record<Step, string> = {
  seat: 'Escolher poltrona',
  form: 'Seus dados',
  confirm: 'Confirmar',
};

export function ViagemDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success: showSuccess, error: showError, info: showInfo } = useToast();

  const [poltronas, setPoltronas] = useState<PoltronaComStatus[]>([]);
  const [viagemInfo, setViagemInfo] = useState<{
    viagemId: number;
    data: string;
    horario: string;
    origem: string;
    destino: string;
    paradas: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPoltrona, setSelectedPoltrona] = useState<number | null>(null);
  const [step, setStep] = useState<Step>('seat');
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Partial<FormData>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showBottomSheet, setShowBottomSheet] = useState(false);

  const viagemId = Number(id);
  const bottomSheetRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  // Carregar dados da viagem
  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);
        const data = await buscarPoltronasViagem(viagemId);
        setViagemInfo(data);
        setPoltronas(data.poltronas);
      } catch (err: any) {
        showError(err.message || 'Erro ao carregar viagem');
        navigate('/');
      } finally {
        setLoading(false);
      }
    }
    carregar();
  }, [viagemId, navigate, showError]);

  // Tempo real (Etapa 6): atualiza o mapa a cada 7s, pausando com a aba oculta ou durante o envio
  const submittingRef = useRef(false);
  submittingRef.current = submitting;
  useEffect(() => {
    if (loading) return;
    let ativo = true;
    async function atualizar() {
      if (document.hidden || submittingRef.current) return;
      try {
        const data = await buscarPoltronasViagem(viagemId);
        if (ativo && !submittingRef.current) setPoltronas(data.poltronas);
      } catch {
        // falha pontual de rede: tenta de novo no próximo ciclo
      }
    }
    const timer = setInterval(atualizar, 7000);
    const aoVoltar = () => { if (!document.hidden) atualizar(); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      ativo = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [loading, viagemId]);

  // Reset seleção ao mudar poltronas
  useEffect(() => {
    if (selectedPoltrona && !poltronas.find((p) => p.numero === selectedPoltrona && p.status === 'livre')) {
      setSelectedPoltrona(null);
      setStep('seat');
      setShowBottomSheet(false);
      showInfo('Esta poltrona foi ocupada por outra pessoa. Escolha outra.');
    }
  }, [poltronas, selectedPoltrona, showInfo]);

  // Focus first input when bottom sheet opens
  useEffect(() => {
    if (showBottomSheet && firstInputRef.current) {
      // Small delay for animation to complete
      setTimeout(() => firstInputRef.current?.focus(), 300);
    }
  }, [showBottomSheet]);

  // Handle back button / swipe down on mobile
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showBottomSheet) {
        e.preventDefault();
        handleBack();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showBottomSheet]);

  // Prevent body scroll when bottom sheet is open
  useEffect(() => {
    if (showBottomSheet) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [showBottomSheet]);

  const pontosEmbarque = viagemInfo ? listarPontosEmbarque(viagemInfo.origem, viagemInfo.destino) : [];

  // Handlers do formulário
  const handleInputChange = useCallback((field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }, [formErrors]);

  const validateForm = useCallback((): boolean => {
    const errors: Partial<FormData> = {};
    if (!formData.nome.trim() || formData.nome.trim().length < 2) {
      errors.nome = 'Nome deve ter pelo menos 2 caracteres';
    }
    const telefoneLimpo = formData.telefone.replace(/\D/g, '');
    if (!/^55\d{2}9\d{8}$/.test(telefoneLimpo)) {
      errors.telefone = 'Telefone inválido. Ex: (86) 9 9999-9999';
    }
    if (!pontosEmbarque.includes(formData.embarque)) {
      errors.embarque = 'Selecione um ponto de embarque válido';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData, pontosEmbarque]);

  const formatarTelefoneInput = useCallback((value: string): string => {
    const nums = value.replace(/\D/g, '');
    if (nums.length <= 2) return nums;
    if (nums.length <= 6) return `(${nums.slice(0, 2)}) ${nums.slice(2)}`;
    if (nums.length <= 10) return `(${nums.slice(0, 2)}) ${nums.slice(2, 3)} ${nums.slice(3, 7)}-${nums.slice(7)}`;
    return `(${nums.slice(0, 2)}) ${nums.slice(2, 3)} ${nums.slice(3, 7)}-${nums.slice(7, 11)}`;
  }, []);

  const handlePoltronaSelect = useCallback((numero: number) => {
    const poltrona = poltronas.find((p) => p.numero === numero);
    if (!poltrona || poltrona.status !== 'livre') return;
    setSelectedPoltrona(numero);
    setStep('form');
    setShowBottomSheet(true);
    // Reset form for new selection
    setFormData({ ...INITIAL_FORM, embarque: pontosEmbarque[0] || '' });
    setFormErrors({});
  }, [poltronas, pontosEmbarque]);

  const handleBack = useCallback(() => {
    if (step === 'form') {
      setStep('seat');
      setShowBottomSheet(false);
      setSelectedPoltrona(null);
    } else if (step === 'confirm') {
      setStep('form');
    }
  }, [step]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !selectedPoltrona) return;

    setStep('confirm');
    setSubmitting(true);
    try {
      const telefoneLimpo = formData.telefone.replace(/\D/g, '');
      const reserva = await criarReserva(viagemId, {
        poltrona: selectedPoltrona,
        nome: formData.nome.trim(),
        telefone: telefoneLimpo,
        embarque: formData.embarque.trim(),
        desembarque: formData.desembarque.trim() || undefined,
        pagamentoForma: formData.pagamentoForma,
      });

      showSuccess('Reserva criada! Abrindo WhatsApp...');
      window.open(reserva.whatsappUrl, '_blank');
      navigate(`/confirmacao/${reserva.id}`);
    } catch (err: any) {
      if (err.status === 409) {
        showError('Poltrona acabou de ser ocupada. Escolha outra.');
        const data = await buscarPoltronasViagem(viagemId);
        setPoltronas(data.poltronas);
        setSelectedPoltrona(null);
        setStep('seat');
        setShowBottomSheet(false);
      } else {
        showError(err.message || 'Erro ao criar reserva');
        setStep('form');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-6 flex-1 flex items-center justify-center safe-top">
        <div className="spinner" aria-label="Carregando mapa de poltronas" />
      </div>
    );
  }

  if (!viagemInfo) return null;

  const poltronasLivres = poltronas.filter((p) => p.status === 'livre').length;
  const poltronasOcupadas = poltronas.filter((p) => p.status === 'confirmada' || p.status === 'bloqueada').length;
  const poltronasReservadas = poltronas.filter((p) => p.status === 'em_reserva').length;

  return (
    <div className="container py-4 flex-1 safe-top safe-bottom">
      {/* Header fixo com safe area */}
      <header className="mb-4 sticky top-0 z-[var(--z-sticky)] bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/80 px-4 py-3 safe-top" style={{ marginLeft: 'calc(-1 * var(--space-4))', marginRight: 'calc(-1 * var(--space-4))', paddingLeft: 'calc(var(--space-4) + var(--safe-left))', paddingRight: 'calc(var(--space-4) + var(--safe-right))' }}>
        <div className="flex items-center justify-between">
          <button
            onClick={() => showBottomSheet ? handleBack() : navigate(-1)}
            className="btn btn-ghost btn-sm touch-target-comfortable"
            aria-label={showBottomSheet ? 'Fechar formulário' : 'Voltar'}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            {showBottomSheet ? 'Fechar' : 'Voltar'}
          </button>
          <div className="flex-1 text-center px-4">
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="badge" style={{ backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary-dark)' }}>
                {getDiaSemanaLabel(viagemInfo.data)}, {formatDataBR(viagemInfo.data)}
              </span>
              <span className="text-lg font-bold">{formatHorario(viagemInfo.horario)}</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-secondary">
              <span>📍 {viagemInfo.origem}</span>
              <span aria-hidden="true">→</span>
              <span>{viagemInfo.destino}</span>
            </div>
          </div>
          <div className="w-24" /> {/* spacer for alignment */}
        </div>
      </header>

      {/* Stepper indicador */}
      <div className="mb-4" role="navigation" aria-label="Progresso da reserva">
        <div className="flex items-center justify-between">
          {(['seat', 'form', 'confirm'] as Step[]).map((s, idx) => (
            <>
              <button
                type="button"
                disabled={step !== s && (s === 'confirm' || (s === 'form' && step === 'seat'))}
                onClick={() => {
                  if (s === 'seat') { setStep('seat'); setShowBottomSheet(false); setSelectedPoltrona(null); }
                  else if (s === 'form' && step !== 'seat') { setStep('form'); setShowBottomSheet(true); }
                }}
                className={`flex items-center gap-1 px-2 py-1 rounded-full transition-all ${
                  step === s
                    ? 'bg-primary text-white font-semibold'
                    : (step === 'confirm' || (step === 'form' && s === 'seat'))
                      ? 'bg-success-light text-success font-medium'
                      : 'bg-muted text-muted-foreground'
                }`}
                aria-current={step === s ? 'step' : undefined}
              >
                <span className="text-sm">{idx + 1}</span>
                <span className="hidden sm:inline">{STEP_LABELS[s]}</span>
              </button>
              {idx < 2 && (
                <div className={`flex-1 h-1 mx-2 rounded ${step !== 'seat' ? 'bg-success' : 'bg-border'}`} />
              )}
            </>
          ))}
        </div>
      </div>

      {/* Resumo rápido de poltronas */}
      <div className="card p-3 mb-4">
        <div className="flex flex-wrap justify-center gap-4 text-sm">
          <span className="flex items-center gap-1" style={{ color: 'var(--color-success)' }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="currentColor"/></svg>
            <span>{poltronasLivres} livres</span>
          </span>
          <span className="flex items-center gap-1" style={{ color: 'var(--color-accent)' }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="currentColor"/></svg>
            <span>{poltronasReservadas} reservadas</span>
          </span>
          <span className="flex items-center gap-1 text-secondary">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="currentColor"/></svg>
            <span>{poltronasOcupadas} ocupadas</span>
          </span>
        </div>
      </div>

      {/* Mapa de poltronas - área principal */}
      <main className="mb-4 flex-1" style={{ minHeight: '300px' }}>
        <section aria-labelledby="mapa-title" className="h-full">
          <h2 id="mapa-title" className="sr-only">Mapa de poltronas</h2>
          <SeatMap
            poltronas={poltronas}
            onSelect={handlePoltronaSelect}
            selectedPoltrona={selectedPoltrona}
            disabled={submitting || step !== 'seat'}
            showPhoto={true}
            showLegend={true}
          />
        </section>

        {/* Instrução quando nenhuma poltrona selecionada */}
        {step === 'seat' && !selectedPoltrona && (
          <div className="card p-6 text-center mt-4" role="status" aria-live="polite">
            <div className="text-4xl mb-3">🚌</div>
            <h3 className="text-lg font-semibold mb-2">Toque em uma poltrona livre</h3>
            <p className="text-secondary text-sm">
              Poltronas em <span className="font-medium" style={{ color: 'var(--color-success)' }}>verde</span> estão disponíveis
            </p>
          </div>
        )}

        {/* Poltrona selecionada - preview card */}
        {selectedPoltrona && step === 'seat' && (
          <div className="card p-4 mt-4 animate-slide-up" role="status" aria-live="polite">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-bold text-white" style={{ backgroundColor: 'var(--color-success)' }}>
                  {selectedPoltrona}
                </div>
                <div>
                  <p className="font-semibold">Poltrona {selectedPoltrona} selecionada</p>
                  <p className="text-sm text-secondary">Livre para reserva</p>
                </div>
              </div>
              <button
                onClick={() => { setSelectedPoltrona(null); setShowBottomSheet(false); }}
                className="btn btn-ghost btn-sm touch-target-comfortable"
                aria-label="Trocar poltrona"
              >
                Trocar
              </button>
            </div>
            <button
              onClick={() => { setStep('form'); setShowBottomSheet(true); }}
              className="btn btn-primary btn-block mt-3 btn-lg touch-target-comfortable"
            >
              Continuar para dados →
            </button>
          </div>
        )}
      </main>

      {/* Bottom Sheet - Formulário */}
      {showBottomSheet && selectedPoltrona && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 z-[var(--z-bottom-sheet)] animate-fade-in"
            onClick={() => handleBack()}
            aria-hidden="true"
          />
          {/* Sheet */}
          <div
            ref={bottomSheetRef}
            className="fixed bottom-0 left-0 right-0 z-[calc(var(--z-bottom-sheet)+1)] bg-bg-elevated rounded-t-[var(--radius-xl)] shadow-[var(--shadow-xl)] animate-slide-up bottom-sheet-safe safe-horizontal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="form-title"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3">
              <div className="w-10 h-1 bg-border rounded-full" />
            </div>

            <form onSubmit={handleSubmit} className="p-4 pb-6" noValidate>
              <h2 id="form-title" className="text-xl font-bold mb-4">Reservar poltrona {selectedPoltrona}</h2>

              {/* Nome */}
              <div className="mb-4">
                <label htmlFor="nome" className="label">Nome completo *</label>
                <input
                  ref={firstInputRef}
                  id="nome"
                  type="text"
                  value={formData.nome}
                  onChange={(e) => handleInputChange('nome', e.target.value)}
                  className={`input ${formErrors.nome ? 'input-error' : ''}`}
                  placeholder="João da Silva"
                  autoComplete="name"
                  inputMode="text"
                  autoCapitalize="words"
                  disabled={submitting}
                  aria-invalid={!!formErrors.nome}
                  aria-describedby={formErrors.nome ? 'nome-error' : undefined}
                  required
                />
                {formErrors.nome && (
                  <p id="nome-error" className="field-error" role="alert">{formErrors.nome}</p>
                )}
              </div>

              {/* Telefone - teclado numérico nativo */}
              <div className="mb-4">
                <label htmlFor="telefone" className="label">WhatsApp *</label>
                <input
                  id="telefone"
                  type="tel"
                  value={formData.telefone}
                  onChange={(e) => handleInputChange('telefone', formatarTelefoneInput(e.target.value))}
                  className={`input ${formErrors.telefone ? 'input-error' : ''}`}
                  placeholder="(86) 9 9999-9999"
                  autoComplete="tel"
                  inputMode="tel"
                  disabled={submitting}
                  aria-invalid={!!formErrors.telefone}
                  aria-describedby={formErrors.telefone ? 'telefone-error' : undefined}
                  maxLength={15}
                  required
                />
                {formErrors.telefone && (
                  <p id="telefone-error" className="field-error" role="alert">{formErrors.telefone}</p>
                )}
              </div>

              {/* Embarque */}
              <div className="mb-4">
                <label htmlFor="embarque" className="label">Ponto de embarque *</label>
                <select
                  id="embarque"
                  value={formData.embarque}
                  onChange={(e) => handleInputChange('embarque', e.target.value)}
                  className={`input ${formErrors.embarque ? 'input-error' : ''}`}
                  disabled={submitting}
                  aria-invalid={!!formErrors.embarque}
                  aria-describedby={formErrors.embarque ? 'embarque-error' : undefined}
                  required
                >
                  <option value="">Selecione...</option>
                  {pontosEmbarque.map((ponto) => (
                    <option key={ponto} value={ponto}>{ponto}</option>
                  ))}
                </select>
                {pontosEmbarque.length === 0 && (
                  <p className="field-error" role="alert">Não há pontos de embarque configurados para este sentido.</p>
                )}
                {formErrors.embarque && (
                  <p id="embarque-error" className="field-error" role="alert">{formErrors.embarque}</p>
                )}
              </div>

              {/* Desembarque */}
              <div className="mb-4">
                <label htmlFor="desembarque" className="label">Ponto de desembarque (opcional)</label>
                <select
                  id="desembarque"
                  value={formData.desembarque}
                  onChange={(e) => handleInputChange('desembarque', e.target.value)}
                  className="input"
                  disabled={submitting}
                >
                  <option value="">Mesmo do embarque / Final da linha</option>
                  {viagemInfo.paradas.map((parada) => (
                    <option key={parada} value={parada}>{parada}</option>
                  ))}
                </select>
              </div>

              {/* Forma de pagamento - radio cards touch-friendly */}
              <fieldset className="mb-6">
                <legend className="label mb-3">Forma de pagamento *</legend>
                <div className="flex flex-col gap-3">
                  {(['pix_antecipado', 'no_embarque'] as FormaPagamento[]).map((forma) => (
                    <label
                      key={forma}
                      className={`relative flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all touch-target ${
                        formData.pagamentoForma === forma
                          ? 'border-primary bg-primary-light'
                          : 'border-border hover:border-border-strong'
                      }`}
                    >
                      <input
                        type="radio"
                        name="pagamentoForma"
                        value={forma}
                        checked={formData.pagamentoForma === forma}
                        onChange={() => setFormData((prev) => ({ ...prev, pagamentoForma: forma }))}
                        className="sr-only"
                        disabled={submitting}
                        required
                      />
                      {/* Custom radio indicator */}
                      <span className={`absolute inset-0 rounded-xl ${formData.pagamentoForma === forma ? 'bg-primary/10' : ''}`} aria-hidden="true" />
                      <div className="relative flex flex-col flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${formData.pagamentoForma === forma ? 'text-primary' : ''}`}>
                            {LABELS_FORMA_PAGAMENTO[forma]}
                          </span>
                          {forma === 'pix_antecipado' && (
                            <span className="badge" style={{ backgroundColor: 'var(--color-accent-light)', color: 'var(--color-accent-hover)', fontSize: '10px' }}>
                              30 min
                            </span>
                          )}
                          {forma === 'no_embarque' && (
                            <span className="badge" style={{ backgroundColor: 'var(--color-success-light)', color: 'var(--color-success-hover)', fontSize: '10px' }}>
                              10 min
                          </span>
                          )}
                        </div>
                        <div className="text-xs text-secondary mt-1">
                          {forma === 'pix_antecipado'
                            ? 'Reserva garantida por 30 min. Chave Pix enviada no WhatsApp.'
                            : 'Reserva garantida por 10 min. Pagamento no embarque.'}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* Botões de ação */}
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleBack}
                  className="btn btn-secondary btn-block btn-lg touch-target-comfortable"
                  disabled={submitting}
                >
                  ← Voltar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-block btn-lg touch-target-comfortable"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <div className="spinner" style={{width:20, height:20}} />
                      Reservando...
                    </>
                  ) : step === 'confirm' ? (
                    'Confirmar e abrir WhatsApp'
                  ) : (
                    'Continuar →'
                  )}
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      {/* Estado vazio - sem bottom sheet */}
      {!showBottomSheet && step === 'seat' && !selectedPoltrona && (
        <div className="card p-6 text-center text-secondary mt-4">
          <p className="flex items-center justify-center gap-2">
            Toque em uma poltrona
            <span
              className="legend-color legend-color--livre"
              style={{ width: 16, height: 16, display: 'inline-block', verticalAlign: 'middle' }}
            />
            {' '}livre para reservar
          </p>
        </div>
      )}

      {/* Rodapé */}
      <footer className="mt-6 pt-4 border-t text-center text-xs text-muted safe-bottom">
        <p>A.M. Marcos Frete e Turismo</p>
        <p className="mt-1">Sua reserva será confirmada pela atendente via WhatsApp</p>
      </footer>
    </div>
  );
}

export default ViagemDetail;