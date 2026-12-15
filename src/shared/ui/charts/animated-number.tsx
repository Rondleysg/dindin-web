import { type ReactNode, useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';

/**
 * Um número que conta até o valor: de zero na primeira vez, do valor anterior
 * quando ele muda. O mesmo valor de novo (um refetch sem mudança) não anima.
 * Com movimento reduzido, aparece direto.
 */
export function AnimatedNumber({
  value,
  format,
  duration = DURATION.count,
  render,
  className,
}: {
  readonly value: number;
  readonly format: (value: number) => string;
  readonly duration?: number;
  /** Desenha o texto formatado em partes (ex.: centavos menores); por padrão, o texto puro. */
  readonly render?: (text: string) => ReactNode;
  readonly className?: string;
}) {
  const reduce = useReducedMotion();
  const previous = useRef<number | null>(null);
  const [shown, setShown] = useState(reduce ? value : 0);

  useEffect(() => {
    const from = previous.current ?? 0;
    previous.current = value;
    if (reduce || from === value) {
      setShown(value);
      return undefined;
    }
    const controls = animate(from, value, {
      duration,
      ease: EASE_OUT,
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, reduce, duration]);

  const text = format(shown);
  return <span className={className}>{render ? render(text) : text}</span>;
}
