import { type ReactNode } from 'react';
import { clsx } from 'clsx';
import { type Status, STATUS_TONES } from './status-tones';

export { type Status } from './status-tones';

/**
 * Estado com julgamento, em pílula: ícone e palavra na cor do significado
 * ("em dia", "atrasado", "vence em 2 dias", "previsto"). Etiqueta sem
 * julgamento ("manual", "sandbox") continua no `Badge`.
 */
export function StatusBadge({
  status,
  children,
}: {
  readonly status: Status;
  readonly children: ReactNode;
}) {
  const { className, Icon } = STATUS_TONES[status];
  return (
    <span
      data-status={status}
      className={clsx(
        'inline-flex items-center gap-1 rounded-full py-0.5 pr-2.5 pl-2 text-xs font-semibold',
        !Icon && 'pl-2.5',
        className,
      )}
    >
      {Icon && <Icon className="size-3.5 shrink-0" strokeWidth={2.4} />}
      {children}
    </span>
  );
}
