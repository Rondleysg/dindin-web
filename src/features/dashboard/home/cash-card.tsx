import { motion, useReducedMotion } from 'motion/react';
import { AnimatedNumber } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { heroNumberClass } from '@shared/ui/hero-number';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';

/**
 * O saldo do mês nas contas: o que entrou menos o que saiu, classificado ou
 * não. Cada lado tem a sua barra, do tamanho do maior dos dois.
 */
export function CashCard({ cash }: { readonly cash: IDashboard['cash'] }) {
  const { formatCents, formatSignedCents } = useMoneyFormat();
  const reduce = useReducedMotion();
  const largest = Math.max(cash.inCents, cash.outCents);
  const sides = [
    { key: 'in', name: 'entrou', value: cash.inCents, className: 'bg-positive' },
    { key: 'out', name: 'saiu', value: cash.outCents, className: 'bg-negative' },
  ];
  const moved = Math.abs(cash.ownTransfersCents);

  return (
    <Panel title="saldo do mês" axis="o que entrou menos o que saiu das suas contas">
      <AnimatedNumber
        value={cash.balanceCents}
        format={formatSignedCents}
        className={heroNumberClass(formatSignedCents(cash.balanceCents))}
      />
      {largest === 0 ? (
        <p className="text-sm text-ink-muted">nada entrou nem saiu das contas neste mês.</p>
      ) : (
        <dl className="space-y-3 text-sm">
          {sides.map((side, index) => (
            <div key={side.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">{side.name}</dt>
                <dd className="font-semibold tabular-nums">
                  <Money cents={side.value} />
                </dd>
              </div>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-raised">
                {side.value > 0 && (
                  <motion.div
                    className={`h-full origin-left rounded-full ${side.className}`}
                    style={{ width: `${(side.value / largest) * 100}%` }}
                    initial={reduce ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: DURATION.bars,
                      delay: 0.2 + index * 0.08,
                      ease: EASE_OUT,
                    }}
                  />
                )}
              </div>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-auto space-y-1 text-xs text-ink-muted">
        {moved > 0 && (
          <p>
            {formatCents(moved)}{' '}
            {cash.ownTransfersCents < 0
              ? 'foram para caixinhas ou contas suas fora do Dindin'
              : 'voltaram de caixinhas ou contas suas fora do Dindin'}{' '}
            e não contam aqui.
          </p>
        )}
        <p>compras no cartão entram quando a fatura é paga.</p>
      </div>
    </Panel>
  );
}
