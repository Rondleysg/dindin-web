import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { clsx } from 'clsx';
import { cn } from '@shared/lib/cn';
import { DURATION, EASE_OUT, ENTER } from './motion/presets';

type Tone = 'surface' | 'brand' | 'raised';

const TONES: Record<Tone, string> = {
  surface: 'border border-line bg-surface',
  brand: 'bg-brand text-on-brand',
  raised: 'bg-raised',
};

/**
 * O card do Dindin: título, de que tempo ele fala, uma ação e o conteúdo.
 * Com `conclusion`, a frase-conclusão vira o título grande e `title` vira o
 * rótulo pequeno em cima. Entra com `ENTER` quando o pai usa `FIRST_LOAD`.
 */
export function Panel({
  title,
  conclusion,
  label = title,
  axis,
  action,
  tone = 'surface',
  interactive = false,
  as = 'section',
  className,
  children,
}: {
  readonly title: string;
  readonly conclusion?: ReactNode;
  /** O nome da região, para leitor de tela e testes; por padrão, o título. */
  readonly label?: string;
  readonly axis?: string;
  readonly action?: ReactNode;
  readonly tone?: Tone;
  /** Sobe um pouco no hover: só quando o painel inteiro é um link. */
  readonly interactive?: boolean;
  readonly as?: 'section' | 'div' | 'article';
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const Tag = motion[as];
  const muted = tone === 'brand' ? 'opacity-75' : 'text-ink-muted';
  return (
    <Tag
      variants={ENTER}
      aria-label={as === 'div' ? undefined : label}
      whileHover={interactive ? { y: -2 } : undefined}
      transition={interactive ? { duration: DURATION.hover, ease: EASE_OUT } : undefined}
      className={cn(
        'flex min-w-0 flex-col gap-4 rounded-card p-6',
        TONES[tone],
        interactive && 'transition-colors hover:border-ink/25',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {conclusion ? (
            <>
              <p className={clsx('text-xs font-semibold', muted)}>{title}</p>
              <h3 className="text-lg leading-snug font-extrabold tracking-tight">{conclusion}</h3>
            </>
          ) : (
            <h3 className="font-bold">{title}</h3>
          )}
          {axis && <p className={clsx('text-xs', muted)}>{axis}</p>}
        </div>
        {action}
      </div>
      {children}
    </Tag>
  );
}
