import { clsx } from 'clsx';

export interface ILegendItem {
  readonly key: string;
  readonly label: string;
  /** `solid` é o que já aconteceu; `dashed` e `hatched`, o previsto. */
  readonly swatch?: 'solid' | 'dashed' | 'hatched';
  /** A cor da série, como classe (`bg-series-1`, `border-series-1`). */
  readonly className: string;
}

/** A legenda dos gráficos com mais de uma série. */
export function ChartLegend({ items }: { readonly items: readonly ILegendItem[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-muted">
      {items.map(({ key, label, swatch = 'solid', className }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={clsx(
              'inline-block h-2.5 w-3.5 shrink-0 rounded-[3px]',
              swatch === 'dashed' && 'border-2 border-dashed bg-transparent',
              swatch === 'hatched' &&
                'bg-[repeating-linear-gradient(45deg,currentColor_0_2px,transparent_2px_4px)]',
              className,
            )}
          />
          {label}
        </li>
      ))}
    </ul>
  );
}
