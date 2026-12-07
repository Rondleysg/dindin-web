import { type ReactNode } from 'react';

/** Mensagem de erro de um formulário. `role="alert"` para o leitor de tela anunciar. */
export function Alert({ children }: { readonly children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-field border border-negative/30 bg-negative/10 px-4 py-3 text-sm text-negative"
    >
      {children}
    </p>
  );
}
