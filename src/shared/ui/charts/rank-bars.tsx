import { type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { clsx } from 'clsx';
import { DURATION, EASE_OUT, STAGGER } from '@shared/ui/motion/presets';
import { type Status, StatusBadge } from '@shared/ui/status-badge';

export interface IRankItem {
  readonly key: string;
  readonly label: string;
  readonly cents: number;
  /** Uma linha de apoio embaixo do nome. Quebra linha em vez de cortar. */
  readonly hint?: ReactNode;
  /** Uma etiqueta de estado, como "R$ 123,45 atrasado". */
  readonly status?: { readonly status: Status; readonly text: ReactNode };
  /** O nome vira link para cá. */
  readonly to?: string;
  /**
   * Troca o valor escrito ("em dia", "crédito de R$ 12,34"). O item fica sem
   * barra e vai para o fim, na ordem em que chegou.
   */
  readonly value?: ReactNode;
}

/**
 * Um ranking: do maior para o menor, com o nome à esquerda, a barra no meio
 * e o valor escrito no fim. Quem está em zero, ou tem o valor trocado, vai
 * para o fim, sem barra.
 * No celular, a barra vai para baixo do nome.
 */
export function RankBars({
  items,
  format,
  label,
  barClassName = 'bg-series-3',
}: {
  readonly items: readonly IRankItem[];
  readonly format: (cents: number) => string;
  readonly label: string;
  readonly barClassName?: string;
}) {
  const reduce = useReducedMotion();
  const sorted = [
    ...items.filter((item) => item.value === undefined).sort((a, b) => b.cents - a.cents),
    ...items.filter((item) => item.value !== undefined),
  ];
  const max = Math.max(
    1,
    ...sorted.filter((item) => item.value === undefined).map((item) => item.cents),
  );
  const inView = reduce
    ? { initial: false as const }
    : { initial: 'hidden', whileInView: 'shown', viewport: { once: true, margin: '-10%' } };

  return (
    <motion.ol {...inView} aria-label={label} className="space-y-4">
      {sorted.map((item, index) => (
        <li
          key={item.key}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]"
        >
          <div className="col-start-1 row-start-1 min-w-0">
            <p className="truncate font-semibold">
              {item.to ? (
                <Link
                  to={item.to}
                  className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus"
                >
                  {item.label}
                </Link>
              ) : (
                item.label
              )}
            </p>
            {item.hint && <p className="text-xs text-ink-muted">{item.hint}</p>}
          </div>
          <div className="col-span-2 row-start-2 h-2.5 overflow-hidden rounded-full bg-raised sm:col-span-1 sm:row-start-1 sm:col-start-2">
            {item.cents > 0 && item.value === undefined && (
              <motion.div
                aria-hidden
                className={clsx('h-full origin-left rounded-full', barClassName)}
                style={{ width: `${(item.cents / max) * 100}%` }}
                variants={{
                  hidden: { scaleX: 0 },
                  shown: {
                    scaleX: 1,
                    transition: {
                      duration: DURATION.bars,
                      delay: index * STAGGER.bars * 2,
                      ease: EASE_OUT,
                    },
                  },
                }}
              />
            )}
          </div>
          <div className="col-start-2 row-start-1 flex flex-col items-end gap-1 sm:col-start-3">
            <span className="font-bold whitespace-nowrap tabular-nums">
              {item.value ?? format(item.cents)}
            </span>
            {item.status && (
              <StatusBadge status={item.status.status}>{item.status.text}</StatusBadge>
            )}
          </div>
        </li>
      ))}
    </motion.ol>
  );
}
