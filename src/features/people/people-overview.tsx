import { useState } from 'react';
import { formatShortDate } from '@shared/lib/format';
import { RankBars } from '@shared/ui/charts';
import { WarningIcon } from '@shared/ui/icons';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { chargeMessage } from './charge-message';
import { creditLine, rankingConclusion, toChargeConclusion } from './conclusions';
import { type IPerson } from './people-api';

const sumOf = (people: readonly IPerson[], pick: (person: IPerson) => number): number =>
  people.reduce((total, person) => total + pick(person), 0);

/** O herói: quanto cobrar no mês, de todos, com o que vence nele e o que ficou de antes. */
export function ToChargeCard({
  people,
  month,
}: {
  readonly people: readonly IPerson[];
  readonly month: string;
}) {
  const { formatCents } = useMoneyFormat();
  const toCharge = sumOf(people, (person) => person.month.toChargeCents);
  const due = sumOf(people, (person) => person.month.dueCents);
  const overdue = sumOf(people, (person) => person.month.overdueCents);
  const credit = creditLine(people, formatCents);
  return (
    <Panel
      title="a cobrar no mês"
      conclusion={toChargeConclusion(people, month, formatCents)}
      tone="brand"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <Money cents={toCharge} size="hero" animate className="block whitespace-nowrap" />
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <dt className="text-sm font-semibold opacity-75">a vencer no mês</dt>
            <dd className="text-2xl font-extrabold tracking-tight tabular-nums">
              <Money cents={due} size="kpi" className="whitespace-nowrap" />
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold opacity-75">já vencido</dt>
            <dd className="flex items-center gap-1.5 text-2xl font-extrabold tracking-tight tabular-nums">
              {overdue > 0 && <WarningIcon className="size-5 shrink-0" strokeWidth={2.2} />}
              <Money cents={overdue} size="kpi" className="whitespace-nowrap" />
            </dd>
          </div>
        </dl>
      </div>
      {credit && <p className="text-sm font-medium">{credit}</p>}
    </Panel>
  );
}

/** Copia a cobrança do mês da pessoa. O texto vai com os valores de verdade. */
function CopyCharge({ person }: { readonly person: IPerson }) {
  const [copied, setCopied] = useState(false);
  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(chargeMessage(person));
    setCopied(true);
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={`copiar a cobrança de ${person.name}`}
      className="font-semibold whitespace-nowrap text-ink underline decoration-dotted underline-offset-4 hover:decoration-solid"
    >
      {copied ? 'cobrança copiada' : 'copiar cobrança'}
    </button>
  );
}

/**
 * Quanto cobrar de cada um no mês: do maior para o menor, com o atraso
 * marcado, o vencimento e a parte de empréstimo. Quem não tem nada no mês vai
 * para o fim, sem barra.
 */
export function ChargeRankCard({
  people,
  month,
}: {
  readonly people: readonly IPerson[];
  readonly month: string;
}) {
  const { formatCents } = useMoneyFormat();
  return (
    <Panel
      title="quanto cobrar de cada um"
      conclusion={rankingConclusion(people)}
      axis="o que vence no mês mais o que ficou de antes, já descontado o que pagaram"
    >
      <RankBars
        label="quanto cobrar de cada um"
        format={formatCents}
        barClassName="bg-series-1"
        items={people.map((person) => {
          const { toChargeCents, overdueCents, creditCents, nextDueDate, items } = person.month;
          const loanCents = items
            .filter((item) => item.kind === 'LOAN')
            .reduce((total, item) => total + item.amountCents, 0);
          const hints = [
            nextDueDate && (
              <span key="due" className="whitespace-nowrap">
                vence {formatShortDate(nextDueDate)}
              </span>
            ),
            loanCents > 0 && (
              <span key="loan" className="whitespace-nowrap">
                <Money cents={loanCents} /> de empréstimo
              </span>
            ),
            toChargeCents > 0 && <CopyCharge key="copy" person={person} />,
          ].filter(Boolean);
          return {
            key: person.id,
            label: person.name,
            to: `/pessoas/${person.id}?mes=${month}`,
            cents: Math.max(0, toChargeCents),
            hint:
              hints.length > 0 ? (
                <>
                  {hints.map((hint, index) => (
                    <span key={index}>
                      {index > 0 && ' · '}
                      {hint}
                    </span>
                  ))}
                </>
              ) : undefined,
            status:
              overdueCents > 0
                ? {
                    status: 'bad' as const,
                    text: (
                      <>
                        atrasado <Money cents={overdueCents} />
                      </>
                    ),
                  }
                : undefined,
            value:
              toChargeCents > 0 ? undefined : creditCents > 0 ? (
                <span className="text-good">
                  crédito de <Money cents={creditCents} />
                </span>
              ) : (
                <span className="text-ink-muted">nada no mês</span>
              ),
          };
        })}
      />
    </Panel>
  );
}
