import { type ILoan } from '@features/loans/loans-api';

/** O que falta voltar dos empréstimos ativos de cada pessoa, e para onde levar. */
export function openLoansByPerson(
  loans: readonly ILoan[],
): Map<string, { readonly cents: number; readonly to: string }> {
  const byPerson = new Map<string, ILoan[]>();
  for (const loan of loans) {
    if (loan.status !== 'ACTIVE' || loan.progress.remainingCents <= 0) continue;
    byPerson.set(loan.personId, [...(byPerson.get(loan.personId) ?? []), loan]);
  }
  return new Map(
    [...byPerson].map(([personId, list]) => [
      personId,
      {
        cents: list.reduce((sum, loan) => sum + loan.progress.remainingCents, 0),
        to: list.length === 1 ? `/emprestimos/${list[0]!.id}` : '/emprestimos',
      },
    ]),
  );
}
