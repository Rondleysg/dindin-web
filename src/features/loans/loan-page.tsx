import { PartOf } from '@features/classification/part-of';
import { type ReactNode, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { clsx } from 'clsx';
import { describeApiError } from '@shared/lib/describe-api-error';
import {
  formatFullDate,
  formatRelativeDay,
  formatShortDate,
  toCivilDate,
} from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { LoanForm } from './loan-form';
import { LoanHero } from './loan-hero';
import { Meter } from '@shared/ui/meter';
import { Panel } from '@shared/ui/panel';
import { type Status, StatusBadge } from '@shared/ui/status-badge';
import { contractLabel, INSTALLMENT_STATUS, rateLabel, SITUATION } from './loan-labels';
import { type ILoanInstallment, type ILoanMovement, type ILoanPriorPayment } from './loans-api';
import { useDeleteLoan, useLoan, useWriteOff } from './use-loans';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { EmptyState, ErrorState, Loading, SkeletonKpi, SkeletonList } from '@shared/ui/states';

function Stat({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
      <dd className="text-lg font-bold whitespace-nowrap tabular-nums">{children}</dd>
    </div>
  );
}

/** `05/09`, ou `05/01/27` quando o ano não é o atual: o cronograma cruza o ano. */
function dueLabel(civil: string): string {
  const short = formatShortDate(civil);
  return civil.slice(0, 4) === toCivilDate().slice(0, 4) ? short : `${short}/${civil.slice(2, 4)}`;
}

/** Na última semana, "ontem" ou "há 3 dias"; antes disso, a data. */
function receivedLabel(civil: string): string {
  const today = toCivilDate();
  const days = (Date.parse(`${today}T12:00:00Z`) - Date.parse(`${civil}T12:00:00Z`)) / 86_400_000;
  return days >= 0 && days <= 7 ? formatRelativeDay(civil, today) : dueLabel(civil);
}

const STATUS_BADGE: Record<ILoanInstallment['status'], Status> = {
  PAID: 'good',
  PARTIAL: 'attention',
  OVERDUE: 'bad',
  PENDING: 'neutral',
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
              <span className="text-sm text-ink-muted">
                {receivedLabel(item.date)}
                {item.receivedCents != null && <PartOf cents={item.receivedCents} />}
              </span>
            </span>
            <Money
              cents={Math.abs(item.amountCents)}
              meaning={item.amountCents > 0 ? 'good' : undefined}
              className="shrink-0 font-bold"
            />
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
            <span className="text-sm text-ink-muted">{receivedLabel(item.date)}</span>
            <Money cents={item.amountCents} meaning="good" className="shrink-0 font-bold" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Um empréstimo: o cronograma parcela a parcela e o que chegou pelo extrato. */
export function LoanPage() {
  const { maskMoney } = useMoneyFormat();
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
  // A parcela da vez: a primeira que ainda não foi paga.
  const current = data?.installments.find((i) => i.status !== 'PAID')?.number;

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
            <StatusBadge status={SITUATION[data.loan.progress.situation].status}>
              {SITUATION[data.loan.progress.situation].label}
            </StatusBadge>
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
          <LoanHero detail={data} />
          <Panel title="o contrato" as="div" className="gap-3">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 xl:grid-cols-5">
              <Stat label="taxa">{rateLabel(data.loan.returns.monthlyRatePercent)}</Stat>
              <Stat label="já voltou">
                <Money cents={data.loan.progress.receivedCents} />
              </Stat>
              {/* No celular, o lucro ocupa a linha: o "de R$ X" não cabe em meia. */}
              <div className="col-span-2 min-w-0 space-y-1 sm:col-span-1">
                <dt className="text-xs font-semibold text-ink-muted">lucro</dt>
                <dd className="space-y-1.5">
                  <span className="block text-lg font-bold tabular-nums">
                    <Money cents={data.loan.progress.realizedProfitCents} />
                    <span className="text-sm font-medium whitespace-nowrap text-ink-muted">
                      {' '}
                      de <Money cents={data.loan.returns.expectedProfitCents} />
                    </span>
                  </span>
                  <Meter
                    value={data.loan.progress.realizedProfitCents}
                    max={data.loan.returns.expectedProfitCents}
                    label="lucro realizado do combinado"
                    size="sm"
                  />
                </dd>
              </div>
              <Stat label={lost ? 'faltava receber' : 'capital na rua'}>
                <Money
                  cents={
                    lost ? data.loan.progress.remainingCents : data.loan.progress.capitalAtRiskCents
                  }
                />
              </Stat>
              <Stat label="emprestado em">{formatFullDate(`${data.loan.lentOn}T15:00:00Z`)}</Stat>
            </dl>
            {(data.loan.writtenOffOn || data.loan.note) && (
              <p className="text-sm text-ink-muted">
                {data.loan.writtenOffOn &&
                  `baixa em ${formatFullDate(`${data.loan.writtenOffOn}T15:00:00Z`)}`}
                {data.loan.writtenOffOn && data.loan.note && ' · '}
                {data.loan.note}
              </p>
            )}
          </Panel>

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
                    className={clsx(
                      'grid grid-cols-[3rem_1fr_auto] items-center gap-3 px-5 py-3',
                      installment.number === current && 'bg-raised',
                    )}
                  >
                    <span className="text-sm font-semibold text-ink-muted">
                      {installment.number}ª
                    </span>
                    <span className="space-y-1">
                      <span className="block font-semibold">{dueLabel(installment.dueDate)}</span>
                      <span className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                        <StatusBadge status={STATUS_BADGE[installment.status]}>
                          {INSTALLMENT_STATUS[installment.status]}
                        </StatusBadge>
                        {(installment.status === 'PARTIAL' || installment.status === 'OVERDUE') &&
                          installment.paidCents > 0 && (
                            <span>
                              pagou <Money cents={installment.paidCents} />
                            </span>
                          )}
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
