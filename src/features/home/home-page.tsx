import { clsx } from 'clsx';
import { useSession } from '@features/auth/session-store';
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
          suas contas num lugar só. as conexões com o banco chegam na etapa 2.
        </p>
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
    </section>
  );
}
