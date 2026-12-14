import { Link } from 'react-router';
import { clsx } from 'clsx';
import { formatShortDate, toCivilDate } from '@shared/lib/format';
import { type IDashboard, type IUpcomingItem } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { Money } from '@shared/ui/money';

/** Para onde cada item leva. */
function hrefOf(item: IUpcomingItem): string {
  const { ref } = item;
  if (item.kind === 'BILL' && ref.cardId && ref.month) return `/cartoes/${ref.cardId}/${ref.month}`;
  if (item.kind === 'LOAN' && ref.loanId) return `/emprestimos/${ref.loanId}`;
  if (item.kind === 'PERSON' && ref.personId) return `/pessoas/${ref.personId}`;
  return '/recorrentes';
}

/** `hoje`, `amanhã` ou a data. */
function dayLabel(date: string, today: string): string {
  if (date === today) return 'hoje';
  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  if (date === tomorrow.toISOString().slice(0, 10)) return 'amanhã';
  return formatShortDate(date);
}

/** A agenda de hoje a 6 dias: o que vence, o que entra e o que sai. */
export function UpcomingCard({
  upcoming,
  className,
}: {
  readonly upcoming: IDashboard['upcoming'];
  readonly className?: string;
}) {
  const today = toCivilDate();
  return (
    <Panel
      title="próximos 7 dias"
      axis="de hoje a 6 dias, seja qual for o mês"
      className={className}
    >
      <div className="flex gap-6 text-sm">
        <p>
          <span className="block text-xs text-ink-muted">entra</span>
          <span className="font-bold tabular-nums">
            <Money cents={upcoming.inCents} />
          </span>
        </p>
        <p>
          <span className="block text-xs text-ink-muted">sai</span>
          <span className="font-bold tabular-nums">
            <Money cents={upcoming.outCents} />
          </span>
        </p>
      </div>
      {upcoming.items.length === 0 ? (
        <p className="text-sm text-ink-muted">nada previsto para os próximos 7 dias.</p>
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {upcoming.items.map((item, index) => (
            <li key={`${item.date}-${item.kind}-${item.title}-${index}`}>
              <Link
                to={hrefOf(item)}
                className="flex items-center justify-between gap-3 rounded-field px-2 py-1.5 text-sm hover:bg-raised"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="w-14 shrink-0 text-xs font-semibold text-ink-muted">
                    {dayLabel(item.date, today)}
                  </span>
                  <span className="truncate">{item.title}</span>
                </span>
                <span
                  className={clsx('shrink-0 tabular-nums', item.amountCents > 0 && 'text-positive')}
                >
                  <Money cents={item.amountCents} signed />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
