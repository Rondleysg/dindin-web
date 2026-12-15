import { useState } from 'react';
import { Link } from 'react-router';
import { clsx } from 'clsx';
import { type ILoan } from '@features/loans/loans-api';
import { formatFullDate } from '@shared/lib/format';
import { Button } from '@shared/ui/button';
import { ProjectionChart } from '@shared/ui/charts';
import { WarningIcon } from '@shared/ui/icons';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { type IBalanceHistory } from './balance-history';
import { chargeMessage } from './charge-message';
import { chargeConclusion, historyAxis, historyConclusion } from './conclusions';
import { type IPersonDetail } from './people-api';
import { outstandingLabel } from './people-labels';

function Stat({
  label,
  cents,
  warn = false,
}: {
  readonly label: string;
  readonly cents: number;
  readonly warn?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
      <dd
        className={clsx(
          'flex items-center gap-1.5 font-bold tabular-nums',
          warn && cents > 0 && 'text-bad',
        )}
      >
        {warn && cents > 0 && <WarningIcon className="size-4 shrink-0" strokeWidth={2.2} />}
        <Money cents={cents} />
      </dd>
    </div>
  );
}

/** O saldo de agora, com o que venceu, o que vai vencer, o que já pagou e o inicial. */
export function BalanceCard({ detail }: { readonly detail: IPersonDetail }) {
  const { maskMoney } = useMoneyFormat();
  const { balance } = detail.person;
  return (
    <Panel title="saldo">
      <div className="flex flex-wrap items-center gap-3">
        <p
          className={clsx(
            'text-4xl font-extrabold tracking-tight tabular-nums',
            balance.outstandingCents < 0 && 'text-good',
          )}
        >
          {maskMoney(outstandingLabel(balance.outstandingCents))}
        </p>
        {balance.overdueCents > 0 && (
          <StatusBadge status="bad">
            vencido <Money cents={balance.overdueCents} />
          </StatusBadge>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-4">
        <Stat label="vencido" cents={balance.overdueCents} warn />
        <Stat label="a vencer" cents={balance.upcomingCents} />
        <Stat label="já pagou" cents={balance.paidCents} />
        <Stat label="saldo inicial" cents={balance.openingCents} />
      </dl>
      <p className="mt-auto text-sm text-ink-muted">
        {detail.startDate
          ? `contando a partir de ${formatFullDate(`${detail.startDate}T15:00:00Z`)}.`
          : 'contando tudo: não há data de início.'}{' '}
        <Link to="/pessoas" className="font-semibold underline underline-offset-4">
          mudar
        </Link>
      </p>
    </Panel>
  );
}

/**
 * A mensagem de cobrança, pronta para colar no WhatsApp. A prévia acompanha a
 * altura do card do saldo; "ver tudo" abre a mensagem inteira. Ocultar
 * valores vale para a tela: o texto copiado vai com os valores de verdade.
 */
export function ChargeCard({
  detail,
  today,
  loans,
}: {
  readonly detail: IPersonDetail;
  readonly today: string;
  readonly loans: readonly ILoan[];
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { maskMoney, formatCents } = useMoneyFormat();
  const text = chargeMessage(detail, today, loans);
  const shown = maskMoney(text);
  const lateLoan = loans.some((loan) => loan.status === 'ACTIVE' && loan.progress.overdueCents > 0);
  const nothing = detail.person.balance.outstandingCents <= 0 && !lateLoan;
  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };

  return (
    <Panel title="cobrança" conclusion={chargeConclusion(detail.person, lateLoan, formatCents)}>
      {nothing ? (
        <span>
          <StatusBadge status="good">em dia</StatusBadge>
        </span>
      ) : (
        <>
          {open ? (
            <textarea
              readOnly
              aria-label="Mensagem de cobrança"
              value={shown}
              rows={Math.min(18, shown.split('\n').length + 1)}
              className="w-full rounded-field border border-line bg-raised p-4 text-sm"
            />
          ) : (
            <div className="relative h-40 overflow-hidden rounded-field bg-raised lg:h-auto lg:min-h-28 lg:flex-1">
              <p className="absolute inset-0 p-4 text-sm whitespace-pre-line">{shown}</p>
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-raised"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="dark" className="h-10" onClick={() => void copy()}>
              {copied ? 'copiada' : 'copiar'}
            </Button>
            <Button
              variant="ghost"
              className="h-10"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? 'ver menos' : 'ver tudo'}
            </Button>
          </div>
        </>
      )}
    </Panel>
  );
}

/** O saldo no tempo, em degraus: o realizado cheio e o que vai vencer tracejado. */
export function HistoryCard({
  name,
  history,
  today,
}: {
  readonly name: string;
  readonly history: IBalanceHistory;
  readonly today: string;
}) {
  const { formatCents, formatCompactCents } = useMoneyFormat();
  if (history.points.length < 2) return null;
  return (
    <Panel
      title="o saldo no tempo"
      conclusion={historyConclusion(name, history, today, formatCents)}
      axis={historyAxis(history, today, formatCents)}
    >
      <ProjectionChart
        step
        points={history.points}
        projected={history.projected}
        marks={history.marks}
        today={today}
        format={formatCents}
        axisFormat={(cents) => formatCompactCents(cents)}
        label={`o saldo com ${name} ao longo do tempo`}
      />
    </Panel>
  );
}
