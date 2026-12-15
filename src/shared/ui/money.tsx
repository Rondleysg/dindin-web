import { cn } from '@shared/lib/cn';
import { AnimatedNumber } from './charts/animated-number';
import { TrendDownIcon, TrendUpIcon } from './icons';
import { useMoneyFormat } from './use-money-format';

type Size = 'hero' | 'kpi' | 'card' | 'list' | 'aux';

/** A escala dos números (plano global, seção 2.3). `list` herda o tamanho do texto em volta. */
const SIZES: Record<Size, string> = {
  hero: 'text-[2.75rem] leading-none font-extrabold tracking-tight sm:text-6xl 2xl:text-7xl',
  kpi: 'text-3xl font-extrabold tracking-tight',
  card: 'text-2xl font-bold',
  list: '',
  aux: 'text-xs font-medium text-ink-muted',
};

/**
 * O número herói em partes, como no will bank: o sinal, o "R$" e os centavos
 * menores e mais leves; os reais grandes. O texto lido continua inteiro.
 */
function HeroParts({ text }: { readonly text: string }) {
  const match = /^([+\-−]\s?)?(R\$\s?)(.+?)(,\d{2})?$/.exec(text);
  if (!match) return text;
  const [, sign = '', symbol, whole, cents = ''] = match;
  const small = 'text-[0.6em] font-semibold';
  return (
    <>
      {sign && <span className={small}>{sign}</span>}
      <span className={small}>{symbol}</span>
      {whole}
      {cents && <span className={small}>{cents}</span>}
    </>
  );
}

/**
 * Um valor em dinheiro. Respeita o modo "ocultar valores" (vira `R$ ••••`,
 * sem animação), alinha os algarismos em coluna e, com `meaning`, ganha a cor
 * e a seta de bom ou ruim. `hero` e `kpi` contam do valor anterior ao novo.
 */
export function Money({
  cents,
  currency = 'BRL',
  size = 'list',
  signed = false,
  meaning,
  compact = false,
  animate = size === 'hero' || size === 'kpi',
  className,
}: {
  readonly cents: number;
  readonly currency?: string;
  readonly size?: Size;
  /** `+ R$ 10,00` / `− R$ 10,00`. */
  readonly signed?: boolean;
  readonly meaning?: 'good' | 'bad';
  /** `R$ 1,2 mil`, só em resumo; o valor cheio aparece ao passar o mouse. */
  readonly compact?: boolean;
  readonly animate?: boolean;
  readonly className?: string;
}) {
  const money = useMoneyFormat();
  const format = (value: number): string =>
    compact
      ? money.formatCompactCents(value, currency)
      : signed
        ? money.formatSignedCents(value, currency)
        : money.formatCents(value, currency);
  const full = signed
    ? money.formatSignedCents(cents, currency)
    : money.formatCents(cents, currency);
  const Arrow = meaning === 'good' ? TrendUpIcon : meaning === 'bad' ? TrendDownIcon : null;
  const content =
    animate && !money.hidden ? (
      <AnimatedNumber
        value={cents}
        format={format}
        render={size === 'hero' ? (text) => <HeroParts text={text} /> : undefined}
      />
    ) : size === 'hero' ? (
      <HeroParts text={format(cents)} />
    ) : (
      format(cents)
    );

  return (
    <span
      title={compact && !money.hidden ? full : undefined}
      className={cn(
        'tabular-nums',
        SIZES[size],
        Arrow && 'inline-flex items-center gap-1',
        meaning === 'good' && 'text-good',
        meaning === 'bad' && 'text-bad',
        className,
      )}
    >
      {Arrow && <Arrow className="size-[0.9em] shrink-0" strokeWidth={2.4} />}
      {Arrow ? <span>{content}</span> : content}
    </span>
  );
}
