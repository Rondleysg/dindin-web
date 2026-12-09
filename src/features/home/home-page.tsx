import { useSession } from '@features/auth/session-store';
import { MonthSummary } from '@features/dashboard/month-summary';
import { ConnectionAlertsBanner } from '@features/connections/connection-alerts-banner';
import { Alert } from '@shared/ui/alert';
import { useApiStatus, type ApiStatus } from './use-api-status';

/** Só aparece quando algo está errado: com tudo funcionando, não há o que dizer. */
const PROBLEM_COPY: Partial<Record<ApiStatus, string>> = {
  'database-down':
    'O Dindin está com dificuldade para acessar os seus dados agora. Tente de novo em instantes.',
  unreachable: 'Não foi possível conectar ao Dindin. Tente de novo em instantes.',
};

export function HomePage() {
  const session = useSession();
  const problem = PROBLEM_COPY[useApiStatus()];
  const firstName = session.status === 'authenticated' ? session.user.name.split(' ')[0] : null;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {firstName ? `oi, ${firstName.toLowerCase()}.` : 'oi.'}
        </h1>
        <p className="mt-1 text-ink-muted">o seu mês, lido direto do banco.</p>
      </div>
      {problem && <Alert>{problem}</Alert>}
      <ConnectionAlertsBanner />
      <MonthSummary />
    </section>
  );
}
