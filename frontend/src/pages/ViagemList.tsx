/**
 * ViagemList - Escolha do dia e da viagem.
 * Carrega as próximas viagens abertas, mostra uma faixa de dias e as saídas do dia escolhido.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, CalendarX } from 'lucide-react';
import { listarViagens } from '../lib/api';
import { Viagem } from '@reserva-poltronas/shared';
import { useToast } from '../components/Toast';
import { Carrossel } from '../components/Carrossel';

const DIA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DIA_LONGO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Dias da semana em que a van roda: segunda, quarta, quinta e sexta */
const DIAS_COM_VAN = [1, 3, 4, 5];

/** Próximas datas de operação (sem domingo, terça e sábado), a partir de hoje */
function proximosDiasDeVan(qtd: number): string[] {
  const hoje = new Date();
  const out: string[] = [];
  for (let i = 0; out.length < qtd && i < 60; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i);
    if (DIAS_COM_VAN.includes(d.getDay())) out.push(isoLocal(d));
  }
  return out;
}

function data(iso: string) {
  return new Date(iso + 'T00:00:00');
}

export function ViagemList() {
  const { error: showError } = useToast();
  const [viagens, setViagens] = useState<Viagem[]>([]);
  const [loading, setLoading] = useState(true);
  const [diaEscolhido, setDiaEscolhido] = useState<string | null>(null);

  const dias = useMemo(() => proximosDiasDeVan(12), []);
  const hoje = isoLocal(new Date());

  useEffect(() => {
    (async () => {
      try {
        const agora = new Date();
        const horaAgora = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
        // Esconde as viagens de hoje que já saíram
        const lista = (await listarViagens({ status: 'aberta' })).filter((v) => v.data > hoje || v.horario.slice(0, 5) > horaAgora);
        setViagens(lista);
        const primeiro = lista.find((v) => v.data >= hoje);
        setDiaEscolhido(primeiro ? primeiro.data : dias.find((d) => d !== hoje) ?? dias[0]);
      } catch {
        showError('Não foi possível carregar as viagens. Confira sua internet e tente de novo.');
        setDiaEscolhido(dias[0]);
      } finally {
        setLoading(false);
      }
    })();
  }, [hoje, dias, showError]);

  const porDia = useMemo(() => {
    const m = new Map<string, Viagem[]>();
    for (const v of viagens) m.set(v.data, [...(m.get(v.data) ?? []), v]);
    return m;
  }, [viagens]);

  const diasVisiveis = dias.filter((iso) => iso !== hoje || porDia.has(iso));
  const doDia = diaEscolhido ? porDia.get(diaEscolhido) ?? [] : [];

  return (
    <div className="app">
      <header className="topo">
        <div className="wrap">
          <div className="marca"><i className="marca-ponto" />A.M. Marcos Frete e Turismo</div>
          <h1 className="rota">Teresina <span className="rota-seta" aria-hidden="true">⇄</span> Paes Landim</h1>
          <p className="topo-meta">Escolha o dia e garanta sua poltrona na van.</p>
        </div>
      </header>

      <main className="wrap flex1 py20">
        <h2 className="subtitulo mb12">Quando você vai viajar?</h2>
        <Carrossel className="dias" ariaLabel="Dias" focoKey={diaEscolhido}>
          {diasVisiveis.map((iso) => {
            const tem = porDia.has(iso);
            const d = data(iso);
            return (
              <button key={iso} type="button" className={`dia ${tem ? '' : 'sem'}`}
                aria-pressed={diaEscolhido === iso}
                aria-label={`${DIA_LONGO[d.getDay()]}, ${d.getDate()}${tem ? ', tem viagem' : ', sem viagem'}`}
                onClick={() => setDiaEscolhido(iso)}>
                <small>{iso === hoje ? 'Hoje' : DIA_CURTO[d.getDay()]}</small>
                <b>{d.getDate()}</b>
                <i aria-hidden="true" />
              </button>
            );
          })}
        </Carrossel>

        <section className="mt24" aria-live="polite">
          {loading ? (
            <div className="carregando"><div className="giro" aria-label="Carregando viagens" /></div>
          ) : doDia.length === 0 ? (
            <div className="folha vazio-bloco">
              <CalendarX size={40} aria-hidden="true" />
              <p className="subtitulo">Reservas ainda não abertas</p>
              <p className="texto-2 pequeno mt8">A van sai toda semana:</p>
              <ul className="pequeno mt8 col g4" style={{ listStyle: 'none', padding: 0 }}>
                <li><b>Segunda e quinta, 05:00</b> · Paes Landim → Teresina</li>
                <li><b>Quarta e sexta, 13:00</b> · Teresina → Paes Landim</li>
              </ul>
              <p className="mini texto-3 mt12">A atendente ainda não abriu as reservas deste dia. Fale com ela pelo WhatsApp.</p>
            </div>
          ) : (
            <>
              <h2 className="subtitulo mb12">
                {DIA_LONGO[data(diaEscolhido!).getDay()]}, {diaEscolhido!.split('-').reverse().slice(0, 2).join('/')}
              </h2>
              <ul className="col g12" style={{ listStyle: 'none', padding: 0 }}>
                {doDia.map((v) => {
                  const meio = (v.modelo?.paradas ?? []).filter((p) => p !== v.modelo?.origem && p !== v.modelo?.destino);
                  return (
                    <li key={v.id}>
                      <Link to={`/viagem/${v.id}`} className="viagem" aria-label={`Saída ${v.horario.slice(0, 5)}, ${v.modelo?.origem} para ${v.modelo?.destino}. Escolher poltrona`}>
                        <span className="viagem-hora">{v.horario.slice(0, 5)}</span>
                        <span className="flex1">
                          <span className="viagem-rota" style={{ display: 'block' }}>{v.modelo?.origem} → {v.modelo?.destino}</span>
                          {meio.length > 0 && (
                            <span className="paradas">Passa por {meio.join(', ')}</span>
                          )}
                        </span>
                        <ChevronRight size={24} className="texto-3" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </main>

      <footer className="rodape">Dúvidas? Fale com a atendente pelo WhatsApp.</footer>
    </div>
  );
}

export default ViagemList;
