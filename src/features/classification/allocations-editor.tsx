import { centsToInput } from '@shared/lib/format';
import { Button } from '@shared/ui/button';
import { PlusIcon } from '@shared/ui/icons';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { type ILoan } from '@features/loans/loans-api';
import { loanOptionLabel } from '@features/loans/loan-labels';
import { type IPerson } from '@features/people/people-api';
import { centsOf, type IAllocationRow } from './allocation-rows';

/** Quanto sugerir para um empréstimo: o atrasado, ou a próxima parcela, sem passar do que sobra. */
function suggestionFor(loan: ILoan, leftCents: number): number {
  const wanted = loan.progress.overdueCents || loan.progress.nextDue?.amountCents || 0;
  return Math.max(0, Math.min(wanted, leftCents));
}

/**
 * As partes de um Pix: quanto foi para cada empréstimo e para a dívida de
 * cada pessoa. Quem paga quase nunca é o devedor, então o valor é livre. O
 * que sobra conta como receita, ou vai para a última parte.
 */
export function AllocationsEditor({
  totalCents,
  rows,
  onChange,
  loans,
  people,
}: {
  readonly totalCents: number;
  readonly rows: readonly IAllocationRow[];
  readonly onChange: (rows: IAllocationRow[]) => void;
  readonly loans: readonly ILoan[];
  readonly people: readonly IPerson[];
}) {
  const { formatCents, maskMoney } = useMoneyFormat();
  const chosen = new Set(rows.map((row) => row.target));
  // Quitado ou dado como perdido não recebe mais; o já escolhido continua na lista.
  const openLoans = loans.filter(
    (loan) =>
      (loan.status === 'ACTIVE' && loan.progress.situation !== 'PAID_OFF') ||
      chosen.has(`loan:${loan.id}`),
  );
  const activePeople = people.filter(
    (person) => !person.archived || chosen.has(`person:${person.id}`),
  );
  const options = [
    { value: '', label: 'escolha…' },
    ...openLoans.map((loan) => ({
      value: `loan:${loan.id}`,
      label: `empréstimo · ${maskMoney(loanOptionLabel(loan))}`,
    })),
    ...activePeople.map((person) => ({
      value: `person:${person.id}`,
      label: `dívida de ${person.name}`,
    })),
  ];

  const allocated = rows.reduce((sum, row) => sum + Math.max(0, centsOf(row.amount) ?? 0), 0);
  const left = totalCents - allocated;

  const update = (key: number, patch: Partial<IAllocationRow>): void => {
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const choose = (row: IAllocationRow, target: string): void => {
    const loan = loans.find((l) => `loan:${l.id}` === target);
    const rowCents = Math.max(0, centsOf(row.amount) ?? 0);
    // Ao escolher um empréstimo numa linha vazia, já sugere a parcela em aberto.
    const suggestion = loan && rowCents === 0 ? suggestionFor(loan, left) : 0;
    update(row.key, {
      target,
      ...(suggestion > 0 ? { amount: centsToInput(suggestion) } : {}),
    });
  };

  const add = (): void => {
    const key = Math.max(-1, ...rows.map((row) => row.key)) + 1;
    onChange([...rows, { key, target: '', amount: left > 0 ? centsToInput(left) : '' }]);
  };

  const remove = (key: number): void => {
    const next = rows.filter((row) => row.key !== key);
    onChange(next.length > 0 ? next : [{ key: 0, target: '', amount: '' }]);
  };

  const leftoverToLast = (): void => {
    const last = rows.at(-1);
    if (!last || left <= 0) return;
    update(last.key, { amount: centsToInput(Math.max(0, centsOf(last.amount) ?? 0) + left) });
  };

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold">para onde foi cada parte</legend>
      <ul className="space-y-3">
        {rows.map((row, index) => (
          <li
            key={row.key}
            className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_9rem_auto]"
          >
            <SelectField
              label={`Parte ${index + 1}`}
              value={row.target}
              onChange={(event) => choose(row, event.target.value)}
              options={options}
            />
            <TextField
              label={`Valor da parte ${index + 1}`}
              inputMode="decimal"
              placeholder="0,00"
              value={row.amount}
              onChange={(event) => update(row.key, { amount: event.target.value })}
            />
            <Button
              variant="ghost"
              onClick={() => remove(row.key)}
              aria-label={`tirar a parte ${index + 1}`}
            >
              tirar
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Button variant="ghost" onClick={add}>
          <PlusIcon aria-hidden className="size-4" /> outra parte
        </Button>
        <p role="status" className="text-ink-muted">
          {left >= 0 ? (
            <>
              {formatCents(allocated)} de {formatCents(totalCents)}
              {left > 0 && <> · sobram {formatCents(left)}, que contam como receita</>}
            </>
          ) : (
            <span className="font-semibold text-bad">passou {formatCents(-left)} do valor</span>
          )}
        </p>
        {left > 0 && allocated > 0 && (
          <Button variant="ghost" onClick={leftoverToLast}>
            pôr a sobra na última parte
          </Button>
        )}
      </div>
    </fieldset>
  );
}
