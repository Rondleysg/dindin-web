import { type ComponentProps, type ReactNode } from 'react';
import { Sparkline } from './charts/sparkline';
import { Delta } from './delta';
import { Money } from './money';
import { Panel } from './panel';
import { cn } from '@shared/lib/cn';

/**
 * O número principal de um assunto: o valor, a variação, a forma dos últimos
 * meses e uma dica. `value` troca o dinheiro por outra coisa (uma taxa, uma
 * etiqueta "nada atrasado").
 */
export function KpiCard({
  label,
  cents = 0,
  value,
  delta,
  trend,
  hint,
  axis,
  size = 'kpi',
  tone = 'surface',
  meaning,
  className,
}: {
  readonly label: string;
  readonly cents?: number;
  readonly value?: ReactNode;
  readonly delta?: Omit<ComponentProps<typeof Delta>, 'now'>;
  readonly trend?: readonly number[];
  readonly hint?: ReactNode;
  readonly axis?: string;
  readonly size?: 'kpi' | 'hero';
  readonly tone?: 'surface' | 'brand';
  readonly meaning?: 'good' | 'bad';
  readonly className?: string;
}) {
  return (
    <Panel title={label} axis={axis} tone={tone} className={cn('gap-3', className)}>
      {value ?? <Money cents={cents} size={size} meaning={meaning} className="whitespace-nowrap" />}
      {(delta || trend) && (
        <div className="flex items-end justify-between gap-3">
          {delta ? <Delta now={cents} {...delta} /> : <span />}
          {trend && (
            <Sparkline values={trend} label={`${label} nos últimos meses`} className="h-8 w-24" />
          )}
        </div>
      )}
      {hint && (
        <p className={tone === 'brand' ? 'text-xs opacity-75' : 'text-xs text-ink-muted'}>{hint}</p>
      )}
    </Panel>
  );
}
