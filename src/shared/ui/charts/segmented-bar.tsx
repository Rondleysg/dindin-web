import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';

export interface ISegment {
  readonly key: string;
  readonly value: number;
  /** A classe de fundo da série, como `bg-series-1`. */
  readonly className: string;
}

/**
 * Um todo partido em partes, sem eixo: cada parte cresce da esquerda, uma
 * depois da outra. Separadas por 2px da superfície, sem borda.
 */
export function SegmentedBar({
  segments,
  label,
  className,
}: {
  readonly segments: readonly ISegment[];
  readonly label: string;
  readonly className?: string;
}) {
  const reduce = useReducedMotion();
  const visible = segments.filter((s) => s.value > 0);
  const total = visible.reduce((sum, s) => sum + s.value, 0);
  return (
    <div
      role="img"
      aria-label={label}
      className={clsx('flex h-3 gap-0.5 overflow-hidden rounded-full bg-raised', className)}
    >
      {total > 0 &&
        visible.map((segment, index) => (
          <motion.div
            key={segment.key}
            className={clsx(
              'h-full origin-left first:rounded-l-full last:rounded-r-full',
              segment.className,
            )}
            style={{ width: `${(segment.value / total) * 100}%` }}
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: DURATION.bars, delay: 0.2 + index * 0.12, ease: EASE_OUT }}
          />
        ))}
    </div>
  );
}
