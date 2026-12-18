/**
 * Confirmacao - Recibo da reserva temporária, prazo restante e reenvio pelo WhatsApp.
 * Os dados chegam pelo sessionStorage gravado em ViagemDetail no momento da reserva.
 */

import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MessageCircle, Copy, Check, Clock, AlertTriangle } from 'lucide-react';
import { useToast } from '../components/Toast';

interface ReservaConfirmada {
  id: number;
  poltrona: number;
  nome: string;
  embarque: string;
  desembarque: string | null;
  pagamentoForma: string;
  expiraEm: string;
  whatsappUrl: string;
  codigoReserva: string;
  viagem?: { data: string; horario: string; origem: string; destino: string };
}

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function useAgora(ms: number) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return agora;
}

export function Confirmacao() {
  const { id } = useParams<{ id: string }>();
  const { error: showError } = useToast();
  const [reserva, setReserva] = useState<ReservaConfirmada | null>(null);
  const [lido, setLido] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const agora = useAgora(1000);

  useEffect(() => {
    const salvo = sessionStorage.getItem(`reserva_${id}`);
    if (salvo) {
      try { setReserva(JSON.parse(salvo)); } catch { /* dado inválido: mostra estado vazio */ }
    }
    setLido(true);
  }, [id]);

  async function copiarCodigo() {
    if (!reserva) return;
    try {
      await navigator.clipboard.writeText(reserva.codigoReserva);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      showError('Não deu para copiar. Anote o código à mão.');
    }
  }

  if (!lido) return <div className="carregando"><div className="giro" /></div>;

  if (!reserva) {
    return (
      <div className="app">
        <main className="wrap flex1 py20 col centro">
          <div className="folha vazio-bloco">
            <p className="subtitulo">Não encontramos esta reserva neste aparelho</p>
            <p className="texto-2 pequeno mt8">Se você já mandou a mensagem no WhatsApp, a atendente tem seus dados. Para uma nova reserva, volte ao início.</p>
            <Link to="/" className="btn btn-acao mt20">Ver viagens</Link>
          </div>
        </main>
      </div>
    );
  }

  const restanteMs = new Date(reserva.expiraEm).getTime() - agora;
  const expirada = restanteMs <= 0;
  const min = Math.max(0, Math.floor(restanteMs / 60000));
  const seg = Math.max(0, Math.floor((restanteMs % 60000) / 1000));
  const pix = reserva.pagamentoForma === 'pix_antecipado';
  const v = reserva.viagem;
  const dataViagem = v ? new Date(v.data + 'T00:00:00') : null;

  return (
    <div className="app">
      <header className="topo">
        <div className="wrap">
          <div className="marca"><i className="marca-ponto" />A.M. Marcos Frete e Turismo</div>
          <h1 className="rota">{expirada ? 'Reserva expirada' : 'Poltrona guardada'}</h1>
          <p className="topo-meta">
            {expirada ? 'O prazo acabou e a poltrona voltou a ficar livre.' : 'Falta só mandar a mensagem no WhatsApp.'}
          </p>
        </div>
      </header>

      <main className="wrap flex1 py20 col g16">
        <section className="folha" aria-label="Resumo da reserva">
          <div className="linha g16 p20">
            <div className="barra-num" style={{ width: 72, height: 72, fontSize: 36, background: expirada ? 'var(--chao-2)' : undefined, color: expirada ? 'var(--tinta-3)' : undefined }}>
              {reserva.poltrona}
            </div>
            <div className="flex1">
              <p className="mini texto-3 forte">Poltrona {reserva.poltrona}</p>
              {v && dataViagem && (
                <p className="subtitulo">{v.origem} → {v.destino}</p>
              )}
              {v && dataViagem && (
                <p className="pequeno texto-2">{DIAS[dataViagem.getDay()]}, {v.data.split('-').reverse().slice(0, 2).join('/')} · saída {v.horario.slice(0, 5)}</p>
              )}
            </div>
          </div>
          <hr className="divisor" />
          <dl className="p20 col g12 pequeno">
            <div className="linha entre g12"><dt className="texto-3">Nome</dt><dd className="forte corte">{reserva.nome}</dd></div>
            <div className="linha entre g12"><dt className="texto-3">Embarque</dt><dd className="forte">{reserva.embarque}</dd></div>
            {reserva.desembarque && <div className="linha entre g12"><dt className="texto-3">Desce em</dt><dd className="forte">{reserva.desembarque}</dd></div>}
            <div className="linha entre g12"><dt className="texto-3">Pagamento</dt><dd className="forte">{pix ? 'Pix antecipado' : 'No embarque'}</dd></div>
            <div className="linha entre g12">
              <dt className="texto-3">Código</dt>
              <dd className="linha g8">
                <span className="forte">{reserva.codigoReserva}</span>
                <button type="button" className="btn btn-fantasma btn-p" onClick={copiarCodigo} aria-label="Copiar código da reserva">
                  {copiado ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                </button>
              </dd>
            </div>
          </dl>
        </section>

        {expirada ? (
          <div className="folha p20 linha g12" role="alert" style={{ background: 'var(--perigo-claro)' }}>
            <AlertTriangle size={22} style={{ color: 'var(--perigo)', flex: 'none' }} aria-hidden="true" />
            <p className="pequeno"><b>O prazo acabou.</b> Se a atendente ainda não confirmou, a poltrona pode ter sido reservada por outra pessoa.</p>
          </div>
        ) : (
          <div className="folha p20 linha g12" role="status" style={{ background: 'var(--espera-claro)' }}>
            <Clock size={22} style={{ color: '#8a5a12', flex: 'none' }} aria-hidden="true" />
            <p className="pequeno">
              Guardada por mais <b>{min}:{String(seg).padStart(2, '0')}</b>.{' '}
              {pix ? 'A atendente vai mandar a chave Pix; pague dentro do prazo.' : 'A atendente confirma assim que receber sua mensagem.'}
            </p>
          </div>
        )}

        <a href={reserva.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-zap btn-bloco" style={{ minHeight: 54 }}>
          <MessageCircle size={20} aria-hidden="true" />
          {expirada ? 'Falar com a atendente' : 'Enviar mensagem no WhatsApp'}
        </a>
        <Link to="/" className="btn btn-borda btn-bloco">Fazer outra reserva</Link>
      </main>

      <footer className="rodape">A.M. Marcos Frete e Turismo · Teresina ⇄ Paes Landim</footer>
    </div>
  );
}

export default Confirmacao;
