import { useState } from 'react';
import { clsx } from 'clsx';
import { ApiError } from '@shared/lib/api-client';
import { formatDateTime, formatFullDate, formatShortDate, formatSince } from '@shared/lib/format';
import { type Status, StatusBadge } from '@shared/ui/status-badge';
import { isConsentExpired } from './connection-health';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { type IAccount, type IConnection, type ISyncSummary } from './connections-api';
import { useSyncConnection } from './use-connections';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';

const STATUS_LABEL: Record<string, string> = {
  UPDATED: 'atualizada',
  UPDATING: 'atualizando no banco',
  OUTDATED: 'desatualizada',
  LOGIN_ERROR: 'precisa reconectar',
  WAITING_USER_INPUT: 'esperando você no banco',
};

function describeSummary(summary: ISyncSummary): string {
  const parts = [
    summary.created > 0 && `${summary.created} novo${summary.created > 1 ? 's' : ''}`,
    summary.updated > 0 && `${summary.updated} atualizado${summary.updated > 1 ? 's' : ''}`,
    summary.restored > 0 && `${summary.restored} restaurado${summary.restored > 1 ? 's' : ''}`,
    summary.deleted > 0 && `${summary.deleted} removido${summary.deleted > 1 ? 's' : ''}`,
  ].filter(Boolean);
  return parts.length > 0 ? `Sincronizado: ${parts.join(', ')}.` : 'Sincronizado: nada mudou.';
}

/**
 * Só a data. Quantos dias faltam e o que fazer vêm no aviso da API, que conta
 * pelo calendário de São Paulo: contar de novo aqui daria outro número.
 */
function ConsentBadge({ connection }: { readonly connection: IConnection }) {
  const expiresAt = connection.consentExpiresAt;
  if (!expiresAt) return null;
  if (isConsentExpired(connection)) {
    return <StatusBadge status="bad">consentimento vencido</StatusBadge>;
  }
  const expiring = connection.alerts.some((alert) => alert.kind === 'CONSENT_EXPIRING');
  return (
    <StatusBadge status={expiring ? 'bad' : 'neutral'}>
      consentimento até {formatFullDate(expiresAt)}
    </StatusBadge>
  );
}

/** O estado que a Pluggy dá ao banco, no tom do kit. */
function connectionStatusOf(status: string): Status {
  if (status === 'UPDATED') return 'good';
  if (status === 'LOGIN_ERROR') return 'bad';
  return 'attention';
}

export function InstitutionAvatar({
  institution,
  size = 'md',
  className,
}: {
  readonly institution: IConnection['institution'];
  readonly size?: 'sm' | 'md';
  readonly className?: string;
}) {
  const { name, imageUrl, primaryColor } = institution;
  const box = size === 'sm' ? 'size-8' : 'size-12';
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        className={clsx(box, 'shrink-0 rounded-full bg-raised object-contain p-1', className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={clsx(
        box,
        'grid shrink-0 place-items-center rounded-full bg-ink font-extrabold text-canvas',
        size === 'sm' ? 'text-sm' : 'text-lg',
        className,
      )}
      style={primaryColor ? { backgroundColor: `#${primaryColor}` } : undefined}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function AccountRow({ account }: { readonly account: IAccount }) {
  const { formatCents } = useMoneyFormat();
  const isCard = account.type === 'CREDIT';
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{account.name}</p>
        <p className="text-sm text-ink-muted">
          {isCard ? 'cartão' : 'conta'}
          {account.numberLast4 && ` •••• ${account.numberLast4}`}
          {isCard &&
            account.credit?.dueDate &&
            ` · vence ${formatShortDate(account.credit.dueDate)}`}
        </p>
      </div>
      <div className="text-right">
        <p
          className={clsx(
            'font-bold tabular-nums',
            // Na conta, saldo negativo é cheque especial. No cartão, negativo é só a fatura.
            !isCard && account.balanceCents < 0 ? 'text-bad' : 'text-ink',
          )}
        >
          <Money cents={account.balanceCents} currency={account.currencyCode} />
        </p>
        {isCard && account.credit?.availableCents != null && (
          <p className="text-sm text-ink-muted">
            disponível {formatCents(account.credit.availableCents, account.currencyCode)}
          </p>
        )}
      </div>
    </li>
  );
}

export function ConnectionCard({ connection }: { readonly connection: IConnection }) {
  const sync = useSyncConnection();
  const [summary, setSummary] = useState<string | null>(null);
  const status = STATUS_LABEL[connection.status] ?? connection.status.toLowerCase();

  const runSync = (): void => {
    setSummary(null);
    sync.mutate(connection.id, {
      // Sync que não leu nada (banco pedindo autorização): o aviso vem em
      // `lastSyncError`, e "sincronizado" seria mentira.
      onSuccess: ({ summary: result }) =>
        setSummary(result.notice && result.accounts === 0 ? null : describeSummary(result)),
    });
  };

  const syncError =
    sync.error instanceof ApiError
      ? sync.error.message
      : sync.error
        ? 'A sincronização falhou.'
        : null;

  return (
    <article
      id={`banco-${connection.id}`}
      aria-labelledby={`conexao-${connection.id}`}
      className="scroll-mt-6 rounded-card border border-line bg-surface p-6"
    >
      <header className="flex flex-wrap items-center gap-4">
        <InstitutionAvatar institution={connection.institution} />
        <div className="min-w-0 flex-1">
          <h2 id={`conexao-${connection.id}`} className="text-xl font-extrabold tracking-tight">
            {connection.institution.name}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusBadge status={connectionStatusOf(connection.status)}>{status}</StatusBadge>
            {connection.isSandbox && <Badge>teste</Badge>}
            {connection.isOpenFinance && <Badge>open finance</Badge>}
            <ConsentBadge connection={connection} />
          </div>
        </div>
        <Button variant="dark" className="h-10 px-5" loading={sync.isPending} onClick={runSync}>
          sincronizar
        </Button>
      </header>

      <p className="mt-4 text-sm text-ink-muted">
        {connection.lastSyncAt ? (
          <span title={formatDateTime(connection.lastSyncAt)}>
            leu {formatSince(connection.lastSyncAt)}
          </span>
        ) : (
          'ainda não sincronizada'
        )}
        {connection.providerUpdatedAt &&
          ` · dados do banco de ${formatDateTime(connection.providerUpdatedAt)}`}
      </p>

      <div className="mt-3 space-y-3" aria-live="polite">
        {summary && (
          <p role="status">
            <StatusBadge status="good">{summary}</StatusBadge>
          </p>
        )}
        {syncError && <Alert>{syncError}</Alert>}
        {connection.alerts.map((alert) => (
          <Alert key={alert.kind} tone={alert.severity}>
            {alert.message}
          </Alert>
        ))}
        {!syncError &&
          connection.lastSyncError &&
          // O aviso de reautorização já diz o mesmo, com o que fazer.
          !connection.alerts.some((alert) => alert.kind === 'REAUTHORIZE') && (
            <Alert>{connection.lastSyncError}</Alert>
          )}
      </div>

      {connection.accounts.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {connection.accounts.map((account) => (
            <AccountRow key={account.id} account={account} />
          ))}
        </ul>
      )}
    </article>
  );
}
