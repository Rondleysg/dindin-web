import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { ChartTooltip, TooltipRow } from './chart-tooltip';

export interface ITrendMonth {
  readonly key: string;
  /** O nome curto, como `jul`. */
  readonly label: string;
  readonly income: number;
  readonly expense: number;
  readonly leftover: number;
  /** O saldo nas contas no mês, quando há. */
  readonly cash?: number;
}

const BAR_MAX_PX = 40;

/**
 * Receita e gasto, mês a mês, em colunas lado a lado sobre a mesma base; a
 * sobra vai escrita embaixo de cada mês. A coluna inteira do mês é o alvo do
 * ponteiro e do foco, e o detalhe mostra os três valores.
 */
export function TrendBars({
  months,
  format,
  formatLeftover = format,
  label,
}: {
  readonly months: readonly ITrendMonth[];
  readonly format: (cents: number) => string;
  /** A sobra pode ser negativa: por padrão, o mesmo formato. */
  readonly formatLeftover?: (cents: number) => string;
  readonly label: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));

  return (
    <div className="space-y-3">
      <div className="flex gap-4 text-xs text-ink-muted" aria-hidden>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-series-1" /> receita
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-series-2" /> meu gasto
        </span>
      </div>
      <ul aria-label={label} className="grid grid-flow-col auto-cols-fr gap-2">
        {months.map((month, index) => {
          const isActive = active === month.key;
          return (
            <li
              key={month.key}
              tabIndex={0}
              aria-label={`${month.label}: receita ${format(month.income)}, meu gasto ${format(month.expense)}, sobra ${formatLeftover(month.leftover)}${month.cash === undefined ? '' : `, nas contas ${formatLeftover(month.cash)}`}`}
              onPointerEnter={() => setActive(month.key)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(month.key)}
              onBlur={() => setActive(null)}
              className={clsx(
                'relative flex flex-col items-center gap-2 rounded-field px-1 pt-2 pb-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus',
                isActive && 'bg-raised',
              )}
            >
              <div className="flex h-40 w-full items-end justify-center gap-1">
                {[
                  { value: month.income, className: 'bg-series-1' },
                  { value: month.expense, className: 'bg-series-2' },
                ].map((bar, barIndex) => (
                  <motion.div
                    key={barIndex}
                    className={clsx('w-full origin-bottom rounded-t', bar.className)}
                    style={{
                      maxWidth: BAR_MAX_PX,
                      height: `${Math.max(0, (bar.value / max) * 100)}%`,
                    }}
                    initial={reduce ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: DURATION.bars,
                      delay: 0.1 + index * 0.06 + barIndex * 0.03,
                      ease: EASE_OUT,
                    }}
                  />
                ))}
              </div>
              <span className="text-xs font-semibold text-ink-muted">{month.label}</span>
              {/* No celular não cabe: a sobra e o saldo ficam no detalhe ao tocar. */}
              <span className="hidden text-center text-[11px] leading-tight sm:block">
                <span className="block text-ink-muted">sobra</span>
                <span
                  className={clsx(
                    'block font-semibold whitespace-nowrap tabular-nums',
                    month.leftover < 0 ? 'text-negative' : 'text-ink',
                  )}
                >
                  {formatLeftover(month.leftover)}
                </span>
              </span>
              {month.cash !== undefined && (
                <span className="hidden text-center text-[11px] leading-tight sm:block">
                  <span className="block text-ink-muted">nas contas</span>
                  <span
                    className={clsx(
                      'block font-semibold whitespace-nowrap tabular-nums',
                      month.cash < 0 ? 'text-negative' : 'text-ink',
                    )}
                  >
                    {formatLeftover(month.cash)}
                  </span>
                </span>
              )}
              {isActive && (
                <ChartTooltip left={50} title={month.label}>
                  <TooltipRow swatch="bg-series-1" value={format(month.income)} label="receita" />
                  <TooltipRow
                    swatch="bg-series-2"
                    value={format(month.expense)}
                    label="meu gasto"
                  />
                  <TooltipRow value={formatLeftover(month.leftover)} label="sobra" />
                  {month.cash !== undefined && (
                    <TooltipRow value={formatLeftover(month.cash)} label="nas contas" />
                  )}
                </ChartTooltip>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
