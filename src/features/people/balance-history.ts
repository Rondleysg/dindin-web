import { type IProjectionMark, type IProjectionPoint } from '@shared/ui/charts';
import { type IPersonDetail, type IScheduleEntry } from './people-api';

export interface IBalanceHistory {
  /** O realizado: do início até hoje, um ponto por dia com evento. */
  readonly points: readonly IProjectionPoint[];
  /** O que ainda vai vencer, somado a partir do saldo de hoje. */
  readonly projected: readonly IProjectionPoint[];
  readonly marks: readonly IProjectionMark[];
  /** O saldo de hoje: o que venceu e não foi pago. */
  readonly nowCents: number;
  /** O que ainda vai vencer, somado. */
  readonly aheadCents: number;
  /** O último vencimento, quando há algo a vencer. */
  readonly lastDue: string | null;
  /** Desde quando o saldo está acima de zero, sem voltar a zero. */
  readonly owingSince: string | null;
  /** Desde quando o saldo está em zero. */
  readonly settledSince: string | null;
}

interface IEvent {
  readonly date: string;
  readonly cents: number;
  readonly label: string;
}

function dayBefore(civil: string): string {
  const date = new Date(`${civil}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function entryLabel(entry: IScheduleEntry): string {
  const installment = entry.installment
    ? ` ${entry.installment.number}/${entry.installment.total}`
    : '';
  return `${entry.amountCents < 0 ? 'estorno' : 'venceu'}: ${entry.description}${installment}`;
}

/** Soma os eventos por dia, em ordem, a partir de `startCents`. */
function accumulate(events: readonly IEvent[], startCents: number): IProjectionPoint[] {
  const byDate = new Map<string, number>();
  for (const event of events) byDate.set(event.date, (byDate.get(event.date) ?? 0) + event.cents);
  let running = startCents;
  return [...byDate.keys()].sort().map((date) => {
    running += byDate.get(date)!;
    return { date, cents: running };
  });
}

/**
 * O saldo da pessoa ao longo do tempo, montado com o que a rota da pessoa já
 * devolve: começa no saldo inicial (na data de início, ou no dia antes do
 * primeiro evento), sobe quando uma parte vence, desce quando ela paga, e
 * segue tracejado pelas partes que ainda vão vencer. O saldo de hoje bate com
 * o da API: `outstandingCents - upcomingCents`.
 */
export function balanceHistory(detail: IPersonDetail, today: string): IBalanceHistory {
  const opening = detail.person.balance.openingCents;
  const past: IEvent[] = [
    ...detail.schedule
      .filter((entry) => entry.dueDate <= today)
      .map((entry) => ({
        date: entry.dueDate,
        cents: entry.amountCents,
        label: entryLabel(entry),
      })),
    ...detail.repayments
      .filter((repayment) => repayment.date <= today)
      .map((repayment) => ({
        date: repayment.date,
        cents: -repayment.amountCents,
        label: `pagou: ${repayment.description}`,
      })),
  ];
  const future: IEvent[] = detail.schedule
    .filter((entry) => entry.dueDate > today)
    .map((entry) => ({ date: entry.dueDate, cents: entry.amountCents, label: entryLabel(entry) }));

  const firstEvent = [...past, ...future].map((event) => event.date).sort()[0];
  const candidates = [detail.startDate, firstEvent && dayBefore(firstEvent)].filter(
    (date): date is string => Boolean(date),
  );
  const start = candidates.sort()[0] ?? today;
  const realized = accumulate(past, opening);
  const points: IProjectionPoint[] = [{ date: start, cents: opening }, ...realized];
  const nowCents = points.at(-1)!.cents;
  if (points.at(-1)!.date < today) points.push({ date: today, cents: nowCents });
  const projected = accumulate(future, nowCents);

  let owingSince: string | null = null;
  let settledSince: string | null = null;
  for (const point of points) {
    owingSince = point.cents > 0 ? (owingSince ?? point.date) : null;
    settledSince = point.cents === 0 ? (settledSince ?? point.date) : null;
  }

  return {
    points,
    projected,
    marks: past.map((event) => ({
      date: event.date,
      kind: event.cents >= 0 ? 'in' : 'out',
      label: event.label,
      cents: Math.abs(event.cents),
    })),
    nowCents,
    aheadCents: future.reduce((sum, event) => sum + event.cents, 0),
    lastDue: projected.at(-1)?.date ?? null,
    owingSince,
    settledSince,
  };
}
