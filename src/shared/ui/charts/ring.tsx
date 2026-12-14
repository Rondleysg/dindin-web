import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';

/**
 * Um anel de progresso: a fração preenchida se desenha a partir do topo.
 * A trilha é a mesma cor, mais clara, para o estado ler no anel inteiro.
 */
export function Ring({
  fraction,
  size = 96,
  thickness = 10,
  label,
  className,
  trackClassName = 'stroke-raised',
  delay = 0,
}: {
  /** De 0 a 1; fora disso, é cortado. */
  readonly fraction: number;
  readonly size?: number;
  readonly thickness?: number;
  /** O que o anel mede, para quem não vê. */
  readonly label: string;
  readonly className?: string;
  readonly trackClassName?: string;
  readonly delay?: number;
}) {
  const reduce = useReducedMotion();
  const clamped = Math.min(1, Math.max(0, fraction));
  const radius = (size - thickness) / 2;
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="-rotate-90"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={thickness}
        className={trackClassName}
      />
      {clamped > 0 && (
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={thickness}
          strokeLinecap="round"
          className={clsx('stroke-ink', className)}
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: clamped }}
          transition={{ duration: DURATION.draw, delay, ease: EASE_OUT }}
        />
      )}
    </svg>
  );
}
