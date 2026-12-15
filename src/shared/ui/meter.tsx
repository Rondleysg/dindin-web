import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@shared/lib/cn';
import { DURATION, EASE_OUT } from './motion/presets';

type MeterTone = 'good' | 'bad' | 'attention' | 'neutral' | 'brand';

const FILL: Record<MeterTone, string> = {
  good: 'bg-good',
  bad: 'bg-bad',
  attention: 'bg-attention',
  neutral: 'bg-ink',
  brand: 'bg-brand',
};

/** A partir de que fração o tom muda: neutro, depois atenção, depois ruim (ex.: limite do cartão). */
export interface IMeterThresholds {
  readonly attention: number;
  readonly bad: number;
}

function toneOf(fraction: number, tone: MeterTone, thresholds?: IMeterThresholds): MeterTone {
  if (!thresholds) return tone;
  if (fraction >= thresholds.bad) return 'bad';
  if (fraction >= thresholds.attention) return 'attention';
  return 'neutral';
}

/**
 * Uma barra de progresso: quanto de um total já foi (recebido de previsto,
 * parcelas pagas, limite usado). Lida em %: o valor em reais não vai para os
 * atributos, para o modo "ocultar valores" não vazar. Cresce da esquerda,
 * uma vez só, ao aparecer.
 */
export function Meter({
  value,
  max,
  label,
  tone = 'good',
  thresholds,
  size = 'md',
  className,
  delay = 0,
  color,
}: {
  readonly value: number;
  readonly max: number;
  readonly label: string;
  readonly tone?: MeterTone;
  readonly thresholds?: IMeterThresholds;
  readonly size?: 'sm' | 'md';
  readonly className?: string;
  readonly delay?: number;
  /** Uma cor própria para o preenchimento (ex.: a da categoria), no lugar do tom. */
  readonly color?: string;
}) {
  const reduce = useReducedMotion();
  const fraction = max > 0 ? Math.max(0, value / max) : 0;
  const percent = Math.round(fraction * 100);
  const shown = toneOf(fraction, tone, thresholds);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, percent)}
      aria-valuetext={`${percent}%`}
      data-tone={shown}
      className={cn(
        'overflow-hidden rounded-full bg-raised',
        size === 'sm' ? 'h-1.5' : 'h-2.5',
        className,
      )}
    >
      {fraction > 0 && (
        <motion.div
          className={cn('h-full origin-left rounded-full', FILL[shown])}
          style={{
            width: `${Math.min(100, fraction * 100)}%`,
            ...(color ? { backgroundColor: color } : {}),
          }}
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: DURATION.bars, delay, ease: EASE_OUT }}
        />
      )}
    </div>
  );
}
