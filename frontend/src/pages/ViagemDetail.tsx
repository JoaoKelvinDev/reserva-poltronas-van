/**
 * ViagemDetail - Mapa de poltronas da viagem e formulário de reserva.
 * Fluxo: tocar numa poltrona livre → barra inferior com a escolha → gaveta com os dados
 * → reserva registrada e WhatsApp aberto com a mensagem pronta.
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, X } from 'lucide-react';
import { buscarPoltronasViagem, criarReserva } from '../lib/api';
import { SeatMap } from '../components/SeatMap';
import { PoltronaComStatus, FormaPagamento, DIAS_SEMANA_LABELS, listarPontosEmbarque, desembarqueFinal } from '@reserva-poltronas/shared';
import { useToast } from '../components/Toast';

function formatDataBR(dataISO: string): string {
  return dataISO.split('-').reverse().slice(0, 2).join('/');
}

function getDiaSemanaLabel(dataISO: string): string {
  const data = new Date(dataISO + 'T00:00:00');
  return DIAS_SEMANA_LABELS[data.getDay() as keyof typeof DIAS_SEMANA_LABELS];
}

interface FormData {
  nome: string;
  telefone: string;
  embarque: string;
  desembarque: string;
  pagamentoForma: FormaPagamento;
}

const INITIAL_FORM: FormData = { nome: '', telefone: '', embarque: '', desembarque: '', pagamentoForma: 'no_embarque' };

const PAGAMENTOS: { forma: FormaPagamento; titulo: string; detalhe: string }[] = [
  { forma: 'no_embarque', titulo: 'Pagar no embarque', detalhe: 'A poltrona fica guardada por 10 minutos até a atendente confirmar no WhatsApp.' },
  { forma: 'pix_antecipado', titulo: 'Pix antecipado', detalhe: 'A atendente manda a chave Pix. A poltrona fica guardada por 30 minutos até o pagamento.' },
];

export function ViagemDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success: showSuccess, error: showError, info: showInfo } = useToast();

  const [poltronas, setPoltronas] = useState<PoltronaComStatus[]>([]);
  const [viagemInfo, setViagemInfo] = useState<{
    viagemId: number; data: string; horario: string; origem: string; destino: string; paradas: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPoltrona, setSelectedPoltrona] = useState<number | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Partial<FormData>>({});
  const [submitting, setSubmitting] = useState(false);

  const viagemId = Number(id);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);
        const data = await buscarPoltronasViagem(viagemId);
        setViagemInfo(data);
        setPoltronas(data.poltronas);
      } catch (err: any) {
        showError(err.message || 'Não foi possível abrir esta viagem.');
        navigate('/');
      } finally {
        setLoading(false);
      }
    }
    carregar();
  }, [viagemId, navigate, showError]);

  // Tempo real: atualiza o mapa a cada 7s, pausando com a aba oculta ou durante o envio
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

  // Se a poltrona escolhida foi ocupada por outra pessoa, desfaz a escolha e avisa
  useEffect(() => {
    if (selectedPoltrona && !poltronas.find((p) => p.numero === selectedPoltrona && p.status === 'livre')) {
      setSelectedPoltrona(null);
      setFormAberto(false);
      showInfo(`A poltrona ${selectedPoltrona} acabou de ser reservada por outra pessoa. Escolha outra.`);
    }
  }, [poltronas, selectedPoltrona, showInfo]);

  useEffect(() => {
    if (formAberto) setTimeout(() => firstInputRef.current?.focus(), 320);
  }, [formAberto]);

  useEffect(() => {
    if (!formAberto) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !submittingRef.current) setFormAberto(false); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [formAberto]);

  const pontosEmbarque = viagemInfo ? listarPontosEmbarque(viagemInfo.origem, viagemInfo.destino) : [];

  const handleInputChange = useCallback((field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }, []);

  const validateForm = useCallback((): boolean => {
    const errors: Partial<FormData> = {};
    if (formData.nome.trim().length < 2) errors.nome = 'Escreva seu nome completo.';
    const tel = formData.telefone.replace(/\D/g, '');
    if (!/^\d{2}9\d{8}$/.test(tel)) errors.telefone = 'Confira o número: DDD + 9 + 8 dígitos. Ex.: (86) 9 9999-9999';
    if (!pontosEmbarque.includes(formData.embarque)) errors.embarque = 'Escolha onde você vai embarcar.';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData, pontosEmbarque]);

  const formatarTelefoneInput = (value: string): string => {
    const n = value.replace(/\D/g, '').slice(0, 11);
    if (n.length <= 2) return n;
    if (n.length <= 3) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
    if (n.length <= 7) return `(${n.slice(0, 2)}) ${n.slice(2, 3)} ${n.slice(3)}`;
    return `(${n.slice(0, 2)}) ${n.slice(2, 3)} ${n.slice(3, 7)}-${n.slice(7)}`;
  };

  const handlePoltronaSelect = useCallback((numero: number) => {
    const poltrona = poltronas.find((p) => p.numero === numero);
    if (!poltrona || poltrona.status !== 'livre') return;
    setSelectedPoltrona((atual) => (atual === numero ? null : numero));
  }, [poltronas]);

  const abrirFormulario = () => {
    if (!selectedPoltrona) return;
    setFormData((prev) => ({ ...prev, embarque: prev.embarque || pontosEmbarque[0] || '' }));
    setFormErrors({});
    setFormAberto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !selectedPoltrona || !viagemInfo) return;

    setSubmitting(true);
    try {
      // O backend espera 55 + DDD + número
      const telefone = '55' + formData.telefone.replace(/\D/g, '');
      const reserva = await criarReserva(viagemId, {
        poltrona: selectedPoltrona,
        nome: formData.nome.trim(),
        telefone,
        embarque: formData.embarque.trim(),
        desembarque: formData.desembarque.trim() || undefined,
        pagamentoForma: formData.pagamentoForma,
      });

      sessionStorage.setItem(`reserva_${reserva.id}`, JSON.stringify({
        ...reserva,
        viagem: { data: viagemInfo.data, horario: viagemInfo.horario, origem: viagemInfo.origem, destino: viagemInfo.destino },
      }));
      showSuccess('Poltrona garantida! Abrindo o WhatsApp…');
      window.open(reserva.whatsappUrl, '_blank');
      navigate(`/confirmacao/${reserva.id}`);
    } catch (err: any) {
      if (err.status === 409) {
        showError(`A poltrona ${selectedPoltrona} acabou de ser ocupada. Escolha outra.`);
        const data = await buscarPoltronasViagem(viagemId);
        setSelectedPoltrona(null);
        setFormAberto(false);
        setPoltronas(data.poltronas);
      } else {
        showError(err.message || 'Não foi possível reservar agora. Tente de novo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="carregando"><div className="giro" aria-label="Carregando o mapa da van" /></div>;
  }
  if (!viagemInfo) return null;

  const livres = poltronas.filter((p) => p.status === 'livre').length;
  const paradasMeio = viagemInfo.paradas.filter((p) => p !== viagemInfo.origem && p !== viagemInfo.destino);

  return (
    <div className="app">
      <header className="topo">
        <div className="wrap">
          <div className="topo-linha">
            <button className="btn-icone" onClick={() => navigate('/')} aria-label="Voltar para as viagens">
              <ArrowLeft size={22} aria-hidden="true" />
            </button>
            <div className="marca flex1"><i className="marca-ponto" />A.M. Marcos Frete e Turismo</div>
            <span className="ao-vivo" title="O mapa se atualiza sozinho"><i />ao vivo</span>
          </div>
          <h1 className="rota">
            {viagemInfo.origem} <span className="rota-seta" aria-label="para">→</span> {viagemInfo.destino}
          </h1>
          <div className="topo-meta">
            <span><b>{getDiaSemanaLabel(viagemInfo.data)}, {formatDataBR(viagemInfo.data)}</b></span>
            <span>saída <b>{viagemInfo.horario.slice(0, 5)}</b></span>
            <span><b>{livres}</b> de {poltronas.length} livres</span>
          </div>
          {paradasMeio.length > 0 && (
            <p className="mini mt8" style={{ color: '#bdb5a9' }}>Passa por {paradasMeio.join(', ')}</p>
          )}
        </div>
      </header>

      <main className="wrap flex1 py20">
        <h2 className="sr-only">Escolha a poltrona</h2>
        {livres === 0 ? (
          <div className="folha vazio-bloco mb16">
            <p className="subtitulo">Esta viagem está lotada</p>
            <p className="texto-2 pequeno mt4">Volte e escolha outro dia, ou fale com a atendente pelo WhatsApp.</p>
          </div>
        ) : (
          <p className="tc texto-2 pequeno mb16">Toque numa poltrona com bolinha verde. A frente da van fica embaixo.</p>
        )}
        <SeatMap
          poltronas={poltronas}
          onSelect={handlePoltronaSelect}
          selectedPoltrona={selectedPoltrona}
          disabled={submitting}
        />
      </main>

      <div className="barra" role="region" aria-label="Sua escolha" aria-live="polite">
        <div className="wrap barra-conteudo">
          <div className={`barra-num ${selectedPoltrona ? '' : 'vazio'}`} aria-hidden="true">{selectedPoltrona ?? '–'}</div>
          <div className="flex1">
            {selectedPoltrona ? (
              <>
                <p className="forte">Poltrona {selectedPoltrona}</p>
                <p className="mini texto-3">Toque de novo nela para desmarcar</p>
              </>
            ) : (
              <>
                <p className="forte">Nenhuma poltrona escolhida</p>
                <p className="mini texto-3">{livres} livres nesta viagem</p>
              </>
            )}
          </div>
          <button className="btn btn-acao" onClick={abrirFormulario} disabled={!selectedPoltrona}>
            Continuar
          </button>
        </div>
      </div>

      {formAberto && selectedPoltrona && (
        <>
          <div className="veu" onClick={() => !submitting && setFormAberto(false)} aria-hidden="true" />
          <div className="gaveta" role="dialog" aria-modal="true" aria-labelledby="form-titulo">
            <div className="gaveta-alca" aria-hidden="true" />
            <form onSubmit={handleSubmit} noValidate className="p20 col g16">
              <div className="linha entre g12">
                <div className="linha g12">
                  <div className="barra-num" aria-hidden="true">{selectedPoltrona}</div>
                  <div>
                    <h2 id="form-titulo" className="titulo">Seus dados</h2>
                    <p className="mini texto-3">Poltrona {selectedPoltrona} · {getDiaSemanaLabel(viagemInfo.data)} {formatDataBR(viagemInfo.data)}, {viagemInfo.horario.slice(0, 5)}</p>
                  </div>
                </div>
                <button type="button" className="btn btn-fantasma btn-p" onClick={() => setFormAberto(false)} disabled={submitting} aria-label="Fechar e voltar ao mapa">
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <div className="campo">
                <label htmlFor="nome" className="rotulo">Nome completo</label>
                <input ref={firstInputRef} id="nome" className="entrada" value={formData.nome}
                  onChange={(e) => handleInputChange('nome', e.target.value)}
                  autoComplete="name" autoCapitalize="words" disabled={submitting}
                  aria-invalid={!!formErrors.nome} aria-describedby={formErrors.nome ? 'nome-erro' : undefined} />
                {formErrors.nome && <p id="nome-erro" className="erro-campo">{formErrors.nome}</p>}
              </div>

              <div className="campo">
                <label htmlFor="telefone" className="rotulo">WhatsApp</label>
                <input id="telefone" type="tel" inputMode="tel" className="entrada" value={formData.telefone}
                  onChange={(e) => handleInputChange('telefone', formatarTelefoneInput(e.target.value))}
                  placeholder="(86) 9 9999-9999" autoComplete="tel-national" maxLength={16} disabled={submitting}
                  aria-invalid={!!formErrors.telefone} aria-describedby={formErrors.telefone ? 'tel-erro' : undefined} />
                {formErrors.telefone && <p id="tel-erro" className="erro-campo">{formErrors.telefone}</p>}
              </div>

              <div className="campo">
                <label htmlFor="embarque" className="rotulo">Onde você embarca</label>
                <select id="embarque" className="entrada" value={formData.embarque}
                  onChange={(e) => handleInputChange('embarque', e.target.value)} disabled={submitting}
                  aria-invalid={!!formErrors.embarque} aria-describedby={formErrors.embarque ? 'emb-erro' : undefined}>
                  {pontosEmbarque.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                {formErrors.embarque && <p id="emb-erro" className="erro-campo">{formErrors.embarque}</p>}
              </div>

              <div className="campo">
                <label htmlFor="desembarque" className="rotulo">Onde você desce <small>(opcional)</small></label>
                <select id="desembarque" className="entrada" value={formData.desembarque}
                  onChange={(e) => handleInputChange('desembarque', e.target.value)} disabled={submitting}>
                  <option value="">No destino final ({desembarqueFinal(viagemInfo.origem, viagemInfo.destino) ?? viagemInfo.destino})</option>
                  {viagemInfo.paradas.filter((p) => p !== viagemInfo.destino).map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <fieldset className="col g8" style={{ border: 0, padding: 0 }}>
                <legend className="rotulo mb8">Como vai pagar</legend>
                {PAGAMENTOS.map(({ forma, titulo, detalhe }) => (
                  <label key={forma} className="opcao">
                    <input type="radio" name="pagamento" value={forma} className="sr-only"
                      checked={formData.pagamentoForma === forma}
                      onChange={() => setFormData((prev) => ({ ...prev, pagamentoForma: forma }))}
                      disabled={submitting} />
                    <span className="opcao-marca" aria-hidden="true" />
                    <span>
                      <span className="forte">{titulo}</span>
                      <span className="mini texto-2" style={{ display: 'block', marginTop: 2 }}>{detalhe}</span>
                    </span>
                  </label>
                ))}
              </fieldset>

              <button type="submit" className="btn btn-acao btn-bloco" disabled={submitting} style={{ minHeight: 54 }}>
                {submitting ? <><span className="giro p" aria-hidden="true" />Reservando…</> : `Reservar poltrona ${selectedPoltrona}`}
              </button>
              <p className="mini texto-3 tc">Depois de reservar, o WhatsApp abre com a mensagem pronta. É só tocar em enviar.</p>
            </form>
          </div>
        </>
      )}
    </div>
  );
}

export default ViagemDetail;
