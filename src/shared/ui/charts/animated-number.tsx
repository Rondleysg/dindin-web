import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';

/** Uma curva que desacelera no fim: o número chega e assenta. */
const COUNT_EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Um número que conta até o valor: de zero na primeira vez, do valor anterior
 * quando ele muda. O mesmo valor de novo (um refetch sem mudança) não anima.
 * Com movimento reduzido, aparece direto.
 */
export function AnimatedNumber({
  value,
  format,
  duration = 0.9,
  className,
}: {
  readonly value: number;
  readonly format: (value: number) => string;
  readonly duration?: number;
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
      ease: COUNT_EASE,
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, reduce, duration]);

  return <span className={className}>{format(shown)}</span>;
}
