import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { clsx } from 'clsx';
import { describeApiError } from '@shared/lib/describe-api-error';
import { formatFullDate, formatShortDate, toCivilDate } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { LoanForm } from './loan-form';
import { contractLabel, INSTALLMENT_STATUS, rateLabel, SITUATION } from './loan-labels';
import { type ILoanInstallment, type ILoanMovement, type ILoanPriorPayment } from './loans-api';
import { useDeleteLoan, useLoan, useWriteOff } from './use-loans';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { EmptyState, ErrorState, Loading, SkeletonKpi, SkeletonList } from '@shared/ui/states';

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'negative' }) {
  return (
    <div>
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <p className={clsx('font-bold tabular-nums', tone === 'negative' && 'text-negative')}>
        {value}
      </p>
    </div>
  );
}

/** `05/09`, ou `05/01/27` quando o ano não é o atual: o cronograma cruza o ano. */
function dueLabel(civil: string): string {
  const short = formatShortDate(civil);
  return civil.slice(0, 4) === toCivilDate().slice(0, 4) ? short : `${short}/${civil.slice(2, 4)}`;
}

const STATUS_TONE: Record<ILoanInstallment['status'], string> = {
  PAID: 'text-positive',
  PARTIAL: 'text-ink',
  OVERDUE: 'text-negative',
  PENDING: 'text-ink-muted',
};

function MovementList({
  label,
  items,
}: {
  readonly label: string;
  readonly items: readonly ILoanMovement[];
}) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="font-bold">{label}</h2>
      <ul
        aria-label={label}
        className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
      >
        {items.map((item) => (
          <li key={item.movementId} className="flex justify-between gap-3 px-5 py-3">
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="truncate font-semibold">{item.description}</span>
                {item.toReview && <Badge>a revisar</Badge>}
              </span>
              <span className="text-sm text-ink-muted">{dueLabel(item.date)}</span>
            </span>
            <span
              className={clsx(
                'shrink-0 font-bold tabular-nums',
                item.amountCents > 0 && 'text-positive',
              )}
            >
              <Money cents={Math.abs(item.amountCents)} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** O que chegou antes do Dindin: anotado em outro lugar, sem lançamento no extrato. */
function PriorPayments({ items }: { readonly items: readonly ILoanPriorPayment[] }) {
  if (items.length === 0) return null;
  const label = 'recebido antes do Dindin';
  return (
    <section className="space-y-2">
      <h2 className="font-bold">{label}</h2>
      <ul
        aria-label={label}
        className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
      >
        {[...items].reverse().map((item, index) => (
          <li
            key={`${item.date}-${String(index)}`}
            className="flex justify-between gap-3 px-5 py-3"
          >
            <span className="text-sm text-ink-muted">{dueLabel(item.date)}</span>
            <span className="shrink-0 font-bold tabular-nums text-positive">
              <Money cents={item.amountCents} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Um empréstimo: o cronograma parcela a parcela e o que chegou pelo extrato. */
export function LoanPage() {
  const { formatCents, maskMoney } = useMoneyFormat();
  const { loanId = '' } = useParams();
  const navigate = useNavigate();
  const detail = useLoan(loanId);
  const writeOff = useWriteOff();
  const remove = useDeleteLoan();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const data = detail.data;
  const lost = data?.loan.status === 'WRITTEN_OFF';

  const toggleWriteOff = async (writtenOff: boolean): Promise<void> => {
    setError(null);
    try {
      await writeOff.mutateAsync({ id: loanId, writtenOff });
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível salvar. Tente de novo.'));
    }
  };

  const onDelete = async (): Promise<void> => {
    setError(null);
    try {
      await remove.mutateAsync(loanId);
      void navigate('/emprestimos');
    } catch (caught) {
      setConfirmingDelete(false);
      setError(describeApiError(caught, 'Não foi possível apagar. Tente de novo.'));
    }
  };

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link to="/emprestimos" className="text-sm font-semibold text-ink-muted hover:text-ink">
          ← empréstimos
        </Link>
        <h1 className="flex flex-wrap items-center gap-3 text-3xl font-extrabold tracking-tight">
          {data ? data.loan.personName : 'empréstimo'}
          {data && (
            <Badge tone={SITUATION[data.loan.progress.situation].tone}>
              {SITUATION[data.loan.progress.situation].label}
            </Badge>
          )}
        </h1>
        {data && <p className="text-ink-muted">{maskMoney(contractLabel(data.loan))}</p>}
      </div>

      {detail.isPending && (
        <Loading label="carregando o empréstimo">
          <SkeletonKpi />
          <SkeletonList rows={4} />
        </Loading>
      )}
      {detail.isError && (
        <ErrorState title="Não foi possível carregar este empréstimo." onRetry={detail.refetch} />
      )}
      {data && (
        <>
          <section
            aria-label="resumo"
            className="space-y-4 rounded-card border border-line bg-surface p-5"
          >
            {/* Dado como perdido, o destaque é a perda; o que faltava vai para baixo. */}
            <p className="text-4xl font-extrabold tracking-tight tabular-nums">
              <Money
                cents={lost ? data.loan.progress.lossCents : data.loan.progress.remainingCents}
              />
              <span className="ml-2 text-base font-semibold text-ink-muted">
                {lost ? 'perdido' : 'a receber'}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
              <Stat label="taxa" value={rateLabel(data.loan.returns.monthlyRatePercent)} />
              <Stat label="já voltou" value={formatCents(data.loan.progress.receivedCents)} />
              <Stat
                label="lucro realizado"
                value={formatCents(data.loan.progress.realizedProfitCents)}
              />
              <Stat
                label="lucro combinado"
                value={formatCents(data.loan.returns.expectedProfitCents)}
              />
              <Stat
                label="atrasado"
                value={formatCents(data.loan.progress.overdueCents)}
                tone={data.loan.progress.overdueCents > 0 ? 'negative' : undefined}
              />
              <Stat
                label={lost ? 'faltava receber' : 'capital na rua'}
                value={formatCents(
                  lost ? data.loan.progress.remainingCents : data.loan.progress.capitalAtRiskCents,
                )}
              />
            </div>
            <p className="text-sm text-ink-muted">
              emprestado em {formatFullDate(`${data.loan.lentOn}T15:00:00Z`)}
              {data.loan.writtenOffOn &&
                ` · baixa em ${formatFullDate(`${data.loan.writtenOffOn}T15:00:00Z`)}`}
              {data.loan.note && ` · ${data.loan.note}`}
            </p>
          </section>

          <div className="flex flex-wrap items-start gap-2">
            <Button variant="ghost" className="h-10" onClick={() => setEditing(!editing)}>
              corrigir
            </Button>
            <Button
              variant="ghost"
              className="h-10"
              loading={writeOff.isPending}
              onClick={() => void toggleWriteOff(data.loan.status === 'ACTIVE')}
            >
              {data.loan.status === 'ACTIVE' ? 'dar como perdido' : 'desfazer a perda'}
            </Button>
            {confirmingDelete ? (
              <>
                <Button
                  variant="ghost"
                  className="h-10 text-negative"
                  loading={remove.isPending}
                  onClick={() => void onDelete()}
                >
                  confirmar: apagar
                </Button>
                <Button variant="ghost" className="h-10" onClick={() => setConfirmingDelete(false)}>
                  manter
                </Button>
              </>
            ) : (
              <Button variant="ghost" className="h-10" onClick={() => setConfirmingDelete(true)}>
                apagar
              </Button>
            )}
          </div>
          {error && <Alert>{error}</Alert>}
          {editing && <LoanForm loan={data.loan} onDone={() => setEditing(false)} />}

          <div className="grid items-start gap-6 xl:grid-cols-2">
            <section className="space-y-2">
              <h2 className="font-bold">parcelas</h2>
              <ol
                aria-label="parcelas"
                className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
              >
                {data.installments.map((installment) => (
                  <li
                    key={installment.number}
                    className="grid grid-cols-[3rem_1fr_auto] items-center gap-3 px-5 py-3"
                  >
                    <span className="text-sm font-semibold text-ink-muted">
                      {installment.number}ª
                    </span>
                    <span>
                      <span className="block font-semibold">{dueLabel(installment.dueDate)}</span>
                      <span className={clsx('text-sm', STATUS_TONE[installment.status])}>
                        {INSTALLMENT_STATUS[installment.status]}
                        {installment.status === 'PARTIAL' || installment.status === 'OVERDUE'
                          ? installment.paidCents > 0
                            ? ` · pagou ${formatCents(installment.paidCents)}`
                            : ''
                          : ''}
                      </span>
                    </span>
                    <span className="font-bold tabular-nums">
                      <Money cents={installment.amountCents} />
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <div className="space-y-6">
              {data.payments.length === 0 && data.loan.priorPayments.length === 0 && (
                <section className="space-y-2">
                  <h2 className="font-bold">recebimentos</h2>
                  <EmptyState
                    title={
                      <>
                        nenhuma parcela recebida ainda. Quando o Pix chegar, ele aparece aqui; se
                        não aparecer, abra o lançamento no extrato e escolha &quot;parcela de
                        empréstimo&quot;.
                      </>
                    }
                  />
                </section>
              )}
              <MovementList label="recebimentos" items={data.payments} />
              <PriorPayments items={data.loan.priorPayments} />
              <MovementList label="dinheiro que saiu" items={data.disbursements} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
