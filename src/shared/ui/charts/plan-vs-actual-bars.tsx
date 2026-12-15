import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { DURATION, EASE_OUT, STAGGER } from '@shared/ui/motion/presets';
import { ChartLegend } from './chart-legend';
import { ChartTooltip, TooltipRow } from './chart-tooltip';

export interface IPlanMonth {
  /** `2026-12`. */
  readonly key: string;
  /** O nome curto, como `dez`. */
  readonly label: string;
  readonly planned: number;
  readonly actual: number;
  /** Linhas a mais no detalhe, como o lucro recebido. */
  readonly details?: readonly { readonly label: string; readonly cents: number }[];
}

const BAR_MAX_PX = 44;
const HATCH = 'bg-[repeating-linear-gradient(45deg,currentColor_0_2px,transparent_2px_6px)]';

/**
 * Previsto contra realizado, mês a mês, na mesma base: o previsto é a barra
 * larga de trás, hachurada; o realizado, a estreita da frente, cheia. Depois
 * de hoje só há previsto, de contorno tracejado. Uma linha marca o mês atual.
 */
export function PlanVsActualBars({
  months,
  current,
  format,
  label,
  plannedLabel = 'previsto',
  actualLabel = 'recebido',
}: {
  readonly months: readonly IPlanMonth[];
  /** O mês de hoje, `2026-12`. */
  readonly current: string;
  readonly format: (cents: number) => string;
  readonly label: string;
  readonly plannedLabel?: string;
  readonly actualLabel?: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  if (months.length === 0) return null;
  const max = Math.max(1, ...months.flatMap((m) => [m.planned, m.actual]));
  const inView = reduce
    ? { initial: false as const }
    : { initial: 'hidden', whileInView: 'shown', viewport: { once: true, margin: '-10%' } };
  const grow = (delay: number) => ({
    hidden: { scaleY: 0 },
    shown: { scaleY: 1, transition: { duration: DURATION.bars, delay, ease: EASE_OUT } },
  });

  return (
    <div className="space-y-3">
      <ChartLegend
        items={[
          {
            key: 'planned',
            label: plannedLabel,
            swatch: 'hatched',
            className: 'text-ink-muted/60',
          },
          { key: 'actual', label: actualLabel, className: 'bg-series-3' },
          {
            key: 'ahead',
            label: `${plannedLabel}, a vir`,
            swatch: 'dashed',
            className: 'border-ink-muted/60',
          },
        ]}
      />
      <motion.ul
        {...inView}
        aria-label={label}
        className="grid auto-cols-fr grid-flow-col gap-2 pt-5"
      >
        {months.map((month, index) => {
          const future = month.key > current;
          const isCurrent = month.key === current;
          const isActive = active === month.key;
          const missing = Math.max(0, month.planned - month.actual);
          return (
            <li
              key={month.key}
              tabIndex={0}
              aria-label={`${month.label}: ${plannedLabel} ${format(month.planned)}${future ? '' : `, ${actualLabel} ${format(month.actual)}`}`}
              onPointerEnter={() => setActive(month.key)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(month.key)}
              onBlur={() => setActive(null)}
              className={clsx(
                'relative flex flex-col items-center gap-2 rounded-field px-0.5 pt-2 pb-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus',
                isActive && 'bg-raised',
              )}
            >
              <div className="relative flex h-40 w-full items-end justify-center">
                {month.planned > 0 && (
                  <motion.div
                    aria-hidden
                    variants={grow(index * STAGGER.bars)}
                    className={clsx(
                      'absolute bottom-0 w-full origin-bottom rounded-t text-ink-muted/45',
                      future ? 'border-2 border-b-0 border-dashed border-ink-muted/50' : HATCH,
                    )}
                    style={{ maxWidth: BAR_MAX_PX, height: `${(month.planned / max) * 100}%` }}
                  />
                )}
                {!future && month.actual > 0 && (
                  <motion.div
                    aria-hidden
                    variants={grow(0.15 + index * STAGGER.bars)}
                    className="relative w-3/5 origin-bottom rounded-t bg-series-3"
                    style={{ maxWidth: BAR_MAX_PX * 0.6, height: `${(month.actual / max) * 100}%` }}
                  />
                )}
              </div>
              <span
                className={clsx(
                  'text-xs whitespace-nowrap',
                  isCurrent ? 'font-bold text-ink' : 'text-ink-muted',
                  // No celular não cabem todos: um mês sim, outro não, e sempre o atual.
                  index % 2 === 1 && !isCurrent && 'max-sm:invisible',
                )}
              >
                {month.label}
              </span>
              {isCurrent && index < months.length - 1 && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -right-[5px] border-r border-dashed border-ink/40"
                >
                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-semibold text-ink-muted">
                    hoje
                  </span>
                </span>
              )}
              {isActive && (
                <ChartTooltip left={50} title={month.label}>
                  <TooltipRow
                    swatch="bg-canvas/60"
                    value={format(month.planned)}
                    label={plannedLabel}
                  />
                  {!future && (
                    <>
                      <TooltipRow
                        swatch="bg-series-3"
                        value={format(month.actual)}
                        label={actualLabel}
                      />
                      {missing > 0 && <TooltipRow value={format(missing)} label="falta" />}
                    </>
                  )}
                  {month.details?.map((detail) => (
                    <TooltipRow
                      key={detail.label}
                      value={format(detail.cents)}
                      label={detail.label}
                    />
                  ))}
                </ChartTooltip>
              )}
            </li>
          );
        })}
      </motion.ul>
    </div>
  );
}
