import { type RouteObject } from 'react-router';
import { AppLayout } from '@app/app-layout';
import { NotFoundPage } from '@app/not-found-page';
import { HomePage } from '@features/home/home-page';

/** As rotas, separadas do router para que os testes montem um memory router com elas. */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
