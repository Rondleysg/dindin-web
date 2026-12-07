import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { Wordmark } from '@shared/ui/wordmark';
import { restoreSession } from './session';
import { useSession } from './session-store';

/**
 * Antes de qualquer rota, pergunta ao servidor se há sessão (pelo cookie). Sem
 * isso, recarregar a página mandaria para o login quem já tinha entrado.
 */
export function SessionGate() {
  const session = useSession();

  useEffect(() => {
    if (session.status === 'unknown') void restoreSession();
  }, [session.status]);

  if (session.status === 'unknown') {
    return (
      <div className="grid min-h-dvh place-items-center" aria-busy="true">
        <Wordmark className="animate-pulse text-4xl" />
        <span className="sr-only">Carregando</span>
      </div>
    );
  }
  return <Outlet />;
}
