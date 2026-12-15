import { type KeyboardEvent, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { lastDayOf } from '@shared/lib/format';
import { WarningIcon } from '@shared/ui/icons';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { ChartTooltip } from './chart-tooltip';

/** `done`: já caiu; `due`: ainda vai cair; `late`: o dia passou e não caiu. */
export type IAgendaMarkStatus = 'done' | 'due' | 'late';

export interface IAgendaMark {
  readonly key: string;
  readonly day: number;
  /** `in` fica em cima da linha (o que entra); `out`, embaixo (o que sai). */
  readonly kind: 'in' | 'out';
  readonly status: IAgendaMarkStatus;
  readonly label: string;
  readonly cents: number;
}

/** Uma faixa a cada 24 px, para fora da linha. */
const LANE = 24;
/** Quantos dias um nome ocupa na faixa, antes de o próximo poder ficar ao lado. */
const LABEL_DAYS = 5;
const MAX_LANES = 3;
const TICK_DAYS = [1, 5, 10, 15, 20, 25] as const;

const STATUS_TEXT: Record<'in' | 'out', Record<IAgendaMarkStatus, string>> = {
  in: { done: 'chegou', due: 'prevista', late: 'atrasada' },
  out: { done: 'cobrada', due: 'prevista', late: 'atrasada' },
};

const MARK_CLASS: Record<'in' | 'out', Record<IAgendaMarkStatus, string>> = {
  in: {
    done: 'bg-good border-good',
    due: 'bg-surface border-good',
    late: 'bg-bad border-bad text-canvas',
  },
  out: {
    done: 'bg-ink border-ink',
    due: 'bg-surface border-ink',
    late: 'bg-bad border-bad text-canvas',
  },
};

/** Cada marca ganha a faixa mais perto da linha em que o nome cabe; o mesmo dia empilha. */
function lanesOf(marks: readonly IAgendaMark[]): Map<string, number> {
  const lanes = new Map<string, number>();
  for (const kind of ['in', 'out'] as const) {
    const lastDay: number[] = [];
    for (const mark of marks.filter((item) => item.kind === kind)) {
      let lane = lastDay.findIndex((day) => mark.day - day >= LABEL_DAYS);
      if (lane === -1) lane = lastDay.length < MAX_LANES ? lastDay.length : MAX_LANES - 1;
      lastDay[lane] = mark.day;
      lanes.set(mark.key, lane);
    }
  }
  return lanes;
}

/**
 * O mês numa faixa de 1 ao último dia, com uma marca em cada dia em que cai
 * uma conta fixa: cheia quando já caiu, vazada quando ainda vai cair,
 * vermelha com ícone quando atrasou. O que entra fica em cima da linha e o
 * que sai, embaixo. Hoje tem uma linha; o trecho até hoje, mais escuro. No
 * celular os nomes saem da faixa e vão para a lista embaixo. Ponteiro e foco
 * mostram o detalhe; as setas andam entre as marcas. A linha se desenha e as
 * marcas aparecem por dia, uma vez só.
 */
export function MonthAgenda({
  month,
  today,
  marks,
  format,
  label,
}: {
  /** `2026-12`. */
  readonly month: string;
  readonly today: string;
  /** Em ordem de dia. */
  readonly marks: readonly IAgendaMark[];
  readonly format: (cents: number) => string;
  readonly label: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const length = Number(lastDayOf(month).slice(8, 10));
  const xOf = (day: number): number => ((day - 1) / (length - 1)) * 100;
  const todayDay = today.startsWith(month)
    ? Number(today.slice(8, 10))
    : today > month
      ? length
      : 0;
  const lanes = lanesOf(marks);
  const lanesUsed = (kind: 'in' | 'out') =>
    Math.max(
      1,
      ...marks.filter((mark) => mark.kind === kind).map((mark) => lanes.get(mark.key)! + 1),
    );
  const top = lanesUsed('in') * LANE;
  const bottom = lanesUsed('out') * LANE;
  const line = top + 6;
  const height = line + 6 + bottom + 20;
  const shown = marks.find((mark) => mark.key === active);
  const tabbable = focusKey ?? marks[0]?.key;

  const describe = (mark: IAgendaMark): string =>
    `${mark.label} · dia ${mark.day} · ${STATUS_TEXT[mark.kind][mark.status]} · ${format(mark.cents)}`;

  const yOf = (mark: IAgendaMark): number => {
    const lane = lanes.get(mark.key)!;
    return mark.kind === 'in'
      ? line - 6 - lane * LANE - LANE / 2
      : line + 6 + lane * LANE + LANE / 2;
  };

  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const to = marks[Math.min(marks.length - 1, Math.max(0, index + step))];
    if (to) buttons.current.get(to.key)?.focus();
  };

  return (
    <div className="space-y-3">
      <div role="group" aria-label={label} className="relative mx-2" style={{ height }}>
        <motion.div
          aria-hidden
          className="absolute inset-x-0 h-0.5 origin-left rounded-full bg-line"
          style={{ top: line - 1 }}
          initial={reduce ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: DURATION.draw * 0.6, ease: EASE_OUT }}
        />
        {todayDay > 0 && (
          <>
            <motion.div
              aria-hidden
              className="absolute left-0 h-0.5 origin-left rounded-full bg-ink-muted"
              style={{ top: line - 1, width: `${xOf(todayDay)}%` }}
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: DURATION.draw * 0.6, ease: EASE_OUT }}
            />
            {today.startsWith(month) && (
              <div
                aria-hidden
                data-today
                className="absolute top-0 border-l border-dashed border-ink-muted/60"
                style={{ left: `${xOf(todayDay)}%`, height: height - 16 }}
              >
                <span className="absolute -bottom-4 -translate-x-1/2 text-[11px] font-semibold text-ink">
                  hoje
                </span>
              </div>
            )}
          </>
        )}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-4 text-[11px] text-ink-muted tabular-nums"
        >
          {[...TICK_DAYS, length]
            .filter((day) => Math.abs(day - todayDay) > 1 || !today.startsWith(month))
            .map((day) => (
              <span
                key={day}
                className="absolute -translate-x-1/2"
                style={{ left: `${xOf(day)}%` }}
              >
                {day}
              </span>
            ))}
        </div>

        {marks.map((mark, index) => {
          const x = xOf(mark.day);
          const y = yOf(mark);
          const flip = mark.day > length - LABEL_DAYS;
          return (
            <div key={mark.key}>
              <motion.button
                ref={(element) => {
                  if (element) buttons.current.set(mark.key, element);
                  else buttons.current.delete(mark.key);
                }}
                type="button"
                tabIndex={mark.key === tabbable ? 0 : -1}
                aria-label={describe(mark)}
                data-kind={mark.kind}
                data-status={mark.status}
                onKeyDown={(event) => move(event, index)}
                onPointerEnter={() => setActive(mark.key)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => {
                  setActive(mark.key);
                  setFocusKey(mark.key);
                }}
                onBlur={() => setActive(null)}
                initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.3 + mark.day * 0.02, ease: EASE_OUT }}
                className={clsx(
                  'absolute flex size-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                  MARK_CLASS[mark.kind][mark.status],
                  active === mark.key && 'ring-2 ring-ink/30',
                )}
                style={{ left: `${x}%`, top: y }}
              >
                {mark.status === 'late' && <WarningIcon className="size-2.5" strokeWidth={3} />}
              </motion.button>
              <span
                aria-hidden
                className={clsx(
                  'pointer-events-none absolute hidden max-w-28 -translate-y-1/2 truncate text-xs md:block',
                  mark.status === 'late' ? 'font-semibold text-bad' : 'text-ink-muted',
                )}
                style={
                  flip
                    ? { right: `calc(${100 - x}% + 12px)`, top: y }
                    : { left: `calc(${x}% + 12px)`, top: y }
                }
              >
                {mark.label}
              </span>
            </div>
          );
        })}

        {shown && (
          <ChartTooltip left={xOf(shown.day)} top={((yOf(shown) - 10) / height) * 100}>
            <p className="font-semibold">{shown.label}</p>
            <p className="opacity-80">
              dia {shown.day} · {STATUS_TEXT[shown.kind][shown.status]}
            </p>
            <p className="font-bold whitespace-nowrap tabular-nums">{format(shown.cents)}</p>
          </ChartTooltip>
        )}
      </div>

      <ol aria-hidden className="space-y-1 text-sm md:hidden">
        {marks.map((mark) => (
          <li key={mark.key} className="flex items-center gap-2">
            <span
              className={clsx(
                'flex size-3 shrink-0 items-center justify-center rounded-full border-2',
                MARK_CLASS[mark.kind][mark.status],
              )}
            />
            <span className="w-11 shrink-0 text-ink-muted tabular-nums">dia {mark.day}</span>
            <span
              className={clsx(
                'min-w-0 truncate',
                mark.status === 'late' && 'font-semibold text-bad',
              )}
            >
              {mark.label}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted" aria-hidden>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-ink" /> já caiu
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-ink" /> vai cair
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-bad" /> atrasou
        </span>
        <span>entradas em cima, saídas embaixo</span>
      </div>
    </div>
  );
}
