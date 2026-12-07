import { clsx } from 'clsx';
import { useApiStatus, type ApiStatus } from './use-api-status';

const STATUS_COPY: Record<ApiStatus, { label: string; tone: 'muted' | 'ok' | 'bad' }> = {
  checking: { label: 'Verificando a API…', tone: 'muted' },
  ready: { label: 'API e banco no ar', tone: 'ok' },
  'database-down': { label: 'API no ar, mas o banco está fora', tone: 'bad' },
  unreachable: { label: 'Não foi possível falar com a API', tone: 'bad' },
};

export function HomePage() {
  const status = STATUS_COPY[useApiStatus()];

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Dindin</h1>
      <p className="text-ink-muted">
        Suas contas num lugar só. As conexões com o banco chegam na etapa 2.
      </p>
      <p
        role="status"
        className={clsx(
          'inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm',
          status.tone === 'ok' && 'text-positive',
          status.tone === 'bad' && 'text-negative',
          status.tone === 'muted' && 'text-ink-muted',
        )}
      >
        {status.label}
      </p>
    </section>
  );
}
