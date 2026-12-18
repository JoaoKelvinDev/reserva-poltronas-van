/**
 * AdminDashboard - Quadro de viagens da atendente, agrupado por dia.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarPlus, LogOut, ChevronRight } from 'lucide-react';
import { adminListarViagens, adminGerarViagens, adminLogout } from '../../lib/api';
import { Viagem } from '@reserva-poltronas/shared';
import { useToast } from '../../components/Toast';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const STATUS: Record<string, { texto: string; classe: string }> = {
  aberta: { texto: 'Aberta', classe: 'et-livre' },
  fechada: { texto: 'Fechada', classe: 'et-bloq' },
  cancelada: { texto: 'Cancelada', classe: 'et-perigo' },
};

export function AdminDashboard() {
  const navigate = useNavigate();
  const { success: showSuccess, error: showError } = useToast();
  const [viagens, setViagens] = useState<Viagem[]>([]);
  const [loading, setLoading] = useState(true);
  const [gerando, setGerando] = useState(false);

  useEffect(() => { carregarViagens(); }, []);

  async function carregarViagens() {
    try {
      setLoading(true);
      const lista = await adminListarViagens();
      const hoje = new Intl.DateTimeFormat('en-CA').format(new Date());
      setViagens([...lista].filter((v) => v.data >= hoje).sort((a, b) => (a.data + a.horario).localeCompare(b.data + b.horario)));
    } catch (err: any) {
      showError(err.message || 'Não foi possível carregar as viagens.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGerarViagens() {
    setGerando(true);
    try {
      const r = await adminGerarViagens(4);
      showSuccess(r.criadas > 0 ? `${r.criadas} viagens criadas para as próximas 4 semanas.` : 'As próximas 4 semanas já estavam criadas.');
      await carregarViagens();
    } catch (err: any) {
      showError(err.message || 'Não foi possível criar as viagens.');
    } finally {
      setGerando(false);
    }
  }

  const porDia = useMemo(() => {
    const m = new Map<string, Viagem[]>();
    for (const v of viagens) m.set(v.data, [...(m.get(v.data) ?? []), v]);
    return [...m.entries()];
  }, [viagens]);

  return (
    <div className="app">
      <header className="topo">
        <div className="wrap-l">
          <div className="topo-linha">
            <div className="marca flex1"><i className="marca-ponto" />Painel da atendente</div>
            <button className="btn-icone" onClick={() => { adminLogout(); navigate('/admin/login'); }} aria-label="Sair do painel">
              <LogOut size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="linha entre quebra g12" style={{ alignItems: 'flex-end' }}>
            <h1 className="rota">Viagens</h1>
            <button className="btn btn-acao btn-p" onClick={handleGerarViagens} disabled={gerando}>
              {gerando ? <span className="giro p" aria-hidden="true" /> : <CalendarPlus size={18} aria-hidden="true" />}
              Criar próximas 4 semanas
            </button>
          </div>
        </div>
      </header>

      <main className="wrap-l flex1 py20">
        {loading ? (
          <div className="carregando"><div className="giro" aria-label="Carregando" /></div>
        ) : porDia.length === 0 ? (
          <div className="folha vazio-bloco">
            <p className="subtitulo">Nenhuma viagem pela frente</p>
            <p className="texto-2 pequeno mt8">Toque em “Criar próximas 4 semanas” para gerar as saídas a partir dos horários fixos.</p>
          </div>
        ) : (
          <div className="col g20">
            {porDia.map(([dia, lista]) => {
              const d = new Date(dia + 'T00:00:00');
              return (
                <section key={dia} aria-label={`${DIAS[d.getDay()]} ${dia}`}>
                  <h2 className="pequeno forte texto-2 mb8" style={{ textTransform: 'uppercase', letterSpacing: '.06em' }}>
                    {DIAS[d.getDay()]}, {dia.split('-').reverse().join('/')}
                  </h2>
                  <ul className="folha" style={{ listStyle: 'none', padding: 0, overflow: 'hidden' }}>
                    {lista.map((v) => {
                      const st = STATUS[v.status] ?? { texto: v.status, classe: 'et-bloq' };
                      return (
                        <li key={v.id} style={{ borderBottom: '1px solid var(--linha)' }}>
                          <Link to={`/admin/viagem/${v.id}`} className="linha g16 p16" style={{ minHeight: 72 }}>
                            <span className="viagem-hora" style={{ fontSize: 28, minWidth: 64 }}>{v.horario.slice(0, 5)}</span>
                            <span className="flex1 forte">{v.modelo?.origem} → {v.modelo?.destino}</span>
                            <span className={`etiqueta ${st.classe}`}>{st.texto}</span>
                            <ChevronRight size={20} className="texto-3" aria-hidden="true" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
