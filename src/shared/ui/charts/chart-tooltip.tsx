import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { clsx } from 'clsx';
import { DURATION } from '@shared/ui/motion/presets';

/**
 * O detalhe dos gráficos, um só para todos: escuro, acima do ponto, com uma
 * seta. `left` e `top` são a posição do ponto no gráfico, em %; perto das
 * bordas o balão para em 12% ou 88%, para não sair do card. Só opacidade.
 */
export function ChartTooltip({
  left,
  top = 0,
  title,
  children,
  className,
}: {
  readonly left: number;
  readonly top?: number;
  readonly title?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  const clamped = Math.min(88, Math.max(12, left));
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: DURATION.tooltip, ease: 'easeOut' }}
      className={clsx(
        'pointer-events-none absolute z-20 min-w-36 -translate-x-1/2 -translate-y-full rounded-xl bg-ink px-3 py-2 text-xs text-canvas shadow-lg',
        className,
      )}
      style={{ left: `${clamped}%`, top: `calc(${top}% - 10px)` }}
    >
      {title && <p className="mb-1 font-semibold opacity-70">{title}</p>}
      <div className="space-y-0.5">{children}</div>
      <span
        aria-hidden
        className="absolute top-full left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-ink"
      />
    </motion.div>
  );
}

/** Uma linha do detalhe: a marca da série, o valor e o nome. */
export function TooltipRow({
  swatch,
  value,
  label,
}: {
  readonly swatch?: string;
  readonly value: ReactNode;
  readonly label: ReactNode;
}) {
  return (
    <p className="flex items-center gap-2">
      <span aria-hidden className={clsx('h-0.5 w-3 shrink-0 rounded-full', swatch)} />
      <span className="font-bold whitespace-nowrap tabular-nums">{value}</span>
      <span className="opacity-70">{label}</span>
    </p>
  );
}
