import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProviders } from '@app/providers';
import { installApiAuth } from '@features/auth/session';
import './index.css';

installApiAuth();

const root = document.getElementById('root');
if (!root) {
  throw new Error('Elemento #root não encontrado no index.html');
}

createRoot(root).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>,
);
