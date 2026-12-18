/**
 * SeatMap - Mapa de poltronas sobre a foto da van (vista de cima, frente embaixo).
 *
 * As poltronas vêm do banco (número, fileira, coluna). A posição de cada número
 * sobre a foto fica em POSICAO_NA_FOTO, medida na própria imagem; se o banco
 * trouxer um número que a foto não tem, ele é posicionado pela fileira/coluna.
 * Status nunca depende só de cor: hachura, ícone e texto acessível.
 */

import { Check, Lock, User } from 'lucide-react';
import { PoltronaComStatus } from '@reserva-poltronas/shared';
import vanFoto from '../assets/van.webp';

/** Centro de cada poltrona na foto, em % da largura e da altura da imagem. */
const POSICAO_NA_FOTO: Record<number, { x: number; y: number }> = {
  12: { x: 25.6, y: 8.4 }, 13: { x: 43.9, y: 8.6 }, 14: { x: 60.9, y: 8.5 }, 15: { x: 76.6, y: 8.9 },
  9: { x: 25.9, y: 22.6 }, 10: { x: 57.8, y: 23.1 }, 11: { x: 75.2, y: 22.9 },
  6: { x: 28.1, y: 35.8 }, 7: { x: 57.2, y: 36.8 }, 8: { x: 73.7, y: 36.2 },
  3: { x: 40.5, y: 50.6 }, 4: { x: 57.6, y: 50.1 }, 5: { x: 76.2, y: 50.1 },
  1: { x: 25.0, y: 63.7 }, 2: { x: 44.9, y: 63.7 },
};

const ROTULO_STATUS: Record<PoltronaComStatus['status'], string> = {
  livre: 'livre',
  em_reserva: 'em reserva, aguardando confirmação',
  confirmada: 'ocupada',
  bloqueada: 'bloqueada',
};

function posicaoFallback(p: PoltronaComStatus) {
  // Fileira 1 = frente (embaixo na foto); 5 fileiras entre 64% e 8% da altura
  const y = 63.7 - (p.fileira - 1) * 13.8;
  const x = 25 + (p.coluna - 1) * 17;
  return { x, y };
}

interface SeatMapProps {
  poltronas: PoltronaComStatus[];
  onSelect: (numero: number) => void;
  selectedPoltrona: number | null;
  disabled?: boolean;
  /** Painel: mostra o primeiro nome do passageiro e deixa toda poltrona clicável */
  showNames?: boolean;
  showLegend?: boolean;
  /** Mantido por compatibilidade; a foto é sempre usada */
  showPhoto?: boolean;
}

export function SeatMap({ poltronas, onSelect, selectedPoltrona, disabled = false, showNames = false, showLegend = true }: SeatMapProps) {
  const modoPainel = showNames;

  return (
    <div>
      {showLegend && (
        <div className="legenda mb16" aria-hidden="true">
          <span><i className="amostra livre" />Livre</span>
          <span><i className="amostra em_reserva" />Em reserva</span>
          <span><i className="amostra confirmada" />Ocupada</span>
          <span><i className="amostra bloqueada" />Bloqueada</span>
          {!modoPainel && <span><i className="amostra selecionada" />Sua escolha</span>}
        </div>
      )}
      <div className="van" role="group" aria-label="Mapa das poltronas da van. Frente embaixo, fundo em cima.">
        <img className="van-foto" src={vanFoto} alt="" width={657} height={1408} draggable={false} />
        <span className="van-rotulo" style={{ top: '0.9%', color: '#ece7df' }} aria-hidden="true">Fundo da van</span>
        {poltronas.map((p) => {
          const pos = POSICAO_NA_FOTO[p.numero] ?? posicaoFallback(p);
          const selecionada = selectedPoltrona === p.numero;
          const clicavel = modoPainel ? !disabled : !disabled && p.status === 'livre';
          const classe = ['poltrona', p.status, selecionada ? 'selecionada' : '', modoPainel ? 'admin-clicavel' : ''].join(' ');
          const primeiroNome = p.passageiroNome?.split(' ')[0];
          return (
            <button
              key={p.numero}
              type="button"
              className={classe}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onClick={() => clicavel && onSelect(p.numero)}
              disabled={!clicavel}
              aria-pressed={selecionada}
              aria-label={`Poltrona ${p.numero}, ${selecionada ? 'escolhida' : ROTULO_STATUS[p.status]}${modoPainel && p.passageiroNome ? `, ${p.passageiroNome}` : ''}`}
            >
              {selecionada ? (
                <>
                  <span>{p.numero}</span>
                  <Check className="p-icone" strokeWidth={3} aria-hidden="true" />
                </>
              ) : p.status === 'bloqueada' ? (
                <>
                  <span>{p.numero}</span>
                  <Lock className="p-icone" strokeWidth={2.5} aria-hidden="true" />
                </>
              ) : p.status === 'confirmada' ? (
                <>
                  <span>{p.numero}</span>
                  <User className="p-icone" strokeWidth={2.5} aria-hidden="true" />
                </>
              ) : (
                <span>{p.numero}</span>
              )}
              {modoPainel && primeiroNome && <span className="poltrona-nome">{primeiroNome}</span>}
            </button>
          );
        })}
      </div>

    </div>
  );
}

export default SeatMap;
