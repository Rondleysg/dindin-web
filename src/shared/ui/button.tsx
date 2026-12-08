import { type ButtonHTMLAttributes } from 'react';
import { cn } from '@shared/lib/cn';

type Variant = 'primary' | 'dark' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover active:bg-brand-press',
  dark: 'bg-ink text-canvas hover:opacity-90 active:opacity-80',
  ghost: 'bg-transparent text-ink hover:bg-raised',
};

export interface IButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant;
  readonly block?: boolean;
  /** Mostra o estado de carregando e bloqueia novo clique. */
  readonly loading?: boolean;
}

/** Botão em pílula. O `primary` é o amarelo da marca e vale um por tela. */
export function Button({
  variant = 'primary',
  block = false,
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: IButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled ?? loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-semibold',
        'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? 'Só um instante…' : children}
    </button>
  );
}
