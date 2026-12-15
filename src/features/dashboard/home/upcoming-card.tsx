import { Link } from 'react-router';
import { formatRelativeDay, toCivilDate } from '@shared/lib/format';
import { type IDashboard, type IUpcomingItem } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { upcomingConclusion } from './conclusions';

/** Para onde cada item leva. */
function hrefOf(item: IUpcomingItem): string {
  const { ref } = item;
  if (item.kind === 'BILL' && ref.cardId && ref.month) return `/cartoes/${ref.cardId}/${ref.month}`;
  if (item.kind === 'LOAN' && ref.loanId) return `/emprestimos/${ref.loanId}`;
  if (item.kind === 'PERSON' && ref.personId) return `/pessoas/${ref.personId}`;
  return '/recorrentes';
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
  const { formatCents } = useMoneyFormat();
  return (
    <Panel
      title="próximos 7 dias"
      conclusion={upcomingConclusion(upcoming, formatCents)}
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
                  <span className="w-16 shrink-0 text-xs font-semibold text-ink-muted">
                    {formatRelativeDay(item.date, today)}
                  </span>
                  <span className="truncate">{item.title}</span>
                </span>
                <Money
                  cents={item.amountCents}
                  signed
                  meaning={item.amountCents > 0 ? 'good' : undefined}
                  className="shrink-0"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
