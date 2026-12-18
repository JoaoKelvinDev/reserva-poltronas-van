/**
 * SeatMap - Componente SVG do mapa de poltronas da van
 * Layout baseado na seção 4 do documento (frente embaixo)
 * Mobile-first: touch targets >= 44x44px, hit areas expandidas, feedback tátil
 */

import React, { useMemo, useRef, useState } from 'react';
import { PoltronaComStatus, LABELS_STATUS_POLTRONA } from '@reserva-poltronas/shared';
import vanPoltronasImage from '../../../docs/img/poltronas.png';

interface SeatMapProps {
  poltronas: PoltronaComStatus[];
  onSelect: (numero: number) => void;
  selectedPoltrona: number | null;
  disabled?: boolean;
  showLegend?: boolean;
  showNames?: boolean; // para painel admin
  showPhoto?: boolean;
}

const PHOTO_SEAT_POSITIONS: Record<number, { left: number; top: number }> = {
  1: { left: 33.8, top: 59.5 },
  2: { left: 48.8, top: 59.5 },
  3: { left: 45.4, top: 47.2 },
  4: { left: 58.4, top: 47.2 },
  5: { left: 72.3, top: 47.2 },
  6: { left: 36.3, top: 34.6 },
  7: { left: 58.0, top: 34.6 },
  8: { left: 70.4, top: 34.6 },
  9: { left: 34.6, top: 21.7 },
  10: { left: 58.8, top: 21.7 },
  11: { left: 71.7, top: 21.7 },
  12: { left: 34.4, top: 8.0 },
  13: { left: 48.4, top: 8.0 },
  14: { left: 61.1, top: 8.0 },
  15: { left: 73.3, top: 8.0 },
};

/* ============================================================
   PHOTO SEAT MAP (imagem real da van)
   ============================================================ */
function PhotoSeatMap({
  poltronas,
  onSelect,
  selectedPoltrona,
  disabled,
  showLegend,
}: Required<Pick<SeatMapProps, 'poltronas' | 'onSelect' | 'selectedPoltrona'>> &
  Pick<SeatMapProps, 'disabled' | 'showLegend'>) {
  const [pressedSeat, setPressedSeat] = useState<number | null>(null);

  return (
    <div className="seat-map seat-map--photo" role="region" aria-label="Mapa fotográfico de poltronas da van">
      {/* Orientação visual - FUNDO (topo) */}
      <div className="seat-photo-map__orientation seat-photo-map__orientation--top" aria-hidden="true">
        <div className="orientation-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M18 15l-6-6-6 6" />
          </svg>
          <span>FUNDO</span>
        </div>
      </div>

      {/* Canvas da van com frame/moldura */}
      <div className="seat-photo-map__canvas-wrapper">
        <div className="seat-photo-map__canvas" role="img" aria-label="Vista de cima da van mostrando 15 poltronas de passageiros e assento do motorista">
          {/* Imagem da van com máscara sutil para esconder rebarbas */}
          <div className="seat-photo-map__image-mask">
            <img
              className="seat-photo-map__image"
              src={vanPoltronasImage}
              width={736}
              height={1367}
              alt="Vista de cima da van: fundo na parte superior (poltronas 12-15), meio (poltronas 3-11), frente na parte inferior (poltronas 1-2 e motorista)."
            />
          </div>

          {/* Overlay de assentos interativos */}
          {poltronas.map((poltrona) => {
            const position = PHOTO_SEAT_POSITIONS[poltrona.numero];
            if (!position) return null;

            const isFree = poltrona.status === 'livre';
            const isSelected = selectedPoltrona === poltrona.numero && isFree;
            const canSelect = isFree && !disabled;
            const isPressed = pressedSeat === poltrona.numero;

            const handleMouseDown = () => canSelect && setPressedSeat(poltrona.numero);
            const handleMouseUp = () => {
              if (canSelect) {
                onSelect(poltrona.numero);
              }
              setPressedSeat(null);
            };
            const handleMouseLeave = () => setPressedSeat(null);
            const handleTouchStart = (e: React.TouchEvent) => {
              e.preventDefault();
              canSelect && setPressedSeat(poltrona.numero);
            };
            const handleTouchEnd = (e: React.TouchEvent) => {
              e.preventDefault();
              if (canSelect) onSelect(poltrona.numero);
              setPressedSeat(null);
            };

            return (
              <button
                key={poltrona.numero}
                type="button"
                className={`seat-photo-map__seat seat-photo-map__seat--${poltrona.status}${isSelected ? ' seat-photo-map__seat--selected' : ''}${isPressed ? ' seat-photo-map__seat--pressed' : ''}`}
                style={{ left: `${position.left}%`, top: `${position.top}%` }}
                onClick={canSelect ? undefined : undefined}
                onMouseDown={handleMouseDown}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseLeave}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                disabled={!canSelect}
                aria-pressed={isSelected}
                aria-label={`Poltrona ${poltrona.numero}: ${LABELS_STATUS_POLTRONA[poltrona.status]}`}
                title={`Poltrona ${poltrona.numero} · ${LABELS_STATUS_POLTRONA[poltrona.status]}`}
              >
                <span className="seat-photo-map__seat-number">{poltrona.numero}</span>
              </button>
            );
          })}

          {/* Indicador do motorista */}
          <div className="seat-photo-map__driver" aria-hidden="true" title="Assento do motorista">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
          </div>
        </div>

        {/* Frame decorativo da van (máscara de borda arredondada) */}
        <div className="seat-photo-map__van-frame" aria-hidden="true" />
      </div>

      {/* Orientação visual - FRENTE (base) */}
      <div className="seat-photo-map__orientation seat-photo-map__orientation--bottom" aria-hidden="true">
        <div className="orientation-badge">
          <span>FRENTE</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
        <span className="orientation-hint">Motorista à direita</span>
      </div>

      <p className="seat-photo-map__hint">Toque em uma poltrona <span className="legend-color legend-color--livre" style={{display:'inline-block',width:12,height:12,margin:'0 4px',verticalAlign:'middle'}} /> livre para selecionar.</p>
      {showLegend && <Legend />}
    </div>
  );
}

/* ============================================================
   SVG SEAT MAP (vetorial)
   ============================================================ */
interface PoltronaPosition {
  numero: number;
  fileira: number;
  coluna: number;
  x: number;
  y: number;
  width: number;
  height: number;
  isDriver?: boolean;
}

// Touch target mínimo: 44px (iOS) / 48px (Android)
// Visual seat size: 56px (confortável)
const SEAT_VISUAL_SIZE = 56;
const SEAT_TOUCH_TARGET = 48; // área de toque expandida
const GAP_X = 12; // 8px mínimo + 4px extra
const GAP_Y = 16; // 8px mínimo + 8px extra
const CORRIDOR_WIDTH = 56;
const LEFT_MARGIN = 20;
const TOP_MARGIN = 28;
const DRIVER_SEAT_WIDTH = 56;

/**
 * Calcula posições SVG baseadas no layout de fileira/coluna
 * Frente da van = parte inferior do SVG (y maior)
 * Layout (conforme seção 4):
 * FUNDO (topo do SVG)
 * [12] [13] [14] [15]  <- Fileira 5 (banco de 4)
 *
 * [ 9]       [10] [11]  <- Fileira 4 (isolada + dupla)
 *
 * [ 6]       [ 7] [ 8]  <- Fileira 3 (isolada + dupla)
 *
 *     [ 3] [ 4] [ 5]    <- Fileira 2 (banco triplo, porta à esquerda)
 *
 * [ 1] [ 2]       [M]   <- Fileira 1 (frente, motorista à direita)
 * FRENTE (base do SVG)
 */
function calcularPosicoes(poltronas: PoltronaComStatus[]): PoltronaPosition[] {
  const porFileira = new Map<number, PoltronaComStatus[]>();
  poltronas.forEach((p) => {
    if (!porFileira.has(p.fileira)) porFileira.set(p.fileira, []);
    porFileira.get(p.fileira)!.push(p);
  });

  const positions: PoltronaPosition[] = [];

  // Fileira 5 (FUNDO) - 4 poltronas: 12, 13, 14, 15 (banco traseiro)
  const fileira5 = porFileira.get(5)?.sort((a, b) => a.coluna - b.coluna) || [];
  fileira5.forEach((p, idx) => {
    positions.push({
      numero: p.numero,
      fileira: p.fileira,
      coluna: p.coluna,
      x: LEFT_MARGIN + idx * (SEAT_VISUAL_SIZE + GAP_X),
      y: TOP_MARGIN,
      width: SEAT_VISUAL_SIZE,
      height: SEAT_VISUAL_SIZE,
    });
  });

  // Fileira 4 - 3 poltronas: 9 (isolada, janela), 10, 11 (dupla, corredor)
  const fileira4 = porFileira.get(4)?.sort((a, b) => a.coluna - b.coluna) || [];
  fileira4.forEach((p) => {
    let x: number;
    if (p.coluna === 1) {
      // Poltrona isolada (janela esquerda)
      x = LEFT_MARGIN;
    } else {
      // Dupla do lado direito (após corredor)
      x = LEFT_MARGIN + SEAT_VISUAL_SIZE + CORRIDOR_WIDTH + (p.coluna - 3) * (SEAT_VISUAL_SIZE + GAP_X);
    }
    positions.push({
      numero: p.numero,
      fileira: p.fileira,
      coluna: p.coluna,
      x,
      y: TOP_MARGIN + (SEAT_VISUAL_SIZE + GAP_Y) * 1,
      width: SEAT_VISUAL_SIZE,
      height: SEAT_VISUAL_SIZE,
    });
  });

  // Fileira 3 - 3 poltronas: 6 (isolada, janela), 7, 8 (dupla, corredor)
  const fileira3 = porFileira.get(3)?.sort((a, b) => a.coluna - b.coluna) || [];
  fileira3.forEach((p) => {
    let x: number;
    if (p.coluna === 1) {
      x = LEFT_MARGIN;
    } else {
      x = LEFT_MARGIN + SEAT_VISUAL_SIZE + CORRIDOR_WIDTH + (p.coluna - 3) * (SEAT_VISUAL_SIZE + GAP_X);
    }
    positions.push({
      numero: p.numero,
      fileira: p.fileira,
      coluna: p.coluna,
      x,
      y: TOP_MARGIN + (SEAT_VISUAL_SIZE + GAP_Y) * 2,
      width: SEAT_VISUAL_SIZE,
      height: SEAT_VISUAL_SIZE,
    });
  });

  // Fileira 2 - 3 poltronas: 3, 4, 5 (banco triplo junto à porta lateral)
  const fileira2 = porFileira.get(2)?.sort((a, b) => a.coluna - b.coluna) || [];
  fileira2.forEach((p, idx) => {
    positions.push({
      numero: p.numero,
      fileira: p.fileira,
      coluna: p.coluna,
      x: LEFT_MARGIN + idx * (SEAT_VISUAL_SIZE + GAP_X),
      y: TOP_MARGIN + (SEAT_VISUAL_SIZE + GAP_Y) * 3,
      width: SEAT_VISUAL_SIZE,
      height: SEAT_VISUAL_SIZE,
    });
  });

  // Fileira 1 (FRENTE) - 2 poltronas passageiro (1, 2) + motorista
  const fileira1 = porFileira.get(1)?.sort((a, b) => a.coluna - b.coluna) || [];
  fileira1.forEach((p, idx) => {
    positions.push({
      numero: p.numero,
      fileira: p.fileira,
      coluna: p.coluna,
      x: LEFT_MARGIN + idx * (SEAT_VISUAL_SIZE + GAP_X),
      y: TOP_MARGIN + (SEAT_VISUAL_SIZE + GAP_Y) * 4,
      width: SEAT_VISUAL_SIZE,
      height: SEAT_VISUAL_SIZE,
    });
  });

  // Motorista (sempre presente, não reservável) - posição fixa à direita
  positions.push({
    numero: 0,
    fileira: 1,
    coluna: 4,
    x: LEFT_MARGIN + 3 * (SEAT_VISUAL_SIZE + GAP_X),
    y: TOP_MARGIN + (SEAT_VISUAL_SIZE + GAP_Y) * 4,
    width: DRIVER_SEAT_WIDTH,
    height: SEAT_VISUAL_SIZE,
    isDriver: true,
  });

  return positions;
}

/** Componente de uma poltrona individual - visual polido com feedback tátil */
interface SeatProps {
  pos: PoltronaPosition;
  status: PoltronaComStatus['status'];
  isSelected: boolean;
  onClick: () => void;
  disabled: boolean;
  passageiroNome?: string | null;
  showNames?: boolean;
}

function Seat({
  pos,
  status,
  isSelected,
  onClick,
  disabled,
  passageiroNome,
  showNames = false,
}: SeatProps) {
  const [isPressed, setIsPressed] = useState(false);
  const seatRef = useRef<SVGGElement>(null);

  if (pos.isDriver) {
    return (
      <g ref={seatRef} className="seat seat--driver" transform={`translate(${pos.x}, ${pos.y})`}>
        {/* Hit area expandida para motorista */}
        <rect
          x="-4"
          y="-4"
          width={pos.width + 8}
          height={pos.height + 8}
          rx={14}
          fill="transparent"
          pointerEvents="none"
        />
        {/* Base do assento do motorista */}
        <rect
          x="2"
          y="4"
          width={pos.width - 4}
          height={pos.height - 8}
          rx={10}
          fill="#94a3b8"
          opacity="0.3"
        />
        {/* Assento do motorista */}
        <rect
          x="0"
          y="0"
          width={pos.width}
          height={pos.height - 4}
          rx={12}
          fill="#64748b"
        />
        {/* Encosto */}
        <rect
          x="4"
          y="4"
          width={pos.width - 8}
          height={pos.height - 16}
          rx={8}
          fill="#475569"
          opacity="0.6"
        />
        {/* Volante indicativo */}
        <circle
          cx={pos.width - 14}
          cy={14}
          r={8}
          fill="#94a3b8"
          opacity="0.5"
        />
        <text
          className="seat__number"
          x={pos.width / 2}
          y={pos.height / 2 + 4}
          fontSize="11"
          fontWeight="700"
          fill="#e2e8f0"
        >
          M
        </text>
        <title>Motorista</title>
      </g>
    );
  }

  const isFree = status === 'livre';
  const isOccupied = status === 'confirmada' || status === 'bloqueada';
  const isReserved = status === 'em_reserva';

  // Cores via CSS custom properties (respeitam dark mode)
  const getSeatColors = () => {
    if (isFree) {
      return {
        base: 'var(--color-success)',
        highlight: 'var(--color-success-muted)',
        shadow: 'var(--color-success-hover)',
        text: '#ffffff',
      };
    }
    if (isReserved) {
      return {
        base: 'var(--color-accent)',
        highlight: 'var(--color-accent-muted)',
        shadow: 'var(--color-accent-hover)',
        text: '#0f172a',
      };
    }
    // confirmada ou bloqueada
    return {
      base: 'var(--color-muted-status)',
      highlight: 'var(--color-border-strong)',
      shadow: 'var(--color-muted-status-hover)',
      text: '#ffffff',
    };
  };

  const colors = getSeatColors();
  const canInteract = isFree && !disabled;
  const isActive = isPressed && canInteract;

  const handleMouseDown = (e: React.MouseEvent) => {
    if (canInteract) {
      e.preventDefault();
      setIsPressed(true);
    }
  };
  const handleMouseUp = (e: React.MouseEvent) => {
    if (canInteract && isPressed) {
      e.preventDefault();
      onClick();
    }
    setIsPressed(false);
  };
  const handleMouseLeave = () => setIsPressed(false);
  const handleTouchStart = (e: React.TouchEvent) => {
    if (canInteract) {
      e.preventDefault();
      setIsPressed(true);
    }
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (canInteract && isPressed) {
      e.preventDefault();
      onClick();
    }
    setIsPressed(false);
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && canInteract) {
      e.preventDefault();
      setIsPressed(true);
      setTimeout(() => {
        onClick();
        setIsPressed(false);
      }, 100);
    }
  };
  const handleKeyUp = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && canInteract) {
      e.preventDefault();
      setIsPressed(false);
    }
  };

  // Hit area expandida: visual 56px, touch target 48px centered
  const hitAreaInset = (SEAT_TOUCH_TARGET - SEAT_VISUAL_SIZE) / 2; // -4px = expand 4px each side

  return (
    <g
      ref={seatRef}
      className={`seat${canInteract ? ' seat--free' : ''}`}
      transform={`translate(${pos.x}, ${pos.y})`}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      tabIndex={canInteract ? 0 : -1}
      role={canInteract ? 'button' : 'img'}
      aria-label={`Poltrona ${pos.numero}, ${LABELS_STATUS_POLTRONA[status]}${passageiroNome ? `, ocupada por ${passageiroNome}` : ''}`}
      aria-disabled={!canInteract}
      aria-pressed={isSelected}
      style={{ cursor: canInteract ? 'pointer' : 'not-allowed', touchAction: 'manipulation' }}
    >
      {/* Hit area expandida invisível (48x48px mínimo) */}
      {canInteract && (
        <rect
          x={hitAreaInset}
          y={hitAreaInset}
          width={SEAT_TOUCH_TARGET}
          height={SEAT_TOUCH_TARGET}
          rx={14}
          fill="transparent"
          pointerEvents="all"
        />
      )}

      {/* Sombra/base do assento (efeito 3D) - pressionada afunda */}
      <rect
        x="3"
        y={isActive ? 6 : 5}
        width={pos.width - 6}
        height={pos.height - 8}
        rx={10}
        fill={colors.shadow}
        opacity={isFree ? (isActive ? 0.5 : 0.4) : 0.3}
        style={{ transition: 'transform 0.08s ease, opacity 0.08s ease' }}
      />

      {/* Assento principal */}
      <rect
        x="0"
        y={isActive ? 2 : 0}
        width={pos.width}
        height={pos.height - 4}
        rx={12}
        fill={colors.base}
        style={{ transition: 'transform 0.08s ease, y 0.08s ease' }}
      />

      {/* Brilho/highlight superior (efeito 3D) */}
      <rect
        x="4"
        y={isActive ? 6 : 4}
        width={pos.width - 8}
        height={14}
        rx={8}
        fill={colors.highlight}
        opacity={isFree ? (isActive ? 0.6 : 0.5) : isReserved ? 0.4 : 0.2}
        style={{ transition: 'opacity 0.08s ease' }}
      />

      {/* Encosto do assento */}
      <rect
        x="6"
        y={isActive ? 10 : 8}
        width={pos.width - 12}
        height={pos.height - 22}
        rx={8}
        fill={colors.shadow}
        opacity={isFree ? (isActive ? 0.35 : 0.25) : isReserved ? 0.2 : 0.3}
        style={{ transition: 'opacity 0.08s ease' }}
      />

      {/* Anel de seleção (amarelo vibrante) */}
      {isSelected && isFree && (
        <rect
          x="-3"
          y="-3"
          width={pos.width + 6}
          height={pos.height + 2}
          rx={15}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="4"
          filter="drop-shadow(0 0 4px var(--color-accent))"
          className="seat-selected-ring"
          pointerEvents="none"
        />
      )}

      {/* Feedback visual de press (ripple sutil) */}
      {isActive && canInteract && (
        <rect
          x="0"
          y="0"
          width={pos.width}
          height={pos.height - 4}
          rx={12}
          fill="currentColor"
          opacity="0.15"
          pointerEvents="none"
        />
      )}

      {/* Número da poltrona */}
      <text
        className="seat__number"
        x={pos.width / 2}
        y={pos.height / 2 + 5}
        fontSize="14"
        fontWeight="700"
        fill={colors.text}
        textAnchor="middle"
        dominantBaseline="central"
        pointerEvents="none"
      >
        {pos.numero}
      </text>

      {/* Nome do passageiro (apenas no painel admin) */}
      {showNames && passageiroNome && (
        <text
          x={pos.width / 2}
          y={pos.height + 16}
          fontSize="9"
          fontWeight="500"
          fill="var(--color-text-secondary)"
          textAnchor="middle"
          pointerEvents="none"
        >
          {passageiroNome.length > 10 ? passageiroNome.slice(0, 10) + '…' : passageiroNome}
        </text>
      )}

      {/* Indicador de ocupado (pequeno ícone) */}
      {isOccupied && !showNames && (
        <circle
          cx={pos.width - 10}
          cy={10}
          r={8}
          fill="var(--color-text)"
          opacity="0.6"
          pointerEvents="none"
        />
      )}

      <title>
        Poltrona {pos.numero} - {LABELS_STATUS_POLTRONA[status]}
        {passageiroNome ? ` - ${passageiroNome}` : ''}
      </title>
    </g>
  );
}

/** Porta lateral - visual igual à imagem (retângulo com linhas) */
function PortaLateral({ y, height }: { y: number; height: number }) {
  const doorX = 4;
  const doorY = y + height / 2 - 28;
  const doorWidth = 12;
  const doorHeight = 56;

  return (
    <g className="van-door" transform={`translate(${doorX}, ${doorY})`}>
      {/* Moldura da porta */}
      <rect
        x="0"
        y="0"
        width={doorWidth}
        height={doorHeight}
        rx={3}
        fill="var(--color-border)"
        opacity="0.5"
        stroke="var(--color-border-strong)"
        strokeWidth="1.5"
      />
      {/* Maçaneta externa */}
      <circle cx={doorWidth + 2} cy={doorHeight / 2} r={3} fill="var(--color-border-strong)" />
      {/* Linhas internas da porta */}
      <line x1={3} y1={12} x2={doorWidth - 3} y2={12} stroke="var(--color-border-strong)" strokeWidth="1" opacity="0.5" />
      <line x1={3} y1={doorHeight / 2} x2={doorWidth - 3} y2={doorHeight / 2} stroke="var(--color-border-strong)" strokeWidth="1" opacity="0.5" />
      <line x1={3} y1={doorHeight - 12} x2={doorWidth - 3} y2={doorHeight - 12} stroke="var(--color-border-strong)" strokeWidth="1" opacity="0.5" />
    </g>
  );
}

/** Legenda de status - usa CSS custom properties */
function Legend() {
  interface LegendItem {
    label: string;
    colorVar: string;
    bgVar: string;
    ring?: boolean;
  }
  const items: LegendItem[] = [
    { label: 'Livre', colorVar: 'var(--color-success)', bgVar: 'var(--color-success-light)' },
    { label: 'Em reserva', colorVar: 'var(--color-accent)', bgVar: 'var(--color-accent-light)' },
    { label: 'Confirmada', colorVar: 'var(--color-primary)', bgVar: 'var(--color-primary-light)' },
    { label: 'Bloqueada', colorVar: 'var(--color-blocked)', bgVar: 'var(--color-blocked-light)' },
    { label: 'Selecionada', colorVar: 'var(--color-success)', bgVar: 'var(--color-success-light)', ring: true },
    { label: 'Motorista', colorVar: 'var(--color-muted-status)', bgVar: 'var(--color-muted-status-light)' },
  ];

  return (
    <div className="legend" role="list" aria-label="Legenda de status das poltronas">
      {items.map((item, idx) => (
        <div key={idx} className="legend-item" role="listitem">
          <div className="legend-seat">
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <rect
                x="1"
                y="1"
                width={26}
                height={22}
                rx={6}
                fill={item.colorVar}
              />
              {item.ring && (
                <rect
                  x="0"
                  y="0"
                  width={28}
                  height={24}
                  rx={7}
                  fill="none"
                  stroke="var(--color-accent)"
                  strokeWidth="3"
                />
              )}
              {!item.ring && item.label === 'Motorista' && (
                <text x="14" y="16" fontSize="9" fontWeight="700" fill="var(--color-text-inverse)" textAnchor="middle">M</text>
              )}
            </svg>
          </div>
          <span style={{ color: 'var(--color-text-secondary)', fontSize: '13px', fontWeight: 500 }}>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Indicador de orientação (FRENTE/FUNDO) */
function OrientationIndicator() {
  return (
    <div
      className="orientation-indicator"
      role="img"
      aria-label="Orientação da van: FRENTE embaixo, FUNDO em cima"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '8px 16px',
        fontSize: '11px',
        fontWeight: 600,
        color: 'var(--color-text-muted)',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
      }}
    >
      <span>FUNDO</span>
      <span>FRENTE</span>
    </div>
  );
}

/** Corpo da van (fundo arredondado) */
function VanBody({ width, height }: { width: number; height: number }) {
  return (
    <rect
      x="8"
      y="8"
      width={width - 16}
      height={height - 16}
      rx={20}
      fill="var(--color-border)"
      opacity="0.3"
      stroke="var(--color-border-strong)"
      strokeWidth="1"
    />
  );
}

export function SeatMap({
  poltronas,
  onSelect,
  selectedPoltrona,
  disabled = false,
  showLegend = true,
  showNames = false,
  showPhoto = false,
}: SeatMapProps) {
  const positions = useMemo(() => calcularPosicoes(poltronas), [poltronas]);

  const statusMap = useMemo(() => {
    const map = new Map<number, PoltronaComStatus['status']>();
    const nomeMap = new Map<number, string | null>();
    poltronas.forEach((p) => {
      map.set(p.numero, p.status);
      nomeMap.set(p.numero, p.passageiroNome ?? null);
    });
    return { status: map, nome: nomeMap };
  }, [poltronas]);

  if (showPhoto) {
    return (
      <PhotoSeatMap
        poltronas={poltronas}
        onSelect={onSelect}
        selectedPoltrona={selectedPoltrona}
        disabled={disabled}
        showLegend={showLegend}
      />
    );
  }

  // Dimensões do SVG calculadas dinamicamente
  const svgWidth = 340;
  const svgHeight = 420;

  // Posição Y da porta (alinhada com fileira 2)
  const portaY = TOP_MARGIN + (SEAT_VISUAL_SIZE + GAP_Y) * 3;

  return (
    <div className="seat-map" role="region" aria-label="Mapa de poltronas da van" style={{ width: '100%', maxWidth: '100%' }}>
      <OrientationIndicator />
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          aria-hidden="true"
          style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
        >
          {/* Corpo da van */}
          <VanBody width={svgWidth} height={svgHeight} />

          {/* Porta lateral (fileira 2, lado esquerdo) */}
          <PortaLateral y={portaY} height={SEAT_VISUAL_SIZE} />

          {/* Poltronas */}
          {positions.map((pos) => {
            const status = pos.isDriver ? 'bloqueada' : (statusMap.status.get(pos.numero) ?? 'livre');
            const passageiroNome = pos.isDriver ? null : statusMap.nome.get(pos.numero) ?? null;
            const isSelected = selectedPoltrona === pos.numero && status === 'livre';

            return (
              <Seat
                key={pos.numero}
                pos={pos}
                status={status}
                isSelected={isSelected}
                onClick={() => onSelect(pos.numero)}
                disabled={disabled}
                passageiroNome={passageiroNome}
                showNames={showNames}
              />
            );
          })}
        </svg>
      </div>

      {showLegend && <Legend />}
    </div>
  );
}

export default SeatMap;