import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { EASE_OUT } from '@shared/ui/motion/presets';

const WIDTH = 100;
const HEIGHT = 32;

/**
 * Uma linha pequena, sem eixo: a forma dos últimos meses. O ponto do fim é
 * HTML, para não virar elipse quando o SVG estica.
 */
export function Sparkline({
  values,
  label,
  className,
  lineClassName = 'stroke-current',
}: {
  readonly values: readonly number[];
  readonly label: string;
  readonly className?: string;
  readonly lineClassName?: string;
}) {
  const reduce = useReducedMotion();
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => ({
    x: (index / (values.length - 1)) * WIDTH,
    y: HEIGHT - 3 - ((value - min) / span) * (HEIGHT - 6),
  }));
  const last = points.at(-1)!;
  return (
    <div className={clsx('relative', className)} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="size-full">
        <motion.polyline
          points={points.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className={lineClassName}
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: EASE_OUT }}
        />
      </svg>
      <span
        aria-hidden
        className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current"
        style={{ left: `${(last.x / WIDTH) * 100}%`, top: `${(last.y / HEIGHT) * 100}%` }}
      />
    </div>
  );
}
