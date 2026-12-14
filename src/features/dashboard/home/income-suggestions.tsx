import { useState } from 'react';
import { Alert } from '@shared/ui/alert';
import { useCreateRecurrence } from '@features/recurrences/use-recurrences';
import { type IIncomeSuggestion } from '../dashboard-api';
import { Money } from '@shared/ui/money';

/** As sugestões que eu disse que não são receita, por conta e trecho. */
const DISMISSED_KEY = 'dindin:income-suggestions-dismissed';

function keyOf(suggestion: IIncomeSuggestion): string {
  return `${suggestion.accountId}|${suggestion.contains}`;
}

function readDismissed(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Entradas que voltam todo mês e ainda esperam classificação. "É receita"
 * cria a receita recorrente: o que ela reconhece, deste mês e dos anteriores,
 * passa a contar na sobra.
 */
export function IncomeSuggestions({
  suggestions,
}: {
  readonly suggestions: readonly IIncomeSuggestion[];
}) {
  const [dismissed, setDismissed] = useState(readDismissed);
  const create = useCreateRecurrence();
  const visible = suggestions.filter((s) => !dismissed.includes(keyOf(s)));
  if (visible.length === 0) return null;

  const dismiss = (suggestion: IIncomeSuggestion): void => {
    const next = [...dismissed, keyOf(suggestion)];
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    setDismissed(next);
  };

  return (
    <section
      aria-label="parece receita"
      className="space-y-3 rounded-card border border-brand bg-brand/10 px-5 py-4"
    >
      <div>
        <h3 className="font-bold">isto parece receita</h3>
        <p className="hidden text-sm text-ink-muted sm:block">
          entradas que voltam todo mês e ainda não contam na sobra. marque a que for salário ou
          outra receita fixa, e o Dindin passa a reconhecê-la sozinho.
        </p>
      </div>
      {create.isError && <Alert>Não foi possível criar a receita. Tente de novo.</Alert>}
      <ul className="divide-y divide-line">
        {visible.map((suggestion) => (
          <li
            key={keyOf(suggestion)}
            className="flex flex-wrap items-center justify-between gap-3 py-2.5"
          >
            <p className="min-w-0 text-sm">
              <span className="font-semibold">{suggestion.name}</span>:{' '}
              <span className="tabular-nums">
                cerca de <Money cents={suggestion.amountCents} />
              </span>
              , por volta do dia {suggestion.dayOfMonth}, em {suggestion.months} dos últimos 6 meses
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                disabled={create.isPending}
                onClick={() =>
                  create.mutate({
                    kind: 'INCOME',
                    name: suggestion.name,
                    amountCents: suggestion.amountCents,
                    dayOfMonth: suggestion.dayOfMonth,
                    accountId: suggestion.accountId,
                    contains: suggestion.contains,
                    tolerancePercent: suggestion.tolerancePercent,
                    categoryId: null,
                    shares: null,
                    startMonth: null,
                    endMonth: null,
                  })
                }
                className="rounded-full bg-brand px-4 py-1.5 text-sm font-bold text-on-brand transition-transform active:scale-95 disabled:opacity-60"
              >
                é receita
              </button>
              <button
                type="button"
                onClick={() => dismiss(suggestion)}
                className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold transition-transform hover:bg-raised active:scale-95"
              >
                não é
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
