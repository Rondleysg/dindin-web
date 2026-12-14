import { type ReactNode } from 'react';
import { clsx } from 'clsx';
import { AttentionIcon, WarningIcon } from './icons';

/**
 * Mensagem em destaque, com o ícone do tom. `danger` (padrão) é erro ou algo
 * que já parou, com `role="alert"` para ser anunciado na hora. `warning` é
 * algo que vai parar se nada for feito, anunciado sem interromper.
 */
export function Alert({
  children,
  tone = 'danger',
}: {
  readonly children: ReactNode;
  readonly tone?: 'danger' | 'warning';
}) {
  const Icon = tone === 'danger' ? WarningIcon : AttentionIcon;
  return (
    <div
      className={clsx(
        'flex items-start gap-2.5 rounded-field border px-4 py-3 text-sm',
        tone === 'danger'
          ? 'border-bad/30 bg-bad/10 text-bad'
          : 'border-attention/30 bg-attention/10 text-attention',
      )}
    >
      <Icon className="mt-px size-4 shrink-0" strokeWidth={2.2} />
      <p role={tone === 'danger' ? 'alert' : 'status'} className="min-w-0">
        {children}
      </p>
    </div>
  );
}
