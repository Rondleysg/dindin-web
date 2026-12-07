import { Navigate, Outlet, useLocation } from 'react-router';
import { useSession } from './session-store';

export interface ILoginRedirectState {
  readonly from?: string;
}

/** Só entra quem tem sessão. O resto vai para o login e volta para onde ia. */
export function ProtectedRoute() {
  const session = useSession();
  const location = useLocation();

  if (session.status !== 'authenticated') {
    const state: ILoginRedirectState = { from: `${location.pathname}${location.search}` };
    return <Navigate to="/entrar" replace state={state} />;
  }
  return <Outlet />;
}

/** O login não faz sentido para quem já entrou. */
export function PublicOnlyRoute() {
  const session = useSession();
  return session.status === 'authenticated' ? <Navigate to="/" replace /> : <Outlet />;
}
