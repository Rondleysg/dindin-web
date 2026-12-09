import { Link } from 'react-router';
import { formatCents, formatShortDate } from '@shared/lib/format';
import { Badge } from '@shared/ui/badge';
import { contractLabel, rateLabel, SITUATION } from './loan-labels';
import { type ILoan } from './loans-api';

/** Um empréstimo num cartão: a pessoa, o contrato, quantas parcelas foram e o que atrasou. */
export function LoanTile({ loan }: { readonly loan: ILoan }) {
  const situation = SITUATION[loan.progress.situation];
  const { progress } = loan;
  return (
    <li>
      <Link
        to={`/emprestimos/${loan.id}`}
        aria-label={`${loan.personName}, ${contractLabel(loan)}`}
        className="block space-y-3 rounded-card border border-line bg-surface p-5 transition-colors hover:border-ink"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-bold">{loan.personName}</p>
            <p className="text-sm text-ink-muted">{contractLabel(loan)}</p>
          </div>
          <span className="shrink-0">
            <Badge tone={situation.tone}>{situation.label}</Badge>
          </span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-raised"
          role="progressbar"
          aria-label="parcelas pagas"
          aria-valuemin={0}
          aria-valuemax={loan.installmentsCount}
          aria-valuenow={progress.paidInstallmentsCount}
        >
          <div
            className="h-full rounded-full bg-ink"
            style={{ width: `${(progress.paidInstallmentsCount / loan.installmentsCount) * 100}%` }}
          />
        </div>
        <p className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="text-ink-muted">
            {progress.paidInstallmentsCount} de {loan.installmentsCount} pagas ·{' '}
            {rateLabel(loan.returns.monthlyRatePercent)}
          </span>
          {progress.overdueCents > 0 ? (
            <span className="font-semibold text-negative">
              {formatCents(progress.overdueCents)} atrasado
            </span>
          ) : progress.nextDue ? (
            <span className="text-ink-muted">
              próxima {formatShortDate(progress.nextDue.dueDate)} ·{' '}
              {formatCents(progress.nextDue.amountCents)}
            </span>
          ) : null}
        </p>
      </Link>
    </li>
  );
}
