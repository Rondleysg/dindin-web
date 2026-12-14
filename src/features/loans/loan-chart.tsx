import { clsx } from 'clsx';
import { formatShortMonth, toCivilDate } from '@shared/lib/format';
import { type ILoanPortfolio } from './loans-api';
import { useMoneyFormat } from '@shared/ui/use-money-format';

const HEIGHT = 160;
const BAR_GAP = 0.25;

/**
 * O fluxo mês a mês: o previsto (barra clara) e o recebido (barra escura).
 * Um SVG simples, que o início novo vai trocar pelos gráficos animados.
 */
export function LoanChart({ months }: { readonly months: ILoanPortfolio['monthly'] }) {
  const { formatCents } = useMoneyFormat();
  if (months.length === 0) return null;
  const currentMonth = toCivilDate().slice(0, 7);
  const currentYear = currentMonth.slice(0, 4);
  const max = Math.max(1, ...months.flatMap((m) => [m.expectedCents, m.receivedCents]));
  const slot = 100 / months.length;
  const barWidth = (slot * (1 - BAR_GAP)) / 2;
  const heightOf = (cents: number) => (cents / max) * HEIGHT;

  return (
    <figure className="space-y-3">
      <svg
        role="img"
        aria-label="previsto e recebido por mês"
        viewBox={`0 0 100 ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-40 w-full"
      >
        {months.map((m, index) => {
          const x = index * slot + (slot * BAR_GAP) / 2;
          return (
            <g key={m.month}>
              <title>
                {`${formatShortMonth(m.month, currentYear)}: previsto ${formatCents(
                  m.expectedCents,
                )}, recebido ${formatCents(m.receivedCents)}`}
              </title>
              <rect
                x={x}
                y={HEIGHT - heightOf(m.expectedCents)}
                width={barWidth}
                height={heightOf(m.expectedCents)}
                rx={0.6}
                className="fill-line"
              />
              <rect
                x={x + barWidth}
                y={HEIGHT - heightOf(m.receivedCents)}
                width={barWidth}
                height={heightOf(m.receivedCents)}
                rx={0.6}
                className={m.month > currentMonth ? 'fill-ink/40' : 'fill-ink'}
              />
            </g>
          );
        })}
      </svg>
      <div
        className="grid text-center text-[11px] text-ink-muted"
        style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
        aria-hidden
      >
        {months.map((m, index) => (
          <span
            key={m.month}
            className={clsx(
              'whitespace-nowrap',
              m.month === currentMonth && 'font-bold text-ink',
              // No celular não cabem todos: um mês sim, outro não, e sempre o atual.
              index % 2 === 1 && m.month !== currentMonth && 'max-sm:invisible',
            )}
          >
            {formatShortMonth(m.month, currentYear)}
          </span>
        ))}
      </div>
      <figcaption className="flex gap-4 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-line" /> previsto
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-ink" /> recebido
        </span>
      </figcaption>
    </figure>
  );
}
