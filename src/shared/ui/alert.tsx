import { type ReactNode } from 'react';
import { clsx } from 'clsx';

/**
 * Mensagem em destaque. `danger` (padrão) é erro ou algo que já parou, com
 * `role="alert"` para o leitor de tela anunciar na hora. `warning` é algo
 * que vai parar se nada for feito, anunciado sem interromper.
 */
export function Alert({
  children,
  tone = 'danger',
}: {
  readonly children: ReactNode;
  readonly tone?: 'danger' | 'warning';
}) {
  return (
    <p
      role={tone === 'danger' ? 'alert' : 'status'}
      className={clsx(
        'rounded-field border px-4 py-3 text-sm',
        tone === 'danger'
          ? 'border-negative/30 bg-negative/10 text-negative'
          : 'border-warning/30 bg-warning/10 text-warning',
      )}
    >
      {children}
    </p>
  );
}
