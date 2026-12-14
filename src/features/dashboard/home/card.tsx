import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { ENTER } from '@shared/ui/motion/presets';
import { clsx } from 'clsx';

/** Um card do início: título, de que tempo ele fala, e o conteúdo. */
export function Card({
  title,
  label = title,
  axis,
  action,
  tone = 'surface',
  className,
  children,
}: {
  readonly title: string;
  /** O nome da região, para leitor de tela e testes; por padrão, o título. */
  readonly label?: string;
  readonly axis?: string;
  readonly action?: ReactNode;
  readonly tone?: 'surface' | 'brand';
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <motion.section
      variants={ENTER}
      aria-label={label}
      className={clsx(
        'flex min-w-0 flex-col gap-4 rounded-card p-6',
        tone === 'brand' ? 'bg-brand text-on-brand' : 'border border-line bg-surface',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold">{title}</h3>
          {axis && (
            <p className={clsx('text-xs', tone === 'brand' ? 'opacity-75' : 'text-ink-muted')}>
              {axis}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </motion.section>
  );
}
