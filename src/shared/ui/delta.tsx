import { clsx } from 'clsx';
import { percentChange } from '@shared/lib/delta';
import { formatPercent } from '@shared/lib/format';
import { TrendDownIcon, TrendUpIcon } from './icons';
import { Money } from './money';

/**
 * Quanto um valor mudou contra outro, com seta, sinal e frase ("12% a mais
 * que nov"). A cor vem do significado: gasto que sobe é ruim, receita que
 * sobe é boa. Sem base para comparar, não mostra nada.
 */
export function Delta({
  now,
  before,
  meaning,
  against,
  mode = 'percent',
  short = false,
}: {
  readonly now: number;
  readonly before: number;
  readonly meaning: 'higherIsGood' | 'higherIsBad';
  /** Com o que se compara, já escrito: "nov", "a média". */
  readonly against: string;
  readonly mode?: 'percent' | 'money';
  /** Só a seta e o número, para listas; a frase inteira fica no `title`. */
  readonly short?: boolean;
}) {
  const change = percentChange(now, before);
  // Em %, precisa de uma base positiva; em dinheiro, a diferença basta.
  if (mode === 'percent' && change === null) return null;
  const diff = now - before;
  if (diff === 0 || (mode === 'percent' && change === 0)) {
    return short ? null : (
      <span className="text-xs font-semibold text-ink-muted">igual a {against}</span>
    );
  }
  const up = diff > 0;
  const good = up === (meaning === 'higherIsGood');
  const Arrow = up ? TrendUpIcon : TrendDownIcon;
  const phrase = `${up ? 'a mais' : 'a menos'} que ${against}`;
  return (
    <span
      data-meaning={good ? 'good' : 'bad'}
      title={
        short && mode === 'percent'
          ? `${formatPercent(Math.abs(change ?? 0))} ${phrase}`
          : undefined
      }
      className={clsx(
        'inline-flex items-center gap-1 text-xs font-semibold',
        good ? 'text-good' : 'text-bad',
      )}
    >
      <Arrow className="size-3.5 shrink-0" strokeWidth={2.4} />
      <span>
        {mode === 'money' ? (
          <Money cents={Math.abs(diff)} animate={false} />
        ) : (
          formatPercent(Math.abs(change ?? 0))
        )}
        {!short && ` ${phrase}`}
      </span>
    </span>
  );
}
