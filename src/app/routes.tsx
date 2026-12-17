import { type RouteObject } from 'react-router';
import { AppLayout } from '@app/app-layout';
import { NotFoundPage } from '@app/not-found-page';
import { HomePage } from '@features/home/home-page';
import { ConnectionsPage } from '@features/connections/connections-page';
import { MovementsPage } from '@features/movements/movements-page';
import { CategoriesPage } from '@features/classification/categories-page';
import { CardsPage } from '@features/cards/cards-page';
import { BillPage } from '@features/cards/bill-page';
import { LoansPage } from '@features/loans/loans-page';
import { LoanPage } from '@features/loans/loan-page';
import { InvestmentsPage } from '@features/investments/investments-page';
import { PeoplePage } from '@features/people/people-page';
import { PersonPage } from '@features/people/person-page';
import { RecurrencesPage } from '@features/recurrences/recurrences-page';
import { SettingsPage } from '@features/settings/settings-page';
import { LoginPage } from '@features/auth/login-page';
import { AuthorizePage } from '@features/auth/authorize-page';
import { SessionGate } from '@features/auth/session-gate';
import { ProtectedRoute, PublicOnlyRoute } from '@features/auth/route-guards';

/** As rotas, separadas do router para que os testes montem um memory router com elas. */
export const routes: RouteObject[] = [
  {
    element: <SessionGate />,
    children: [
      {
        element: <PublicOnlyRoute />,
        children: [{ path: '/entrar', element: <LoginPage /> }],
      },
      {
        element: <ProtectedRoute />,
        children: [
          // Fora do layout: é a tela que o app abre para pedir acesso.
          { path: '/autorizar', element: <AuthorizePage /> },
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <HomePage /> },
              { path: '/extrato', element: <MovementsPage /> },
              { path: '/conexoes', element: <ConnectionsPage /> },
              { path: '/cartoes', element: <CardsPage /> },
              { path: '/cartoes/:cardId/:month', element: <BillPage /> },
              { path: '/emprestimos', element: <LoansPage /> },
              { path: '/emprestimos/:loanId', element: <LoanPage /> },
              { path: '/investimentos', element: <InvestmentsPage /> },
              { path: '/pessoas', element: <PeoplePage /> },
              { path: '/pessoas/:personId', element: <PersonPage /> },
              { path: '/recorrentes', element: <RecurrencesPage /> },
              { path: '/categorias', element: <CategoriesPage /> },
              { path: '/configuracoes', element: <SettingsPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];
