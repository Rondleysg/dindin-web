import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { STATUS_TONES } from '@shared/ui/status-tones';
import { TONES } from './insight-tones';
import { type IDashboard } from '../dashboard-api';
import { EASE_OUT } from '@shared/ui/motion/presets';
import { useMoneyFormat } from '@shared/ui/use-money-format';

/** Quantas frases o celular mostra antes do "ver mais": os números vêm logo depois. */
const PHONE_LIMIT = 2;

/** As frases da API sobre o mês, lado a lado: o que chama atenção agora. */
export function InsightsStrip({ insights }: { readonly insights: IDashboard['insights'] }) {
  const { maskMoney } = useMoneyFormat();
  const reduce = useReducedMotion();
  const [all, setAll] = useState(false);
  if (insights.length === 0) return null;
  const hidden = insights.length - PHONE_LIMIT;
  return (
    <section aria-label="o que chama atenção">
      <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {insights.map((insight, index) => {
          const tone = TONES[insight.tone];
          return (
            <motion.li
              key={insight.code + insight.text}
              initial={reduce ? false : { opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.3 + index * 0.08, ease: EASE_OUT }}
              className={clsx(
                'flex items-start gap-3 rounded-card border border-line bg-surface px-4 py-3',
                // No celular, as primeiras; o resto aparece ao pedir.
                !all && index >= PHONE_LIMIT && 'hidden md:flex',
              )}
            >
              <span
                aria-hidden
                className={clsx(
                  'grid size-7 shrink-0 place-items-center rounded-full',
                  STATUS_TONES[tone.status].className,
                )}
              >
                <tone.Mark className="size-4" strokeWidth={2.4} />
              </span>
              <p className="text-sm">
                <span className="sr-only">{tone.word}: </span>
                {maskMoney(insight.text)}
              </p>
            </motion.li>
          );
        })}
      </ul>
      {!all && hidden > 0 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-2 text-sm font-semibold underline underline-offset-4 md:hidden"
        >
          ver mais {hidden}
        </button>
      )}
    </section>
  );
}
