/**
 * Carrossel - Faixa horizontal com rolagem por toque e setas.
 * As setas e o esmaecido das bordas só aparecem quando há mais itens para aquele lado.
 */

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CarrosselProps {
  children: ReactNode;
  className?: string;
  ariaLabel: string;
  /** Muda quando o item escolhido muda, para trazê-lo à vista */
  focoKey?: string | null;
}

export function Carrossel({ children, className = '', ariaLabel, focoKey }: CarrosselProps) {
  const trilho = useRef<HTMLDivElement>(null);
  const [esq, setEsq] = useState(false);
  const [dir, setDir] = useState(false);

  const medir = useCallback(() => {
    const el = trilho.current;
    if (!el) return;
    setEsq(el.scrollLeft > 4);
    setDir(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    medir();
    const el = trilho.current;
    if (!el) return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [medir, children]);

  // Mantém o item escolhido visível
  useEffect(() => {
    const el = trilho.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [focoKey]);

  const rolar = (sentido: 1 | -1) => {
    const el = trilho.current;
    if (el) el.scrollBy({ left: sentido * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <div className={`carrossel ${esq ? 'tem-esq' : ''} ${dir ? 'tem-dir' : ''}`}>
      <button type="button" className="carrossel-seta esq" onClick={() => rolar(-1)} aria-label="Ver datas anteriores" tabIndex={esq ? 0 : -1} aria-hidden={!esq}>
        <ChevronLeft aria-hidden="true" />
      </button>
      <div ref={trilho} className={className} role="group" aria-label={ariaLabel} onScroll={medir}>
        {children}
      </div>
      <button type="button" className="carrossel-seta dir" onClick={() => rolar(1)} aria-label="Ver próximas datas" tabIndex={dir ? 0 : -1} aria-hidden={!dir}>
        <ChevronRight aria-hidden="true" />
      </button>
    </div>
  );
}

export default Carrossel;
