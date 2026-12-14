import { type ReactNode } from 'react';

/** O título de uma seção da tela: o nome (ou a conclusão), de que tempo fala e uma ação ao lado. */
export function SectionHeader({
  title,
  axis,
  action,
  level = 2,
}: {
  readonly title: ReactNode;
  readonly axis?: string;
  readonly action?: ReactNode;
  readonly level?: 2 | 3;
}) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <Heading className="text-lg font-extrabold tracking-tight">{title}</Heading>
        {axis && <p className="text-xs text-ink-muted">{axis}</p>}
      </div>
      {action}
    </div>
  );
}
