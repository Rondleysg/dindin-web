import { connection } from '@test/open-finance-fixtures';
import { healthConclusion, healthOf } from './connection-health';

const NOW = new Date('2026-12-15T12:00:00.000Z');
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

describe('healthOf', () => {
  it('em dia quando leu há menos de um dia e não tem aviso', () => {
    expect(healthOf(connection({ lastSyncAt: hoursAgo(0.5) }), NOW)).toEqual({
      status: 'good',
      text: 'em dia',
      since: 'leu agora há pouco',
    });
  });

  it('cada caso que pede atenção', () => {
    const cases = [
      connection({ status: 'LOGIN_ERROR', lastSyncAt: hoursAgo(2) }),
      connection({ lastSyncError: 'falhou', lastSyncAt: hoursAgo(2) }),
      connection({ consentExpiresAt: hoursAgo(1), lastSyncAt: hoursAgo(2) }),
      connection({
        alerts: [{ kind: 'REAUTHORIZE', severity: 'danger', message: 'x' }],
        lastSyncAt: hoursAgo(2),
      }),
    ];
    expect(cases.map((item) => healthOf(item, NOW).status)).toEqual(['bad', 'bad', 'bad', 'bad']);
  });

  it('os avisos: lendo, consentimento e leitura atrasada', () => {
    expect(healthOf(connection({ isSyncing: true, lastSyncAt: hoursAgo(2) }), NOW).text).toBe(
      'lendo',
    );
    expect(
      healthOf(
        connection({
          alerts: [{ kind: 'CONSENT_EXPIRING', severity: 'warning', message: 'x' }],
          lastSyncAt: hoursAgo(2),
        }),
        NOW,
      ).text,
    ).toBe('consentimento vence logo');
    expect(healthOf(connection({ lastSyncAt: hoursAgo(30) }), NOW)).toEqual({
      status: 'attention',
      text: 'leitura atrasada',
      since: 'leu ontem',
    });
    expect(healthOf(connection({ lastSyncAt: null }), NOW).since).toBe('ainda não leu');
  });
});

describe('healthConclusion', () => {
  it('a frase do topo', () => {
    const ok = connection({ lastSyncAt: hoursAgo(2) });
    expect(healthConclusion([], NOW)).toBe('nenhum banco conectado');
    expect(healthConclusion([ok], NOW)).toBe('o banco está em dia');
    expect(healthConclusion([ok, ok], NOW)).toBe('todos os bancos estão em dia');
    expect(healthConclusion([ok, connection({ lastSyncAt: hoursAgo(48) })], NOW)).toBe(
      '1 banco com aviso',
    );
    expect(
      healthConclusion(
        [connection({ status: 'LOGIN_ERROR' }), connection({ status: 'OUTDATED' })],
        NOW,
      ),
    ).toBe('2 bancos precisam de atenção');
  });
});
