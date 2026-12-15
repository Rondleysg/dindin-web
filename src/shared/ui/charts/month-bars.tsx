import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { DURATION, EASE_OUT, STAGGER } from '@shared/ui/motion/presets';

export type IMonthBarKind = 'past' | 'current' | 'future';

export interface IMonthBar {
  /** `2027-01`. */
  readonly key: string;
  /** O nome curto, como `jan/27`. */
  readonly label: string;
  readonly cents: number;
  /** Passado (cheio e apagado), o de agora (na cor) ou o que ainda vem (hachurado). */
  readonly kind: IMonthBarKind;
  /** O estado em palavras, para o detalhe: "paga", "aberta", "futura". */
  readonly state: string;
  readonly href: string;
}

const HATCH = 'bg-[repeating-linear-gradient(45deg,currentColor_0_2px,transparent_2px_6px)]';

const FILL: Record<IMonthBarKind, string> = {
  past: 'bg-ink-muted/45',
  current: 'bg-series-1',
  future: `${HATCH} text-ink-muted/45 border-2 border-b-0 border-dashed border-ink-muted/50`,
};

/**
 * Um mês por barra, com a altura do total: dá para ver de relance se o valor
 * está subindo. Cada barra é um link; a da tela fica sobre o amarelo. A
 * faixa rola quando não cabe e abre centrada na barra da tela. As barras
 * crescem da base uma vez só: trocar de mês não anima de novo.
 */
export function MonthBars({
  months,
  selected,
  format,
  label,
}: {
  readonly months: readonly IMonthBar[];
  readonly selected: string;
  readonly format: (cents: number) => string;
  readonly label: string;
}) {
  const reduce = useReducedMotion();
  const navRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(1, ...months.map((month) => month.cents));
  const shown = months.find((month) => month.key === (active ?? selected));

  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current) return;
    nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [selected, months.length]);

  if (months.length === 0) return null;
  const grow = (delay: number) => ({
    hidden: { scaleY: 0 },
    shown: { scaleY: 1, transition: { duration: DURATION.bars, delay, ease: EASE_OUT } },
  });

  return (
    <div className="space-y-2">
      <nav ref={navRef} aria-label={label} className="-mx-1 overflow-x-auto px-1">
        <motion.ul
          initial={reduce ? false : 'hidden'}
          animate="shown"
          className="flex min-w-full gap-1"
        >
          {months.map((month, index) => {
            const isSelected = month.key === selected;
            return (
              <li key={month.key} className="min-w-12 flex-1">
                <Link
                  to={month.href}
                  aria-current={isSelected ? 'page' : undefined}
                  aria-label={`${month.label}: ${format(month.cents)}, ${month.state}`}
                  data-kind={month.kind}
                  onPointerEnter={() => setActive(month.key)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(month.key)}
                  onBlur={() => setActive(null)}
                  className={clsx(
                    'flex flex-col items-center gap-1.5 rounded-field px-1.5 pt-2 pb-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-focus',
                    isSelected ? 'bg-brand text-on-brand' : 'hover:bg-raised',
                  )}
                >
                  <span className="flex h-20 w-full items-end justify-center">
                    {month.cents > 0 && (
                      <motion.span
                        aria-hidden
                        variants={grow(index * STAGGER.bars)}
                        className={clsx(
                          'block w-full max-w-7 origin-bottom rounded-t',
                          isSelected && month.kind !== 'future' ? 'bg-on-brand' : FILL[month.kind],
                          isSelected &&
                            month.kind === 'future' &&
                            'border-on-brand/50 text-on-brand/40',
                        )}
                        style={{ height: `${Math.max(4, (month.cents / max) * 100)}%` }}
                      />
                    )}
                  </span>
                  <span
                    className={clsx(
                      'text-xs whitespace-nowrap',
                      isSelected ? 'font-bold' : 'text-ink-muted',
                    )}
                  >
                    {month.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </motion.ul>
      </nav>
      {shown && (
        <p role="status" className="text-sm text-ink-muted">
          <span className="font-semibold text-ink">{shown.label}</span> ·{' '}
          <span className="tabular-nums">{format(shown.cents)}</span> · {shown.state}
        </p>
      )}
    </div>
  );
}
