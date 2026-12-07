import { NavLink, Outlet } from 'react-router';
import { clsx } from 'clsx';

const NAV_ITEMS = [{ to: '/', label: 'Início' }] as const;

export function AppLayout() {
  return (
    <div className="min-h-dvh bg-surface text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center gap-8 px-4 py-3">
          <span className="text-lg font-semibold tracking-tight text-brand">Dindin</span>
          <nav aria-label="Principal" className="flex gap-4 text-sm">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end
                className={({ isActive }) =>
                  clsx('hover:text-brand', isActive ? 'font-medium text-brand' : 'text-ink-muted')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
