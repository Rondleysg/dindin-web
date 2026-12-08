import { clsx } from 'clsx';
import { Link } from 'react-router';
import { useSession } from '@features/auth/session-store';
import { MonthSummary } from '@features/dashboard/month-summary';
import { ConnectionAlertsBanner } from '@features/connections/connection-alerts-banner';
import { useApiStatus, type ApiStatus } from './use-api-status';

const STATUS_COPY: Record<ApiStatus, { label: string; tone: 'muted' | 'ok' | 'bad' }> = {
  checking: { label: 'Verificando a API…', tone: 'muted' },
  ready: { label: 'API e banco no ar', tone: 'ok' },
  'database-down': { label: 'API no ar, mas o banco está fora', tone: 'bad' },
  unreachable: { label: 'Não foi possível falar com a API', tone: 'bad' },
};

export function HomePage() {
  const session = useSession();
  const status = STATUS_COPY[useApiStatus()];
  const firstName = session.status === 'authenticated' ? session.user.name.split(' ')[0] : null;

  return (
    <section className="space-y-6">
      <div className="rounded-card bg-brand p-8 text-on-brand">
        <h1 className="text-3xl font-extrabold tracking-tight">
          {firstName ? `oi, ${firstName.toLowerCase()}.` : 'oi.'}
        </h1>
        <p className="mt-2 max-w-md font-medium opacity-80">
          suas contas num lugar só, lidas direto do banco.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/extrato"
            className="inline-flex h-12 items-center rounded-full bg-on-brand px-6 text-sm font-semibold text-brand hover:opacity-90"
          >
            ver o extrato
          </Link>
          <Link
            to="/recorrentes"
            className="inline-flex h-12 items-center rounded-full border-2 border-on-brand px-6 text-sm font-semibold hover:bg-on-brand/10"
          >
            assinaturas e receitas
          </Link>
          <Link
            to="/conexoes"
            className="inline-flex h-12 items-center rounded-full border-2 border-on-brand px-6 text-sm font-semibold hover:bg-on-brand/10"
          >
            conectar um banco
          </Link>
        </div>
      </div>
      <p
        role="status"
        className={clsx(
          'inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm',
          status.tone === 'ok' && 'text-positive',
          status.tone === 'bad' && 'text-negative',
          status.tone === 'muted' && 'text-ink-muted',
        )}
      >
        <span
          aria-hidden
          className={clsx(
            'size-2 rounded-full',
            status.tone === 'ok' && 'bg-positive',
            status.tone === 'bad' && 'bg-negative',
            status.tone === 'muted' && 'bg-ink-muted',
          )}
        />
        {status.label}
      </p>
      <ConnectionAlertsBanner />
      <MonthSummary />
    </section>
  );
}
