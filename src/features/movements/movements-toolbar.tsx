import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { accountLabel, type IAccountListItem } from '@features/accounts/accounts-api';
import { type ICategory } from '@features/classification/classification-api';
import {
  CHOOSABLE_CLASSIFICATIONS,
  CLASSIFICATION_LABEL,
} from '@features/classification/classification-labels';
import { formatShortDate, toCivilDate } from '@shared/lib/format';
import { CloseIcon, FilterIcon, SearchIcon } from '@shared/ui/icons';
import { EASE_OUT } from '@shared/ui/motion/presets';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { type IPeriodControls, type ISetFilter } from './movement-filters';
import { type IMovementFilters } from './movements-api';

const STATUS_OPTIONS = [
  { value: '', label: 'todos' },
  { value: 'PENDING', label: 'pendentes' },
  { value: 'POSTED', label: 'efetivados' },
];

/** A busca só vai para a URL (e para a API) depois de 300 ms sem tecla. */
const SEARCH_DELAY_MS = 300;

interface IChip {
  readonly key: string;
  readonly label: string;
  readonly onRemove: () => void;
}

function SearchField({
  value,
  onSearch,
}: {
  readonly value: string;
  readonly onSearch: (text: string) => void;
}) {
  const [text, setText] = useState(value);
  // A URL mudou por fora ("limpar", voltar no navegador): o campo acompanha.
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setText(value);
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (next: string): void => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(next.trim()), SEARCH_DELAY_MS);
  };

  return (
    <label className="relative flex min-w-0 flex-1 basis-56 items-center">
      <span className="sr-only">Buscar</span>
      <SearchIcon className="pointer-events-none absolute left-4 size-4 text-ink-muted" />
      <input
        type="search"
        value={text}
        onChange={(event) => change(event.target.value)}
        placeholder="buscar na descrição ou em quem"
        className="h-11 w-full rounded-full border border-line bg-surface pr-4 pl-10 text-sm outline-none placeholder:text-ink-muted focus-visible:border-ink"
      />
    </label>
  );
}

/**
 * Busca, "filtros" e as etiquetas dos filtros ligados. O painel de filtros
 * abre sobre a lista e fecha no Esc ou no clique fora; cada etiqueta desliga
 * o seu filtro, e com duas ou mais aparece "limpar tudo".
 */
export function MovementsToolbar({
  filters,
  setFilter,
  controls,
  accounts,
  categories,
  viewToggle,
}: {
  readonly filters: IMovementFilters;
  readonly setFilter: ISetFilter;
  readonly controls: IPeriodControls;
  readonly accounts: readonly IAccountListItem[];
  readonly categories: readonly ICategory[];
  readonly viewToggle: ReactNode;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { period } = controls;
  const range = period.kind === 'range' ? period : null;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointer = (event: PointerEvent): void => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const account = accounts.find((item) => item.id === filters.accountId);
  const category =
    filters.categoryId === 'none'
      ? 'sem categoria'
      : categories.find((item) => item.id === filters.categoryId)?.name;
  const chips: IChip[] = [
    ...(filters.accountId
      ? [
          {
            key: 'account',
            label: account ? accountLabel(account) : 'outra conta',
            onRemove: () => setFilter('accountId', ''),
          },
        ]
      : []),
    ...(filters.status
      ? [
          {
            key: 'status',
            label: filters.status === 'PENDING' ? 'pendentes' : 'efetivados',
            onRemove: () => setFilter('status', ''),
          },
        ]
      : []),
    ...(filters.classification
      ? [
          {
            key: 'classification',
            label: CLASSIFICATION_LABEL[filters.classification],
            onRemove: () => setFilter('classification', ''),
          },
        ]
      : []),
    ...(filters.categoryId
      ? [
          {
            key: 'category',
            label: category ?? 'outra categoria',
            onRemove: () => setFilter('categoryId', ''),
          },
        ]
      : []),
    ...(range
      ? [
          {
            key: 'range',
            label:
              range.from && range.to
                ? `de ${formatShortDate(range.from)} a ${formatShortDate(range.to)}`
                : range.from
                  ? `desde ${formatShortDate(range.from)}`
                  : `até ${formatShortDate(range.to ?? '')}`,
            onRemove: () => controls.setMonth(toCivilDate().slice(0, 7)),
          },
        ]
      : []),
  ];
  const panelCount = chips.length;
  const allChips: IChip[] = [
    ...chips,
    ...(period.kind === 'month' && period.day
      ? [
          {
            key: 'day',
            label: `dia ${formatShortDate(period.day)}`,
            onRemove: () => controls.setDay(null),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-3">
      <div ref={box} className="relative flex flex-wrap items-center gap-3">
        {viewToggle}
        <SearchField value={filters.q ?? ''} onSearch={(text) => setFilter('q', text)} />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="filtros-do-extrato"
          onClick={() => setOpen(!open)}
          className={clsx(
            'flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
            open || panelCount > 0
              ? 'border-ink bg-ink text-canvas'
              : 'border-line bg-surface hover:bg-raised',
          )}
        >
          <FilterIcon className="size-4" strokeWidth={2.2} />
          {panelCount > 0 ? `filtros · ${panelCount}` : 'filtros'}
        </button>
        <AnimatePresence>
          {open && (
            <motion.form
              id="filtros-do-extrato"
              aria-label="Filtros do extrato"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              onSubmit={(event) => event.preventDefault()}
              className="absolute top-full right-0 left-0 z-20 mt-2 grid grid-cols-1 gap-4 rounded-card border border-line bg-surface p-5 shadow-xl sm:grid-cols-3"
            >
              <SelectField
                label="Conta"
                value={filters.accountId ?? ''}
                onChange={(event) => setFilter('accountId', event.target.value)}
                options={[
                  { value: '', label: 'todas' },
                  ...accounts.map((item) => ({ value: item.id, label: accountLabel(item) })),
                ]}
              />
              <TextField
                label="De"
                type="date"
                value={range?.from ?? ''}
                max={range?.to ?? undefined}
                onChange={(event) => setFilter('from', event.target.value)}
              />
              <TextField
                label="Até"
                type="date"
                value={range?.to ?? ''}
                min={range?.from ?? undefined}
                onChange={(event) => setFilter('to', event.target.value)}
              />
              <SelectField
                label="Situação"
                value={filters.status ?? ''}
                onChange={(event) => setFilter('status', event.target.value)}
                options={STATUS_OPTIONS}
              />
              <SelectField
                label="Classificação"
                value={filters.classification ?? ''}
                onChange={(event) => setFilter('classification', event.target.value)}
                options={[
                  { value: '', label: 'todas' },
                  ...[...CHOOSABLE_CLASSIFICATIONS, 'UNCLASSIFIED' as const].map((value) => ({
                    value,
                    label: CLASSIFICATION_LABEL[value],
                  })),
                ]}
              />
              <SelectField
                label="Categoria"
                value={filters.categoryId ?? ''}
                onChange={(event) => setFilter('categoryId', event.target.value)}
                options={[
                  { value: '', label: 'todas' },
                  { value: 'none', label: 'sem categoria' },
                  ...categories.map((item) => ({ value: item.id, label: item.name })),
                ]}
              />
            </motion.form>
          )}
        </AnimatePresence>
      </div>
      {allChips.length > 0 && (
        <ul aria-label="filtros ligados" className="flex flex-wrap items-center gap-2">
          <AnimatePresence initial={false}>
            {allChips.map((chip) => (
              <motion.li
                key={chip.key}
                initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.15, ease: EASE_OUT }}
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-raised py-1 pr-1 pl-3 text-sm font-semibold">
                  {chip.label}
                  <button
                    type="button"
                    aria-label={`tirar o filtro ${chip.label}`}
                    onClick={chip.onRemove}
                    className="grid size-6 place-items-center rounded-full text-ink-muted transition-colors hover:bg-line hover:text-ink"
                  >
                    <CloseIcon className="size-3.5" strokeWidth={2.4} />
                  </button>
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
          {allChips.length >= 2 && (
            <li>
              <button
                type="button"
                onClick={controls.clearFilters}
                className="px-2 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
              >
                limpar tudo
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
