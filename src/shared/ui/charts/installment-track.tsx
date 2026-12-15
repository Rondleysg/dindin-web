import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { formatRelativeDay, formatShortDate } from '@shared/lib/format';
import { AttentionIcon, CheckIcon, WarningIcon } from '@shared/ui/icons';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';

export type ITrackStatus = 'PAID' | 'PARTIAL' | 'OVERDUE' | 'PENDING';

export interface ITrackItem {
  readonly key: string;
  /** `3ª`. */
  readonly label: string;
  /** `2026-12-07`. */
  readonly date: string;
  readonly cents: number;
  readonly paidCents: number;
  readonly status: ITrackStatus;
  /** Como dizer a data, no lugar do dia: `jan/27` numa parcela de fatura. */
  readonly dateLabel?: string;
}

const STATUS_WORD: Record<ITrackStatus, string> = {
  PAID: 'paga',
  PARTIAL: 'parcial',
  OVERDUE: 'atrasada',
  PENDING: 'a vencer',
};

/** Até quantas parcelas cabem na largura; acima disso, a trilha rola. */
const FIT = 16;

/** As cores de cada estado, no card amarelo ou num card comum. */
const DOT: Record<'brand' | 'surface', Record<ITrackStatus, string>> = {
  brand: {
    PAID: 'bg-on-brand text-brand',
    PARTIAL: 'bg-on-brand/45 text-on-brand',
    OVERDUE: 'bg-bad text-white',
    PENDING: 'border-2 border-dashed border-on-brand/50',
  },
  surface: {
    PAID: 'bg-good text-white',
    PARTIAL: 'bg-attention text-white',
    OVERDUE: 'bg-bad text-white',
    PENDING: 'border-2 border-dashed border-ink-muted/50',
  },
};

const ICON: Partial<Record<ITrackStatus, typeof CheckIcon>> = {
  PAID: CheckIcon,
  PARTIAL: AttentionIcon,
  OVERDUE: WarningIcon,
};

const dateOf = (item: ITrackItem): string => item.dateLabel ?? formatShortDate(item.date);

/** Onde fica o "hoje": entre a última parcela até hoje e a primeira depois. */
function todayIndex(items: readonly ITrackItem[], today: string): number {
  const after = items.findIndex((item) => item.date > today);
  return after === -1 ? items.length : after;
}

/**
 * As parcelas em fila: uma bolinha por parcela, com ícone e cor do estado
 * (paga, parcial, atrasada, a vencer), ligadas por uma linha cheia até a
 * última paga e tracejada depois. Um marcador diz onde está hoje. Passar,
 * tocar ou andar com as setas mostra o detalhe da parcela embaixo; sem
 * nada escolhido, ele mostra a próxima a pagar. Com `current`, a parcela
 * dessa chave ganha um anel (a da fatura na tela, por exemplo).
 */
export function InstallmentTrack({
  items,
  today,
  format,
  label,
  tone = 'surface',
  words,
  current,
}: {
  readonly items: readonly ITrackItem[];
  readonly today: string;
  readonly format: (cents: number) => string;
  readonly label: string;
  readonly tone?: 'brand' | 'surface';
  /** Outras palavras para os estados, como "lançada" no lugar de "paga". */
  readonly words?: Partial<Record<ITrackStatus, string>>;
  readonly current?: string;
}) {
  const word = (status: ITrackStatus): string => words?.[status] ?? STATUS_WORD[status];
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const count = items.length;
  const nowAt = todayIndex(items, today);
  const scrolls = count > FIT;

  // Muitas parcelas: abre mostrando a de hoje.
  useEffect(() => {
    const box = scroller.current;
    if (!box || !scrolls) return;
    box.scrollLeft = Math.max(0, (nowAt / count) * box.scrollWidth - box.clientWidth / 2);
  }, [scrolls, nowAt, count]);

  if (count === 0) return null;

  const center = (index: number): number => ((index + 0.5) / count) * 100;
  let lastDone = -1;
  items.forEach((item, index) => {
    if (item.status === 'PAID' || item.status === 'PARTIAL') lastDone = index;
  });
  const next = items.find((item) => item.status !== 'PAID');
  const shown = active === null ? next : items[active];
  const muted = tone === 'brand' ? 'opacity-70' : 'text-ink-muted';
  const line = tone === 'brand' ? 'border-on-brand' : 'border-ink-muted';

  const step = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const from = active ?? Math.min(count - 1, Math.max(0, nowAt - 1));
    const to = from + (event.key === 'ArrowRight' ? 1 : -1);
    setActive(Math.min(count - 1, Math.max(0, to)));
  };

  return (
    <div className="space-y-2">
      <div
        ref={scroller}
        role="group"
        aria-label={label}
        tabIndex={0}
        onKeyDown={step}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
        className={clsx(
          'rounded-field outline-none focus-visible:ring-2 focus-visible:ring-focus',
          scrolls && 'overflow-x-auto',
        )}
      >
        <div
          className="relative pt-6 pb-1"
          style={scrolls ? { width: `${count * 2.5}rem` } : undefined}
        >
          {/* A linha: cheia até a última paga, tracejada depois. */}
          {lastDone > 0 && (
            <motion.span
              aria-hidden
              className={clsx(
                'absolute top-[calc(1.5rem+0.875rem)] h-0 origin-left border-t-2',
                line,
              )}
              style={{ left: `${center(0)}%`, width: `${center(lastDone) - center(0)}%` }}
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: DURATION.draw, ease: EASE_OUT }}
            />
          )}
          {lastDone < count - 1 && (
            <span
              aria-hidden
              className={clsx(
                'absolute top-[calc(1.5rem+0.875rem)] h-0 border-t-2 border-dashed opacity-50',
                line,
              )}
              style={{
                left: `${center(Math.max(0, lastDone))}%`,
                width: `${center(count - 1) - center(Math.max(0, lastDone))}%`,
              }}
            />
          )}
          {/* Hoje: entre a última parcela que já venceu e a próxima. */}
          <span
            aria-hidden
            className={clsx('absolute top-0 bottom-0 border-l border-dashed', line)}
            style={{ left: `${(nowAt / count) * 100}%` }}
          >
            <span
              className={clsx(
                'absolute top-0 -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap',
                muted,
              )}
            >
              hoje
            </span>
          </span>
          <ol
            className="relative grid"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {items.map((item, index) => {
              const Icon = ICON[item.status];
              return (
                <li key={item.key} className="flex justify-center">
                  <motion.button
                    type="button"
                    tabIndex={-1}
                    aria-label={`${item.label}, ${dateOf(item)}, ${format(item.cents)}, ${word(item.status)}`}
                    data-status={item.status}
                    onPointerEnter={() => setActive(index)}
                    onClick={() => setActive((now) => (now === index ? null : index))}
                    className={clsx(
                      'grid size-7 place-items-center rounded-full transition-transform',
                      DOT[tone][item.status],
                      tone === 'brand' && item.status === 'PENDING' && 'bg-brand',
                      tone === 'surface' && item.status === 'PENDING' && 'bg-surface',
                      active === index && 'scale-125',
                      current === item.key && 'outline-2 outline-offset-2 outline-brand',
                    )}
                    initial={reduce ? false : { scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{
                      delay: 0.2 + index * Math.min(0.06, 0.6 / count),
                      type: 'spring',
                      stiffness: 400,
                      damping: 22,
                    }}
                  >
                    {Icon && <Icon className="size-4" strokeWidth={2.6} />}
                  </motion.button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div className={clsx('flex justify-between text-[11px]', muted)} aria-hidden>
        <span>{dateOf(items[0]!)}</span>
        <span>{dateOf(items[count - 1]!)}</span>
      </div>
      {shown && (
        <p role="status" className="text-sm">
          <span className="font-bold">
            {active === null ? 'próxima: ' : ''}
            {shown.label}
          </span>{' '}
          · {shown.dateLabel ?? (shown.date === today ? 'hoje' : formatShortDate(shown.date))}
          {active === null &&
            !shown.dateLabel &&
            shown.date > today &&
            ` (${formatRelativeDay(shown.date, today)})`}{' '}
          · <span className="font-semibold tabular-nums">{format(shown.cents)}</span> ·{' '}
          {word(shown.status)}
          {shown.paidCents > 0 && shown.status !== 'PAID' && (
            <>
              {' '}
              · pagou <span className="tabular-nums">{format(shown.paidCents)}</span>
            </>
          )}
        </p>
      )}
    </div>
  );
}
