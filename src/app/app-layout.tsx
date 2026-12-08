import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/button';
import { Wordmark } from '@shared/ui/wordmark';
import { signOut } from '@features/auth/session';
import { useSession } from '@features/auth/session-store';

const NAV_ITEMS = [
  { to: '/', label: 'início' },
  { to: '/extrato', label: 'extrato' },
  { to: '/cartoes', label: 'cartões' },
  { to: '/recorrentes', label: 'recorrentes' },
  { to: '/pessoas', label: 'pessoas' },
  { to: '/conexoes', label: 'conexões' },
  { to: '/categorias', label: 'categorias' },
  { to: '/configuracoes', label: 'configurações' },
] as const;

export function AppLayout() {
  const session = useSession();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const firstName = session.status === 'authenticated' ? session.user.name.split(' ')[0] : '';

  const leave = async (): Promise<void> => {
    setLeaving(true);
    try {
      await signOut();
    } finally {
      await navigate('/entrar', { replace: true });
    }
  };

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
          <Wordmark className="shrink-0 text-2xl" />
          {/* Em tela estreita o menu rola de lado, em vez de empurrar a página. */}
          <nav
            aria-label="Principal"
            className="-my-1 flex min-w-0 gap-1 overflow-x-auto py-1 text-sm font-medium [scrollbar-width:none]"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to !== '/cartoes' && item.to !== '/pessoas'}
                className={({ isActive }) =>
                  clsx(
                    'shrink-0 rounded-full px-4 py-2 whitespace-nowrap transition-colors',
                    isActive ? 'bg-brand text-on-brand' : 'text-ink-muted hover:bg-raised',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <span className="hidden text-sm text-ink-muted sm:inline">{firstName}</span>
            <Button
              variant="ghost"
              className="h-10 px-4"
              loading={leaving}
              onClick={() => void leave()}
            >
              sair
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
