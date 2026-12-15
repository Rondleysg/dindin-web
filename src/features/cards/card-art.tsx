import { clsx } from 'clsx';
import { shortEntityName } from '@features/investments/investment-labels';
import { InstitutionAvatar } from '@features/connections/connection-card';
import { cardColorOf } from './card-color';
import { type ICard, cardLabel } from './cards-api';

/** A classe do texto sobre a cor do banco: branco ou o grafite da marca, nos dois temas. */
const TEXT_ON: Record<'light' | 'dark', string> = {
  light: 'text-white',
  dark: 'text-[#141414]',
};

/**
 * Um cartãozinho desenhado: o banco, o nome e os 4 últimos números. Na cor do
 * banco quando ele tem uma (o texto claro ou escuro, o que ler melhor); sem
 * cor, escuro nos dois temas. O nome acessível é o mesmo do resto do app
 * ("platinum •• 4019").
 */
export function CardArt({ card }: { readonly card: ICard }) {
  const bank = cardColorOf(card);
  return (
    <div
      className={clsx(
        'relative flex aspect-[1.586] w-full max-w-72 shrink-0 flex-col justify-between overflow-hidden rounded-2xl p-4 shadow-sm',
        bank
          ? [TEXT_ON[bank.text], 'ring-1 ring-current/15']
          : 'bg-ink text-canvas dark:bg-raised dark:text-ink dark:ring-1 dark:ring-line',
      )}
      data-bank-color={bank?.color}
      style={bank ? { backgroundColor: bank.color } : undefined}
    >
      <h2 className="sr-only">{cardLabel(card)}</h2>
      {/* Um brilho de canto, para não ser um retângulo chapado. */}
      <span
        aria-hidden
        className={clsx(
          'pointer-events-none absolute -top-16 -right-12 size-44 rounded-full blur-2xl',
          bank ? 'bg-white/20' : 'bg-canvas/10 dark:bg-ink/10',
        )}
      />
      <div aria-hidden className="flex items-start justify-between gap-3">
        <span
          className={clsx(
            'h-6 w-8 rounded-md bg-gradient-to-br',
            bank
              ? 'from-current/50 to-current/15'
              : 'from-canvas/50 to-canvas/15 dark:from-ink/50 dark:to-ink/15',
          )}
        />
        {card.institution && (
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-xs font-semibold opacity-80">
              {shortEntityName(card.institution.name)}
            </span>
            {/* Só o logo de verdade: a inicial na cor do banco sumiria sobre o próprio cartão. */}
            {card.institution.imageUrl && (
              <InstitutionAvatar
                institution={card.institution}
                size="sm"
                className="ring-2 ring-current/20"
              />
            )}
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
