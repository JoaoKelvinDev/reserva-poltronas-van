/**
 * AdminViagem - Mapa da viagem com quem ocupa cada poltrona, ações por reserva,
 * bloqueios, lista imprimível para o motorista e ações da viagem.
 */

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Lock, LockOpen, Check, Banknote, X, UserX, UserCheck, Phone, Ban, RotateCcw } from 'lucide-react';
import {
  adminBuscarViagem, adminAtualizarReserva, adminBloquearPoltrona, adminLiberarBloqueio,
  adminFecharViagem, adminReabrirViagem, adminCancelarViagem, adminListarPassageiros,
} from '../../lib/api';
import { SeatMap } from '../../components/SeatMap';
import { PoltronaComStatus, Viagem } from '@reserva-poltronas/shared';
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

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const ST_RESERVA: Record<string, { texto: string; classe: string }> = {
  em_reserva: { texto: 'Aguardando', classe: 'et-espera' },
  confirmada: { texto: 'Confirmada', classe: 'et-ok' },
  bloqueada: { texto: 'Bloqueada', classe: 'et-bloq' },
  cancelada: { texto: 'Cancelada', classe: 'et-perigo' },
  expirada: { texto: 'Expirada', classe: 'et-bloq' },
};

function formatTelefone(tel: string): string {
  return tel.replace(/^55/, '').replace(/(\d{2})(\d)(\d{4})(\d{4})/, '($1) $2 $3-$4');
}

function EtiquetaReserva({ status }: { status: string }) {
  const st = ST_RESERVA[status] ?? { texto: status, classe: 'et-bloq' };
  return <span className={`etiqueta ${st.classe}`}>{st.texto}</span>;
}

function EtiquetaPagamento({ r }: { r: ReservaAdmin }) {
  return r.pagamentoStatus === 'pago'
    ? <span className="etiqueta et-pago">Pago</span>
    : <span className="etiqueta et-bloq">{r.pagamentoForma === 'pix_antecipado' ? 'Pix pendente' : 'Paga no embarque'}</span>;
}

export function AdminViagem() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success: showSuccess, error: showError } = useToast();

  const [viagem, setViagem] = useState<(Viagem & { poltronas: PoltronaComStatus[] }) | null>(null);
  const [passageiros, setPassageiros] = useState<ReservaAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [gavetaAberta, setGavetaAberta] = useState(false);
  const [motivoBloqueio, setMotivoBloqueio] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const viagemId = Number(id);

  useEffect(() => { carregarViagem(); }, [viagemId]);

  // Tempo real: recarrega em silêncio a cada 10s, exceto com uma ação em andamento
  const pausaRef = useRef(false);
  pausaRef.current = gavetaAberta || ocupado || motivoBloqueio.length > 0;
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden && !pausaRef.current) carregarViagem(true);
    }, 10000);
    return () => clearInterval(t);
  }, [viagemId]);

  async function carregarViagem(silencioso = false) {
    try {
      if (!silencioso) setLoading(true);
      const [v, lista] = await Promise.all([adminBuscarViagem(viagemId), adminListarPassageiros(viagemId)]);
      setViagem(v);
      setPassageiros(lista.passageiros.map((p) => ({
        id: p.reservaId, poltrona: p.poltrona, nome: p.nome, telefone: p.telefone, embarque: p.embarque,
        desembarque: p.desembarque, status: p.status, pagamentoForma: p.pagamentoForma,
        pagamentoStatus: p.pagamentoStatus, compareceu: p.compareceu,
      })));
    } catch (err: any) {
      if (silencioso) return;
      showError(err.message || 'Não foi possível carregar a viagem.');
      navigate('/admin');
    } finally {
      if (!silencioso) setLoading(false);
    }
  }

  async function executar(acao: () => Promise<unknown>, msg: string, fechar = true) {
    setOcupado(true);
    try {
      await acao();
      showSuccess(msg);
      if (fechar) fecharSelecao();
      await carregarViagem(true);
    } catch (err: any) {
      showError(err.message || 'A ação não foi concluída. Tente de novo.');
    } finally {
      setOcupado(false);
    }
  }

  const confirmar = (r: ReservaAdmin) => executar(() => adminAtualizarReserva(r.id, { status: 'confirmada' }), `Poltrona ${r.poltrona} confirmada.`);
  const marcarPago = (r: ReservaAdmin) => executar(() => adminAtualizarReserva(r.id, { pagamentoStatus: 'pago' }), `Pagamento da poltrona ${r.poltrona} registrado.`);
  const marcarPresenca = (r: ReservaAdmin, compareceu: boolean) =>
    executar(() => adminAtualizarReserva(r.id, { compareceu }), compareceu ? `${r.nome.split(' ')[0]} embarcou.` : `${r.nome.split(' ')[0]} marcado como falta.`);
  const cancelarReserva = (r: ReservaAdmin) => {
    if (!window.confirm(`Cancelar a reserva de ${r.nome}? A poltrona ${r.poltrona} fica livre.`)) return;
    executar(() => adminAtualizarReserva(r.id, { status: 'cancelada' }), `Reserva da poltrona ${r.poltrona} cancelada.`);
  };
  const bloquear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selecionada || motivoBloqueio.trim().length < 3) return;
    const n = selecionada;
    executar(() => adminBloquearPoltrona(viagemId, { poltrona: n, motivo: motivoBloqueio.trim() }), `Poltrona ${n} bloqueada.`)
      .then(() => setMotivoBloqueio(''));
  };
  const liberar = (n: number) => executar(() => adminLiberarBloqueio(viagemId, n), `Poltrona ${n} liberada.`);

  const fecharViagem = () => window.confirm('Fechar a viagem para novas reservas?') && executar(() => adminFecharViagem(viagemId), 'Viagem fechada para reservas.', false);
  const reabrirViagem = () => executar(() => adminReabrirViagem(viagemId), 'Viagem aberta para reservas.', false);
  async function cancelarViagem() {
    if (!window.confirm('Cancelar esta viagem? Todas as reservas serão canceladas.')) return;
    if (!window.confirm('Tem certeza? Isso não pode ser desfeito.')) return;
    try {
      await adminCancelarViagem(viagemId);
      showSuccess('Viagem cancelada.');
      navigate('/admin');
    } catch (err: any) {
      showError(err.message || 'Não foi possível cancelar a viagem.');
    }
  }

  function selecionar(n: number) {
    setSelecionada(n);
    setMotivoBloqueio('');
    if (window.matchMedia('(max-width: 959px)').matches) setGavetaAberta(true);
  }
  function fecharSelecao() {
    setSelecionada(null);
    setGavetaAberta(false);
  }

  useEffect(() => {
    if (!gavetaAberta) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && fecharSelecao();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gavetaAberta]);

  if (loading) return <div className="carregando"><div className="giro" aria-label="Carregando" /></div>;
  if (!viagem) return null;

  const d = new Date(viagem.data + 'T00:00:00');
  const poltronaSel = selecionada ? viagem.poltronas.find((p) => p.numero === selecionada) ?? null : null;
  const reservaSel = selecionada ? passageiros.find((p) => p.poltrona === selecionada && ['em_reserva', 'confirmada'].includes(p.status)) ?? null : null;
  const ativos = passageiros.filter((p) => ['em_reserva', 'confirmada'].includes(p.status)).sort((a, b) => a.poltrona - b.poltrona);
  const conta = (s: string) => viagem.poltronas.filter((p) => p.status === s).length;

  const painelSelecao = (
    <PainelPoltrona
      numero={selecionada}
      poltrona={poltronaSel}
      reserva={reservaSel}
      ocupado={ocupado}
      motivo={motivoBloqueio}
      setMotivo={setMotivoBloqueio}
      onBloquear={bloquear}
      onLiberar={liberar}
      onConfirmar={confirmar}
      onPago={marcarPago}
      onPresenca={marcarPresenca}
      onCancelar={cancelarReserva}
      onFechar={fecharSelecao}
    />
  );

  return (
    <div className="app">
      <header className="topo nao-imprimir">
        <div className="wrap-l">
          <div className="topo-linha">
            <button className="btn-icone" onClick={() => navigate('/admin')} aria-label="Voltar para as viagens">
              <ArrowLeft size={22} aria-hidden="true" />
            </button>
            <div className="marca flex1"><i className="marca-ponto" />Painel da atendente</div>
            <span className="ao-vivo"><i />ao vivo</span>
          </div>
          <div className="linha entre quebra g12" style={{ alignItems: 'flex-end' }}>
            <div>
              <h1 className="rota">{viagem.modelo?.origem} <span className="rota-seta">→</span> {viagem.modelo?.destino}</h1>
              <div className="topo-meta">
                <span><b>{DIAS[d.getDay()]}, {viagem.data.split('-').reverse().join('/')}</b></span>
                <span>saída <b>{viagem.horario.slice(0, 5)}</b></span>
                <span className={`etiqueta ${viagem.status === 'aberta' ? 'et-livre' : viagem.status === 'cancelada' ? 'et-perigo' : 'et-bloq'}`}>
                  {viagem.status === 'aberta' ? 'Aceitando reservas' : viagem.status === 'fechada' ? 'Fechada' : 'Cancelada'}
                </span>
              </div>
            </div>
            <div className="linha g8 quebra">
              <button className="btn btn-borda btn-p" onClick={() => window.print()}><Printer size={18} aria-hidden="true" />Lista do motorista</button>
              {viagem.status === 'aberta' && <button className="btn btn-borda btn-p" onClick={fecharViagem}><Lock size={18} aria-hidden="true" />Fechar reservas</button>}
              {viagem.status === 'fechada' && <button className="btn btn-borda btn-p" onClick={reabrirViagem}><RotateCcw size={18} aria-hidden="true" />Reabrir</button>}
              {viagem.status !== 'cancelada' && <button className="btn btn-perigo btn-p" onClick={cancelarViagem}><Ban size={18} aria-hidden="true" />Cancelar viagem</button>}
            </div>
          </div>
          <div className="contagem" role="list" aria-label="Situação das poltronas">
            <div role="listitem"><b>{conta('livre')}</b><span>livres</span></div>
            <div role="listitem"><b>{conta('em_reserva')}</b><span>aguardando</span></div>
            <div role="listitem"><b>{conta('confirmada')}</b><span>confirmadas</span></div>
            <div role="listitem"><b>{conta('bloqueada')}</b><span>bloqueadas</span></div>
          </div>
        </div>
      </header>

      <main className="wrap-l flex1 py20 painel-grade">
        <section className="painel-mapa nao-imprimir" aria-label="Mapa da van">
          <SeatMap poltronas={viagem.poltronas} onSelect={selecionar} selectedPoltrona={selecionada} disabled={ocupado} showNames />
        </section>

        <div className="col g16">
          <div className="so-desktop nao-imprimir">{painelSelecao}</div>

          <section className="folha" aria-labelledby="lista-titulo" style={{ overflow: 'hidden' }}>
            <div className="so-impressao p16">
              <p className="forte">A.M. Marcos Frete e Turismo · Lista de passageiros</p>
              <p className="pequeno">{viagem.modelo?.origem} → {viagem.modelo?.destino} · {DIAS[d.getDay()]}, {viagem.data.split('-').reverse().join('/')} · saída {viagem.horario.slice(0, 5)}</p>
            </div>
            <div className="linha entre p16 nao-imprimir" style={{ borderBottom: '1px solid var(--linha)' }}>
              <h2 id="lista-titulo" className="subtitulo">Passageiros</h2>
              <span className="pequeno texto-3">{ativos.length} de {viagem.poltronas.length}</span>
            </div>
            {ativos.length === 0 ? (
              <p className="p20 texto-2 pequeno">Ninguém reservou ainda. As reservas aparecem aqui sozinhas.</p>
            ) : (
              <>
                <table className="tabela so-desktop">
                  <thead>
                    <tr><th>Pol.</th><th>Passageiro</th><th>Embarque</th><th>Situação</th><th>Pagamento</th></tr>
                  </thead>
                  <tbody>
                    {ativos.map((r) => (
                      <tr key={r.id} aria-selected={selecionada === r.poltrona} onClick={() => selecionar(r.poltrona)}>
                        <td><span className="num-tab">{r.poltrona}</span></td>
                        <td><b>{r.nome}</b><div className="mini texto-3">{formatTelefone(r.telefone)}</div></td>
                        <td>{r.embarque}{r.desembarque && <div className="mini texto-3">desce em {r.desembarque}</div>}</td>
                        <td><EtiquetaReserva status={r.status} />{r.compareceu === false && <div className="mini" style={{ color: 'var(--perigo)', marginTop: 4 }}>Faltou</div>}</td>
                        <td><EtiquetaPagamento r={r} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="so-celular nao-imprimir" style={{ listStyle: 'none', padding: 0 }}>
                  {ativos.map((r) => (
                    <li key={r.id}>
                      <button type="button" className="cartao-pass" style={{ width: '100%', background: 'none', border: 0, textAlign: 'left' }} onClick={() => selecionar(r.poltrona)}>
                        <span className="num-tab">{r.poltrona}</span>
                        <span className="flex1">
                          <b className="corte" style={{ display: 'block' }}>{r.nome}</b>
                          <span className="mini texto-3">{r.embarque}</span>
                        </span>
                        <span className="col g4" style={{ alignItems: 'flex-end' }}>
                          <EtiquetaReserva status={r.status} />
                          {r.pagamentoStatus === 'pago' && <span className="etiqueta et-pago">Pago</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </main>

      {gavetaAberta && selecionada && (
        <>
          <div className="veu" onClick={fecharSelecao} aria-hidden="true" />
          <div className="gaveta" role="dialog" aria-modal="true" aria-label={`Poltrona ${selecionada}`}>
            <div className="gaveta-alca" aria-hidden="true" />
            <div className="p16">{painelSelecao}</div>
          </div>
        </>
      )}
    </div>
  );
}

interface PainelProps {
  numero: number | null;
  poltrona: PoltronaComStatus | null;
  reserva: ReservaAdmin | null;
  ocupado: boolean;
  motivo: string;
  setMotivo: (v: string) => void;
  onBloquear: (e: React.FormEvent) => void;
  onLiberar: (n: number) => void;
  onConfirmar: (r: ReservaAdmin) => void;
  onPago: (r: ReservaAdmin) => void;
  onPresenca: (r: ReservaAdmin, compareceu: boolean) => void;
  onCancelar: (r: ReservaAdmin) => void;
  onFechar: () => void;
}

function PainelPoltrona({ numero, poltrona, reserva, ocupado, motivo, setMotivo, onBloquear, onLiberar, onConfirmar, onPago, onPresenca, onCancelar, onFechar }: PainelProps) {
  if (!numero || !poltrona) {
    return (
      <div className="folha p20">
        <p className="subtitulo">Toque numa poltrona</p>
        <p className="pequeno texto-2 mt4">Veja quem está nela, confirme, registre o pagamento ou bloqueie uma poltrona livre.</p>
      </div>
    );
  }

  const cabecalho = (sub: React.ReactNode) => (
    <div className="linha g12 mb16">
      <div className="barra-num" aria-hidden="true">{numero}</div>
      <div className="flex1">
        <p className="titulo">Poltrona {numero}</p>
        <div className="mt4">{sub}</div>
      </div>
      <button type="button" className="btn btn-fantasma btn-p" onClick={onFechar} aria-label="Fechar"><X size={20} aria-hidden="true" /></button>
    </div>
  );

  if (poltrona.status === 'livre') {
    return (
      <form className="folha p20" onSubmit={onBloquear}>
        {cabecalho(<span className="etiqueta et-livre">Livre</span>)}
        <div className="campo">
          <label htmlFor="motivo" className="rotulo">Bloquear esta poltrona</label>
          <input id="motivo" className="entrada" value={motivo} onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: reservada por telefone para Maria" maxLength={200} disabled={ocupado} />
        </div>
        <button type="submit" className="btn btn-escuro btn-bloco mt12" disabled={ocupado || motivo.trim().length < 3}>
          <Lock size={18} aria-hidden="true" />Bloquear poltrona {numero}
        </button>
      </form>
    );
  }

  if (poltrona.status === 'bloqueada' && !reserva) {
    return (
      <div className="folha p20">
        {cabecalho(<span className="etiqueta et-bloq">Bloqueada</span>)}
        <p className="pequeno texto-2">Ninguém consegue reservar esta poltrona pelo link enquanto ela estiver bloqueada.</p>
        <button type="button" className="btn btn-borda btn-bloco mt16" onClick={() => onLiberar(numero)} disabled={ocupado}>
          <LockOpen size={18} aria-hidden="true" />Liberar poltrona {numero}
        </button>
      </div>
    );
  }

  if (!reserva) {
    return <div className="folha p20">{cabecalho(<span className="etiqueta et-bloq">Sem dados da reserva</span>)}</div>;
  }

  const zap = `https://wa.me/${reserva.telefone}`;
  return (
    <div className="folha p20">
      {cabecalho(<div className="linha g8 quebra"><EtiquetaReserva status={reserva.status} /><EtiquetaPagamento r={reserva} /></div>)}
      <dl className="col g8 pequeno">
        <div className="linha entre g12"><dt className="texto-3">Passageiro</dt><dd className="forte">{reserva.nome}</dd></div>
        <div className="linha entre g12"><dt className="texto-3">WhatsApp</dt><dd><a className="forte linha g4" href={zap} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--livre)' }}><Phone size={15} aria-hidden="true" />{formatTelefone(reserva.telefone)}</a></dd></div>
        <div className="linha entre g12"><dt className="texto-3">Embarque</dt><dd className="forte">{reserva.embarque}</dd></div>
        {reserva.desembarque && <div className="linha entre g12"><dt className="texto-3">Desce em</dt><dd className="forte">{reserva.desembarque}</dd></div>}
        <div className="linha entre g12"><dt className="texto-3">Pagamento</dt><dd className="forte">{reserva.pagamentoForma === 'pix_antecipado' ? 'Pix antecipado' : 'No embarque'}</dd></div>
      </dl>

      <div className="col g8 mt16">
        {reserva.status === 'em_reserva' && (
          <button className="btn btn-acao btn-bloco" onClick={() => onConfirmar(reserva)} disabled={ocupado}><Check size={18} aria-hidden="true" />Confirmar reserva</button>
        )}
        {reserva.pagamentoStatus !== 'pago' && (
          <button className="btn btn-borda btn-bloco" onClick={() => onPago(reserva)} disabled={ocupado}><Banknote size={18} aria-hidden="true" />Marcar como pago</button>
        )}
        {reserva.status === 'confirmada' && (
          <div className="linha g8">
            <button className="btn btn-borda flex1" onClick={() => onPresenca(reserva, true)} disabled={ocupado} aria-pressed={reserva.compareceu === true}>
              <UserCheck size={18} aria-hidden="true" />Embarcou
            </button>
            <button className="btn btn-borda flex1" onClick={() => onPresenca(reserva, false)} disabled={ocupado} aria-pressed={reserva.compareceu === false}>
              <UserX size={18} aria-hidden="true" />Faltou
            </button>
          </div>
        )}
        <button className="btn btn-perigo btn-bloco" onClick={() => onCancelar(reserva)} disabled={ocupado}><X size={18} aria-hidden="true" />Cancelar reserva</button>
      </div>
    </div>
  );
}

export default AdminViagem;
