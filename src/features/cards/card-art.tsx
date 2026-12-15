import { shortEntityName } from '@features/investments/investment-labels';
import { type ICard, cardLabel } from './cards-api';

/**
 * Um cartãozinho desenhado: o nome, os 4 últimos números e o banco. Escuro nos dois temas,
 * para o amarelo ficar só no destaque da tela; sem bandeira nem logo. O nome
 * acessível é o mesmo do resto do app ("platinum •• 4019").
 */
export function CardArt({ card }: { readonly card: ICard }) {
  return (
    <div className="relative flex aspect-[1.586] w-full max-w-72 shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-ink p-4 text-canvas shadow-sm dark:bg-raised dark:text-ink dark:ring-1 dark:ring-line">
      <h2 className="sr-only">{cardLabel(card)}</h2>
      {/* Um brilho de canto, para não ser um retângulo chapado. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-canvas/10 blur-2xl dark:bg-ink/10"
      />
      <div aria-hidden className="flex items-start justify-between gap-3">
        <span className="h-6 w-8 rounded-md bg-gradient-to-br from-canvas/50 to-canvas/15 dark:from-ink/50 dark:to-ink/15" />
        {card.institution && (
          <span className="truncate text-xs font-semibold opacity-70">
            {shortEntityName(card.institution)}
          </span>
        )}
      </div>
      <div aria-hidden className="min-w-0">
        <p className="truncate text-sm font-bold tracking-tight">{card.name}</p>
        <p className="text-lg font-semibold tracking-[0.2em] tabular-nums opacity-90">
          •••• {card.numberLast4 ?? '••••'}
        </p>
      </div>
    </div>
  );
}
