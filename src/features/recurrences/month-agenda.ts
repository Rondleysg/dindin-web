import { type IRecurrence, type IRecurrenceKind } from './recurrences-api';

/** `done`: já caiu; `due`: ainda vai cair; `late`: o dia passou e não caiu. */
export type IAgendaStatus = 'done' | 'due' | 'late';

export interface IAgendaItem {
  readonly key: string;
  readonly name: string;
  readonly kind: IRecurrenceKind;
  /** O dia do mês: o real, quando já caiu; o esperado, quando não. */
  readonly day: number;
  /** `AAAA-MM-DD` do mesmo dia. */
  readonly date: string;
  readonly status: IAgendaStatus;
  /** O real, quando já caiu; o esperado, quando não. Positivo. */
  readonly cents: number;
}

export interface IAgendaTotals {
  readonly count: number;
  readonly doneCount: number;
  readonly dueCount: number;
  readonly lateCount: number;
  /** O que já caiu, mais o que ainda vai cair (atrasado ou não). */
  readonly totalCents: number;
  readonly doneCents: number;
  /** O que falta cair, com o atrasado. */
  readonly pendingCents: number;
}

export interface IMonthAgenda {
  /** `AAAA-MM`. */
  readonly month: string;
  /** Em ordem de dia. */
  readonly items: readonly IAgendaItem[];
  readonly expense: IAgendaTotals;
  readonly income: IAgendaTotals;
}

function totalsOf(items: readonly IAgendaItem[]): IAgendaTotals {
  const sum = (list: readonly IAgendaItem[]) => list.reduce((total, item) => total + item.cents, 0);
  const done = items.filter((item) => item.status === 'done');
  const pending = items.filter((item) => item.status !== 'done');
  return {
    count: items.length,
    doneCount: done.length,
    dueCount: items.filter((item) => item.status === 'due').length,
    lateCount: items.filter((item) => item.status === 'late').length,
    totalCents: sum(items),
    doneCents: sum(done),
    pendingCents: sum(pending),
  };
}

/**
 * O fixo do mês de `today`: a ocorrência deste mês de cada recorrente, com o
 * valor real quando já caiu e o esperado quando não. A recorrente sem
 * ocorrência neste mês (encerrada ou que ainda não começou) fica de fora.
 */
export function monthAgenda(recurrences: readonly IRecurrence[], today: string): IMonthAgenda {
  const month = today.slice(0, 7);
  const items = recurrences
    .flatMap((recurrence): IAgendaItem[] => {
      const occurrence = recurrence.occurrences.find((item) => item.month === month);
      if (!occurrence || occurrence.status === 'MISSED') return [];
      const seen = occurrence.status === 'SEEN';
      const date =
        seen && occurrence.date?.startsWith(month) ? occurrence.date : occurrence.expectedDate;
      return [
        {
          key: recurrence.id,
          name: recurrence.name,
          kind: recurrence.kind,
          day: Number(date.slice(8, 10)),
          date,
          status: seen ? 'done' : occurrence.late ? 'late' : 'due',
          cents: occurrence.amountCents,
        },
      ];
    })
    .sort((a, b) => a.day - b.day || a.name.localeCompare(b.name));
  return {
    month,
    items,
    expense: totalsOf(items.filter((item) => item.kind === 'EXPENSE')),
    income: totalsOf(items.filter((item) => item.kind === 'INCOME')),
  };
}
