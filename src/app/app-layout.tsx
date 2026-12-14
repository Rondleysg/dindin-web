import { useState, type ComponentType, type SVGProps } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/button';
import { Wordmark } from '@shared/ui/wordmark';
import {
  CardIcon,
  CategoryIcon,
  ConnectionIcon,
  EyeIcon,
  EyeOffIcon,
  HomeIcon,
  InvestmentIcon,
  LoanIcon,
  PeopleIcon,
  RecurrenceIcon,
  SettingsIcon,
  StatementIcon,
} from '@shared/ui/icons';
import { useHideValues, useHideValuesShortcut } from '@shared/ui/hide-values';
import { signOut } from '@features/auth/session';
import { useSession } from '@features/auth/session-store';

interface INavItem {
  readonly to: string;
  readonly label: string;
  readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Rotas com páginas filhas (`/cartoes/:id`) ficam marcadas nelas também. */
  readonly nested?: boolean;
}

const NAV_ITEMS: readonly INavItem[] = [
  { to: '/', label: 'início', icon: HomeIcon },
  { to: '/extrato', label: 'extrato', icon: StatementIcon },
  { to: '/cartoes', label: 'cartões', icon: CardIcon, nested: true },
  { to: '/emprestimos', label: 'empréstimos', icon: LoanIcon, nested: true },
  { to: '/investimentos', label: 'investimentos', icon: InvestmentIcon },
  { to: '/recorrentes', label: 'recorrentes', icon: RecurrenceIcon },
  { to: '/pessoas', label: 'pessoas', icon: PeopleIcon, nested: true },
  { to: '/categorias', label: 'categorias', icon: CategoryIcon },
  { to: '/conexoes', label: 'conexões', icon: ConnectionIcon },
  { to: '/configuracoes', label: 'configurações', icon: SettingsIcon },
];

/**
 * Um menu só, que muda de forma com a largura: barra de pílulas no topo até
 * `xl`, menu lateral fixo a partir dela, com o conteúdo usando a largura que
 * sobra. Um único `nav` evita dois menus "Principal" para o leitor de tela.
 */
export function AppLayout() {
  const session = useSession();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const { hidden, toggle } = useHideValues();
  useHideValuesShortcut();
  const EyeToggleIcon = hidden ? EyeOffIcon : EyeIcon;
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
    <div className="min-h-dvh xl:flex">
      <header
        className={clsx(
          'sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur',
          'xl:h-dvh xl:w-60 xl:shrink-0 xl:border-r xl:border-b-0 xl:bg-surface',
        )}
      >
        <div
          className={clsx(
            // No celular, o menu ganha uma linha só dele, abaixo da marca.
            'mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap',
            'xl:h-full xl:max-w-none xl:flex-col xl:items-stretch xl:gap-8 xl:px-4 xl:py-7',
          )}
        >
          <Wordmark className="shrink-0 text-2xl xl:px-3 xl:text-3xl" />
          {/* Em tela estreita o menu rola de lado, em vez de empurrar a página. */}
          <nav
            aria-label="Principal"
            className={clsx(
              '-my-1 order-last flex min-w-0 basis-full gap-1 overflow-x-auto py-1 text-sm font-medium [scrollbar-width:none] sm:order-none sm:basis-auto',
              // A borda some aos poucos: sinal de que há mais itens rolando de lado.
              '[mask-image:linear-gradient(to_right,black_80%,transparent)] xl:[mask-image:none]',
              'xl:my-0 xl:flex-col xl:overflow-visible xl:py-0 xl:text-[0.95rem]',
            )}
          >
            {NAV_ITEMS.map(({ to, label, icon: Icon, nested }) => (
              <NavLink
                key={to}
                to={to}
                end={!nested}
                className={({ isActive }) =>
                  clsx(
                    'flex shrink-0 items-center gap-3 rounded-full px-4 py-2 whitespace-nowrap transition-colors',
                    'xl:py-2.5',
                    isActive ? 'bg-brand text-on-brand' : 'text-ink-muted hover:bg-raised',
                  )
                }
              >
                <Icon className="hidden size-5 xl:block" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div
            className={clsx(
              'ml-auto flex shrink-0 items-center gap-2',
              'xl:mt-auto xl:ml-0 xl:justify-between xl:border-t xl:border-line xl:px-2 xl:pt-5',
            )}
          >
            <span className="hidden text-sm text-ink-muted sm:inline xl:mr-auto">{firstName}</span>
            <button
              type="button"
              onClick={toggle}
              aria-pressed={hidden}
              aria-label={hidden ? 'mostrar valores' : 'ocultar valores'}
              title={`${hidden ? 'mostrar valores' : 'ocultar valores'} (Shift+H)`}
              className="grid size-10 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-raised hover:text-ink active:scale-95"
            >
              <EyeToggleIcon className="size-5" />
            </button>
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
      <main className="mx-auto w-full max-w-5xl px-4 py-8 xl:max-w-[1680px] xl:flex-1 xl:px-10 xl:py-10">
        <Outlet />
      </main>
    </div>
  );
}
