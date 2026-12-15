import { toCivilDate } from '@shared/lib/format';
import { InstallmentTrack, Ring } from '@shared/ui/charts';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { loanConclusion } from './conclusions';
import { type ILoanDetail } from './loans-api';

/**
 * O destaque de um empréstimo: a frase da situação, o que falta receber (ou
 * o que voltou, se quitado, ou o que se perdeu), o anel de parcelas pagas e
 * a trilha das parcelas, com o dia de hoje.
 */
export function LoanHero({ detail }: { readonly detail: ILoanDetail }) {
  const { formatCents } = useMoneyFormat();
  const { loan, installments } = detail;
  const { progress } = loan;
  const lost = loan.status === 'WRITTEN_OFF';
  const paidOff = progress.situation === 'PAID_OFF';
  const title = lost ? 'perdido' : paidOff ? 'já voltou' : 'a receber';
  const cents = lost
    ? progress.lossCents
    : paidOff
      ? progress.receivedCents
      : progress.remainingCents;
  const paid = progress.paidInstallmentsCount;

  return (
    <Panel
      title={title}
      label="resumo"
      conclusion={loanConclusion(loan, formatCents)}
      tone="brand"
      className="rounded-[2rem]"
    >
      <div className="flex flex-wrap items-center justify-between gap-6">
        <Money cents={cents} size="hero" animate className="block whitespace-nowrap" />
        <Ring
          fraction={loan.installmentsCount > 0 ? paid / loan.installmentsCount : 0}
          size={120}
          thickness={12}
          projected
          label={`${paid} de ${loan.installmentsCount} parcelas pagas`}
          className="stroke-on-brand"
          trackClassName="stroke-on-brand/30"
          delay={0.3}
        >
          <span>
            <span className="block text-xl font-extrabold tabular-nums">
              {paid} de {loan.installmentsCount}
            </span>
            <span className="block text-[0.65rem] font-semibold opacity-75">pagas</span>
          </span>
        </Ring>
      </div>
      {installments.length > 0 && (
        <div className="border-t border-on-brand/15 pt-4">
          <InstallmentTrack
            tone="brand"
            label="as parcelas, da primeira à última"
            today={toCivilDate()}
            format={formatCents}
            items={installments.map((installment) => ({
              key: String(installment.number),
              label: `${installment.number}ª`,
              date: installment.dueDate,
              cents: installment.amountCents,
              paidCents: installment.paidCents,
              status: installment.status,
            }))}
          />
        </div>
      )}
    </Panel>
  );
}
