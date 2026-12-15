import { type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';

/**
 * Um anel de progresso: a fração preenchida se desenha a partir do topo.
 * A trilha é a mesma cor, mais clara, para o estado ler no anel inteiro.
 * Com `projected`, a trilha é tracejada: o que falta ainda é previsto.
 */
export function Ring({
  fraction,
  size = 96,
  thickness = 10,
  label,
  className,
  trackClassName = 'stroke-raised',
  delay = 0,
  projected = false,
  children,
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
  /** A trilha tracejada: o resto do anel é o que ainda vai acontecer. */
  readonly projected?: boolean;
  /** O que vai no meio do anel. */
  readonly children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const clamped = Math.min(1, Math.max(0, fraction));
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  // Uns 40 traços na volta inteira, com espaço da metade do traço.
  const dash = circumference / 60;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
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
          strokeWidth={projected ? thickness / 2 : thickness}
          strokeDasharray={projected ? `${dash} ${dash / 2}` : undefined}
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
      {children && (
        <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
      )}
    </div>
  );
}
