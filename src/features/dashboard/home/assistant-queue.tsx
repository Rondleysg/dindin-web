import { useState } from 'react';
import { clsx } from 'clsx';
import { formatSince, plural } from '@shared/lib/format';
import { Panel } from '@shared/ui/panel';
import { STATUS_TONES } from '@shared/ui/status-tones';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { type IDashboard } from '../dashboard-api';
import { TONES } from './insight-tones';

/** Quantos avisos o celular mostra antes do "ver mais": os números vêm logo depois. */
const PHONE_LIMIT = 2;

/**
 * A fila dos avisos que um assistente escreveu quando achou que valia, do
 * mais recente ao mais antigo, cada um com quem escreveu e quando. Fica
 * separada das frases do Dindin: aquelas são conta; estas, leitura.
 */
export function AssistantQueue({
  insights,
}: {
  readonly insights: IDashboard['assistantInsights'];
}) {
  const { maskMoney } = useMoneyFormat();
  const [all, setAll] = useState(false);
  if (insights.length === 0) return null;
  const hidden = insights.length - PHONE_LIMIT;
  return (
    <Panel
      title="avisos do assistente"
      axis={`${plural(insights.length, 'aviso', 'avisos')}, do mais recente ao mais antigo`}
      className="gap-3 p-5"
    >
      <ol className="divide-y divide-line">
        {insights.map((insight, index) => {
          const tone = TONES[insight.tone];
          return (
            <li
              key={insight.id}
              className={clsx(
                'flex items-start gap-3 py-2.5 first:pt-0 last:pb-0',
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
              <p className="min-w-0 text-sm">
                <span className="sr-only">{tone.word}: </span>
                {maskMoney(insight.text)}{' '}
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {insight.author} ·{' '}
                  <time dateTime={insight.createdAt}>{formatSince(insight.createdAt)}</time>
                </span>
              </p>
            </li>
          );
        })}
      </ol>
      {!all && hidden > 0 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="self-start text-sm font-semibold underline underline-offset-4 md:hidden"
        >
          ver mais {hidden}
        </button>
      )}
    </Panel>
  );
}
