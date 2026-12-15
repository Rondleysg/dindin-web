import { StatusBadge } from '@shared/ui/status-badge';
import { Panel } from '@shared/ui/panel';
import { InstitutionAvatar } from './connection-card';
import { healthConclusion, healthOf } from './connection-health';
import { type IConnection } from './connections-api';

/** A faixa do topo: está tudo lendo? Uma linha por banco, que leva ao card dele. */
export function ConnectionsOverview({
  connections,
}: {
  readonly connections: readonly IConnection[];
}) {
  return (
    <Panel
      title="os bancos"
      conclusion={healthConclusion(connections)}
      axis="a última leitura de cada um"
    >
      <ul className="divide-y divide-line">
        {connections.map((connection) => {
          const health = healthOf(connection);
          return (
            <li key={connection.id}>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById(`banco-${connection.id}`)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-field py-3 text-left hover:bg-raised/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <InstitutionAvatar institution={connection.institution} size="sm" />
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {connection.institution.name}
                </span>
                <span className="text-sm whitespace-nowrap text-ink-muted">{health.since}</span>
                <StatusBadge status={health.status}>{health.text}</StatusBadge>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
