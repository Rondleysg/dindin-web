import { Link } from 'react-router';
import { clsx } from 'clsx';
import { formatRelativeDay } from '@shared/lib/format';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { contractLabel, rateLabel, SITUATION } from './loan-labels';
import { type ILoan } from './loans-api';

/**
 * Um empréstimo num cartão: a pessoa, o contrato, a situação, quantas
 * parcelas foram e o que vem depois (ou o que atrasou). Os encerrados ficam
 * mais discretos.
 */
export function LoanTile({
  loan,
  muted = false,
}: {
  readonly loan: ILoan;
  readonly muted?: boolean;
}) {
  const { maskMoney } = useMoneyFormat();
  const situation = SITUATION[loan.progress.situation];
  const { progress } = loan;
  return (
    <li>
      <Link
        to={`/emprestimos/${loan.id}`}
        aria-label={`${loan.personName}, ${maskMoney(contractLabel(loan))}`}
        className={clsx(
          'flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-5 transition',
          muted ? 'hover:border-ink/25' : 'hover:-translate-y-0.5 hover:border-ink/25',
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={clsx('truncate font-bold', muted && 'text-ink-muted')}>
              {loan.personName}
            </p>
            <p className="text-sm text-ink-muted">{maskMoney(contractLabel(loan))}</p>
          </div>
          <span className="shrink-0">
            <StatusBadge status={situation.status}>{situation.label}</StatusBadge>
          </span>
        </div>
        <Meter
          value={progress.paidInstallmentsCount}
          max={loan.installmentsCount}
          label="parcelas pagas"
          tone={muted ? 'neutral' : 'good'}
          size="sm"
        />
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-ink-muted">
            {progress.paidInstallmentsCount} de {loan.installmentsCount} pagas ·{' '}
            {rateLabel(loan.returns.monthlyRatePercent)}
          </span>
          {progress.overdueCents > 0 ? (
            <StatusBadge status="bad">
              <Money cents={progress.overdueCents} /> atrasado
            </StatusBadge>
          ) : progress.nextDue ? (
            <span className="text-ink-muted">
              próxima {formatRelativeDay(progress.nextDue.dueDate)} ·{' '}
              <Money cents={progress.nextDue.amountCents} />
            </span>
          ) : null}
        </div>
      </Link>
    </li>
  );
}
