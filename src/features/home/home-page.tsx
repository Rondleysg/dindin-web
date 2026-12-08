import { Link } from 'react-router';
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
      {problem && <Alert>{problem}</Alert>}
      <ConnectionAlertsBanner />
      <MonthSummary />
    </section>
  );
}
