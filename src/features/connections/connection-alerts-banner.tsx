import { Link } from 'react-router';
import { clsx } from 'clsx';
import { useConnections } from './use-connections';

/**
 * Os avisos de todas as conexões, na tela inicial: o consentimento que vence,
 * o banco que pede nova autorização, o sync que parou. Some quando está tudo
 * em dia (e enquanto carrega ou se a lista falhar: o resumo já avisa disso).
 */
export function ConnectionAlertsBanner() {
  const { data: connections } = useConnections();
  const items = (connections ?? []).flatMap((connection) =>
    connection.alerts.map((alert) => ({ connection, alert })),
  );
  if (items.length === 0) return null;
  const hasDanger = items.some(({ alert }) => alert.severity === 'danger');

  return (
    <section
      aria-labelledby="avisos-conexoes"
      className={clsx(
        'rounded-card border p-6',
        hasDanger ? 'border-negative/30 bg-negative/10' : 'border-warning/30 bg-warning/10',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="avisos-conexoes"
          className={clsx(
            'text-lg font-extrabold tracking-tight',
            hasDanger ? 'text-negative' : 'text-warning',
          )}
        >
          {items.length === 1 ? 'uma conexão precisa de você' : 'conexões precisam de você'}
        </h2>
        <Link
          to="/conexoes"
          className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-semibold text-canvas hover:opacity-90"
        >
          ver conexões
        </Link>
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        {items.map(({ connection, alert }) => (
          <li key={`${connection.id}-${alert.kind}`}>
            <span className="font-semibold">{connection.institution.name}:</span> {alert.message}
          </li>
        ))}
      </ul>
    </section>
  );
}
