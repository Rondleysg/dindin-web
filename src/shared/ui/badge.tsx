import { type ReactNode } from 'react';
import { clsx } from 'clsx';

type Tone = 'neutral' | 'brand' | 'positive' | 'negative';

const TONES: Record<Tone, string> = {
  neutral: 'bg-raised text-ink-muted',
  brand: 'bg-brand text-on-brand',
  positive: 'bg-positive/15 text-positive',
  negative: 'bg-negative/15 text-negative',
};

/** Etiqueta curta em pílula: "pendente", "sandbox", "vence em 12 dias". */
export function Badge({
  tone = 'neutral',
  children,
}: {
  readonly tone?: Tone;
  readonly children: ReactNode;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}
