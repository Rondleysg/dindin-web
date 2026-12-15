import { type KeyboardEvent, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { WarningIcon } from '@shared/ui/icons';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { ChartTooltip } from './chart-tooltip';

/** `done`: veio; `due`: ainda vai vir; `late`: o dia passou; `missed`: o mês acabou e não veio. */
export type IAmountStatus = 'done' | 'due' | 'late' | 'missed';

export interface IAmountMonth {
  /** `2026-12`. */
  readonly month: string;
  /** O nome curto do mês, no eixo: "nov", "dez/25". */
  readonly name: string;
  readonly status: IAmountStatus;
  /** O real, quando veio; o esperado, quando não. */
  readonly cents: number;
  /** Passou do esperado além da tolerância: a barra ganha o tom de atenção. */
  readonly high?: boolean;
  /** A situação em palavras, no detalhe: "cobrada em 06/12". */
  readonly text: string;
}

/** A altura das barras, em px. */
const HEIGHT = 56;

/**
 * Uma barra por mês com o valor que veio, contra uma linha do valor
 * esperado. A barra prevista é tracejada; o mês que não veio fica sem barra,
 * com o ícone de alerta; a que passou do esperado ganha o tom de atenção.
 * Pequeno, sem eixo de valor: o valor de cada mês aparece no ponteiro e no
 * foco, e as setas andam entre os meses. As barras crescem da base ao
 * aparecer, uma vez só.
 */
export function AmountHistory({
  months,
  expectedCents,
  format,
  label,
}: {
  readonly months: readonly IAmountMonth[];
  readonly expectedCents: number;
  readonly format: (cents: number) => string;
  readonly label: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(months.length - 1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const max = Math.max(1, expectedCents, ...months.map((month) => month.cents)) * 1.1;
  const heightOf = (cents: number) => Math.max(3, (cents / max) * HEIGHT);
  const shown = active === null ? null : months[active];

  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    buttons.current[Math.min(months.length - 1, Math.max(0, index + step))]?.focus();
  };

  return (
    <div role="group" aria-label={label} className="relative">
      <div className="relative flex items-end gap-1.5" style={{ height: HEIGHT }}>
        <span
          aria-hidden
          data-expected
          className="absolute inset-x-0 border-t border-dashed border-ink-muted/60"
          style={{ bottom: heightOf(expectedCents) }}
        />
        {months.map((month, index) => (
          <button
            key={month.month}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            tabIndex={index === focusIndex ? 0 : -1}
            aria-label={`${month.name}: ${month.text}${month.status === 'missed' ? '' : `, ${format(month.cents)}`}`}
            data-status={month.status}
            data-high={month.high || undefined}
            onKeyDown={(event) => move(event, index)}
            onPointerEnter={() => setActive(index)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => {
              setActive(index);
              setFocusIndex(index);
            }}
            onBlur={() => setActive(null)}
            className="relative flex h-full min-w-0 flex-1 items-end justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {month.status === 'missed' ? (
              <WarningIcon aria-hidden className="mb-0.5 size-4 text-bad" strokeWidth={2.4} />
            ) : (
              <motion.span
                aria-hidden
                className={clsx(
                  'block w-full max-w-6 origin-bottom rounded-t-md',
                  month.status === 'done' && (month.high ? 'bg-attention' : 'bg-ink-muted/70'),
                  month.status === 'due' && 'border-2 border-b-0 border-dashed border-ink-muted/60',
                  month.status === 'late' && 'border-2 border-b-0 border-dashed border-bad',
                  active === index && 'brightness-110',
                )}
                style={{ height: heightOf(month.cents) }}
                initial={reduce ? false : { scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ duration: DURATION.bars, delay: index * 0.04, ease: EASE_OUT }}
              />
            )}
          </button>
        ))}
      </div>
      <div aria-hidden className="mt-1 flex gap-1.5 text-[11px] text-ink-muted">
        {months.map((month) => (
          <span key={month.month} className="min-w-0 flex-1 truncate text-center">
            {month.name}
          </span>
        ))}
      </div>
      {shown && active !== null && (
        <ChartTooltip left={((active + 0.5) / months.length) * 100}>
          <p className="font-semibold">{shown.name}</p>
          <p className="opacity-80">{shown.text}</p>
          {shown.status !== 'missed' && (
            <p className="font-bold whitespace-nowrap tabular-nums">{format(shown.cents)}</p>
          )}
        </ChartTooltip>
      )}
    </div>
  );
}
