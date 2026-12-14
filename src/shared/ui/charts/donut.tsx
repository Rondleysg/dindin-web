import { motion, useReducedMotion } from 'motion/react';
import { type ReactNode } from 'react';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';

export interface IDonutSlice {
  readonly key: string;
  readonly value: number;
  /** A cor da entidade (a da categoria); sem ela, o cinza neutro. */
  readonly color: string | null;
}

const SIZE = 100;
const THICKNESS = 14;
const RADIUS = (SIZE - THICKNESS) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** 2px da superfície entre as fatias, em unidades do traço (que vai de 0 a 100). */
const GAP = (2 / CIRCUMFERENCE) * 100;

/**
 * Uma rosca: as fatias crescem uma depois da outra, separadas pela
 * superfície. A fatia ativa (passando o mouse aqui ou na legenda) fica
 * inteira; as outras esmaecem. O centro é de quem chama.
 */
export function Donut({
  slices,
  label,
  active,
  onActive,
  children,
  size = 176,
}: {
  readonly slices: readonly IDonutSlice[];
  readonly label: string;
  readonly active: string | null;
  readonly onActive: (key: string | null) => void;
  readonly children?: ReactNode;
  readonly size?: number;
}) {
  const reduce = useReducedMotion();
  const visible = slices.filter((s) => s.value > 0);
  const total = visible.reduce((sum, s) => sum + s.value, 0);
  let start = 0;
  const arcs = visible.map((slice) => {
    const length = (slice.value / total) * 100;
    const arc = { slice, start, length: Math.max(0, length - (visible.length > 1 ? GAP : 0)) };
    start += length;
    return arc;
  });

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="size-full -rotate-90"
        onPointerLeave={() => onActive(null)}
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={THICKNESS}
          className="stroke-raised"
        />
        {arcs.map(({ slice, start: offset, length }, index) => (
          <motion.circle
            key={slice.key}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            pathLength={100}
            strokeWidth={THICKNESS}
            strokeDashoffset={-offset}
            className={slice.color ? undefined : 'stroke-ink-muted'}
            style={{ stroke: slice.color ?? undefined }}
            initial={reduce ? false : { strokeDasharray: '0 100' }}
            animate={{
              strokeDasharray: `${length} ${100 - length}`,
              opacity: active === null || active === slice.key ? 1 : 0.3,
            }}
            transition={{
              strokeDasharray: {
                duration: 0.7,
                delay: 0.15 + index * 0.08,
                ease: EASE_OUT,
              },
              opacity: { duration: DURATION.hover },
            }}
            onPointerEnter={() => onActive(slice.key)}
          />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
