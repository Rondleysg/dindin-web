import { type ComponentType, type SVGProps } from 'react';
import { AttentionIcon, CheckIcon, ClockIcon, WarningIcon } from './icons';

export type Status = 'good' | 'bad' | 'attention' | 'projected' | 'neutral';

/** Cor e ícone de cada significado, para quem desenha o próprio marcador (ex.: as frases do início). */
export const STATUS_TONES: Record<
  Status,
  { readonly className: string; readonly Icon: ComponentType<SVGProps<SVGSVGElement>> | null }
> = {
  good: { className: 'bg-good/15 text-good', Icon: CheckIcon },
  bad: { className: 'bg-bad/15 text-bad', Icon: WarningIcon },
  attention: { className: 'bg-attention/15 text-attention', Icon: AttentionIcon },
  projected: { className: 'bg-raised text-ink-muted', Icon: ClockIcon },
  neutral: { className: 'bg-raised text-ink-muted', Icon: null },
};
