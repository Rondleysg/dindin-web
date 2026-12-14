import { type ReactNode } from 'react';
import { clsx } from 'clsx';
import { Button } from './button';
import { EmptyIcon, RetryIcon } from './icons';

/** Um bloco cinza que pulsa: o lugar de algo que ainda está chegando. */
export function Skeleton({ className }: { readonly className?: string }) {
  return <div aria-hidden className={clsx('animate-pulse rounded-field bg-raised', className)} />;
}

export function SkeletonText({ lines = 3 }: { readonly lines?: number }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={clsx('h-3.5', index === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

/** O formato de um card com número: rótulo, valor grande e uma linha de dica. */
export function SkeletonKpi() {
  return (
    <div className="space-y-4 rounded-card border border-line bg-surface p-6">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-3 w-32" />
    </div>
  );
}

export function SkeletonChart({ height = 'h-40' }: { readonly height?: string }) {
  return (
    <div className="space-y-4 rounded-card border border-line bg-surface p-6">
      <Skeleton className="h-3.5 w-32" />
      <Skeleton className={clsx('w-full rounded-card', height)} />
    </div>
  );
}

/** O formato de uma lista: linhas com nome à esquerda e valor à direita. */
export function SkeletonList({ rows = 5 }: { readonly rows?: number }) {
  return (
    <div className="divide-y divide-line rounded-card border border-line bg-surface">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

/**
 * Enquanto a tela carrega: o esqueleto do formato dela. `label` ("carregando
 * o extrato") é o nome da região, lido por leitor de tela.
 */
export function Loading({
  label,
  children,
}: {
  readonly label: string;
  readonly children?: ReactNode;
}) {
  return (
    <div role="status" aria-label={label} aria-busy className="space-y-4">
      {children ?? <SkeletonList rows={3} />}
    </div>
  );
}

/** Uma lista sem nada ainda: o ícone, a frase e, se houver, o que fazer. */
export function EmptyState({
  title,
  description,
  action,
}: {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-raised text-ink-muted">
        <EmptyIcon className="size-6" />
      </span>
      <p className="max-w-md text-sm font-semibold">{title}</p>
      {description && <p className="max-w-md text-sm text-ink-muted">{description}</p>}
      {action}
    </div>
  );
}

/** Não deu para carregar: a frase e o botão "tentar de novo", que refaz a busca. */
export function ErrorState({
  title,
  onRetry,
}: {
  readonly title: ReactNode;
  readonly onRetry?: () => unknown;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-bad/30 bg-bad/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p role="alert" className="text-sm font-semibold text-bad">
        {title}
      </p>
      {onRetry && (
        <Button variant="ghost" className="h-10 shrink-0 px-4" onClick={() => void onRetry()}>
          <RetryIcon className="size-4" />
          tentar de novo
        </Button>
      )}
    </div>
  );
}
