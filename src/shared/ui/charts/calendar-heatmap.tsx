import { type KeyboardEvent, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { formatDayHeading, lastDayOf, plural } from '@shared/lib/format';
import { EASE_OUT } from '@shared/ui/motion/presets';

export interface IHeatDay {
  /** `2026-12-05`. */
  readonly date: string;
  /** O que saiu, positivo: é o que dá a cor. */
  readonly cents: number;
  readonly inCents: number;
  readonly count: number;
}

const WEEKDAYS = ['d', 's', 't', 'q', 'q', 's', 's'] as const;

/** 0 = nada saiu; 1 a 4 = até 25%, 50%, 75% e 100% do dia mais caro. */
const LEVEL = [
  'bg-raised',
  'bg-series-1/20',
  'bg-series-1/40',
  'bg-series-1/65',
  'bg-series-1 text-canvas',
] as const;

function levelOf(cents: number, max: number): number {
  if (cents <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((cents / max) * 4)));
}

/** A onda da primeira carga: 20 ms por diagonal, no máximo 600 ms. */
const WAVE = 0.02;
const WAVE_MAX = 0.6;

/**
 * O mês numa grade de calendário (domingo a sábado), cada dia mais forte
 * quanto mais saiu. Um ponto marca o dia com entrada; hoje tem contorno; o
 * futuro, borda tracejada; o dia escolhido, o contorno amarelo. Clicar
 * escolhe o dia e clicar de novo volta ao mês. As setas andam entre os dias
 * (cima e baixo, uma semana). As células aparecem em onda uma vez só: trocar
 * de mês só troca as cores.
 */
export function CalendarHeatmap({
  month,
  days,
  today,
  selected,
  onSelect,
  format,
  label,
}: {
  /** `2026-12`. */
  readonly month: string;
  readonly days: readonly IHeatDay[];
  readonly today: string;
  readonly selected: string | null;
  readonly onSelect: (date: string | null) => void;
  readonly format: (cents: number) => string;
  readonly label: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const length = Number(lastDayOf(month).slice(8, 10));
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  const offset = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const byDate = new Map(days.map((day) => [day.date, day]));
  const dateOf = (day: number): string => `${month}-${String(day).padStart(2, '0')}`;
  const max = Math.max(0, ...days.map((day) => day.cents));
  const top = days.reduce<IHeatDay | null>(
    (best, day) => (day.cents > 0 && (!best || day.cents > best.cents) ? day : best),
    null,
  );
  const focusDay = selected ?? (today.startsWith(month) ? today : dateOf(1));
  const shownDate = active ?? selected ?? top?.date ?? null;
  const shown = shownDate
    ? (byDate.get(shownDate) ?? { date: shownDate, cents: 0, inCents: 0, count: 0 })
    : null;

  const describe = (day: IHeatDay): string =>
    day.count === 0
      ? 'nenhum lançamento'
      : [
          `saiu ${format(day.cents)}`,
          ...(day.inCents > 0 ? [`entrou ${format(day.inCents)}`] : []),
          plural(day.count, 'lançamento', 'lançamentos'),
        ].join(' · ');

  const move = (event: KeyboardEvent<HTMLButtonElement>, day: number): void => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const to = Math.min(length, Math.max(1, day + step));
    buttons.current[to - 1]?.focus();
  };

  return (
    <div className="space-y-3">
      <div role="group" aria-label={label} className="space-y-1.5">
        <div
          aria-hidden
          className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-ink-muted"
        >
          {WEEKDAYS.map((weekday, index) => (
            <span key={index}>{weekday}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: offset }, (_, index) => (
            <span key={`blank-${index}`} aria-hidden />
          ))}
          {Array.from({ length }, (_, index) => {
            const number = index + 1;
            const date = dateOf(number);
            const day = byDate.get(date) ?? { date, cents: 0, inCents: 0, count: 0 };
            const level = levelOf(day.cents, max);
            const cell = offset + index;
            const diagonal = Math.floor(cell / 7) + (cell % 7);
            return (
              <motion.button
                // A posição, não a data: trocar de mês reaproveita a célula e não anima de novo.
                key={index}
                ref={(element) => {
                  buttons.current[index] = element;
                }}
                type="button"
                tabIndex={date === focusDay ? 0 : -1}
                aria-label={`${formatDayHeading(date)}: ${describe(day)}`}
                aria-pressed={selected === date}
                data-level={level}
                data-today={date === today || undefined}
                onClick={() => onSelect(selected === date ? null : date)}
                onKeyDown={(event) => move(event, number)}
                onPointerEnter={() => setActive(date)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(date)}
                onBlur={() => setActive(null)}
                initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.3,
                  delay: Math.min(WAVE_MAX, diagonal * WAVE),
                  ease: EASE_OUT,
                }}
                className={clsx(
                  'relative flex aspect-square items-start justify-start rounded-lg p-1.5 text-[11px] font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                  LEVEL[level],
                  level < 4 && 'text-ink-muted',
                  date > today && 'border border-dashed border-ink-muted/50',
                  date === today && 'ring-1 ring-ink ring-inset',
                  selected === date && 'outline-3 outline-offset-1 outline-brand',
                )}
              >
                {number}
                {day.inCents > 0 && (
                  <span
                    aria-hidden
                    className="absolute right-1.5 bottom-1.5 size-1.5 rounded-full bg-good"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5" aria-hidden>
          menos
          {LEVEL.map((className, index) => (
            <span key={index} className={clsx('size-3 rounded-sm', className)} />
          ))}
          mais
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-1.5 rounded-full bg-good" /> teve entrada
        </span>
      </div>
      {shown && (
        <p role="status" className="text-sm text-ink-muted">
          <span className="font-semibold text-ink">{formatDayHeading(shown.date)}</span> ·{' '}
          {describe(shown)}
        </p>
      )}
    </div>
  );
}
