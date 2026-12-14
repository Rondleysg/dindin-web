import { useState } from 'react';
import { Link } from 'react-router';
import { allocateByLargestRemainder } from '@shared/lib/allocate';
import { describeApiError } from '@shared/lib/describe-api-error';
import { centsToInput, parseCents } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { type IShare, type ISplit } from './people-api';
import { usePeople, useSplit } from './use-people';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';

export interface ISplitTarget {
  /** O movimento que se rateia; numa parcela, o rateio vai para a compra. */
  readonly movementId: string;
  readonly description: string;
  /** Valor absoluto do movimento, ou o total estimado da compra. */
  readonly totalCents: number;
  /** Numa parcela, quantas parcelas tem a compra. */
  readonly installments: number | null;
  readonly current: ISplit | null;
}

/** Um campo vazio vale zero; o que não é valor vale `null`. */
function centsOf(text: string): number | null {
  return text.trim() === '' ? 0 : parseCents(text);
}

/**
 * O rateio de um gasto: quanto é de cada pessoa. A minha parte é o que sobra.
 * "dividir igual" reparte o total entre quem está marcado (e eu, se entro).
 */
export function SplitEditor({
  target,
  onClose,
}: {
  readonly target: ISplitTarget;
  readonly onClose: () => void;
}) {
  const { formatCents } = useMoneyFormat();
  const people = usePeople();
  const split = useSplit();
  const currentShares = target.current?.shares ?? [];
  const fromRecurrence = target.current?.scope === 'RECURRENCE';
  const initialAmounts = new Map(
    currentShares
      .filter((share) => share.personId !== null)
      .map((share) => [share.personId!, centsToInput(share.amountCents)]),
  );
  const [amounts, setAmounts] = useState<Map<string, string>>(initialAmounts);
  const [includeMe, setIncludeMe] = useState(
    target.current === null || currentShares.some((s) => s.personId === null && s.amountCents > 0),
  );
  const [error, setError] = useState<string | null>(null);

  const choosable = (people.data ?? []).filter(
    (person) => !person.archived || amounts.has(person.id),
  );
  const parsed = [...amounts].map(([personId, text]) => ({ personId, cents: centsOf(text) }));
  const peopleCents = parsed.reduce((sum, share) => sum + (share.cents ?? 0), 0);
  const myCents = target.totalCents - peopleCents;

  const toggle = (personId: string): void => {
    const next = new Map(amounts);
    if (next.has(personId)) next.delete(personId);
    else next.set(personId, '');
    setAmounts(next);
  };

  const splitEvenly = (): void => {
    const ids = [...amounts.keys()];
    const parts = allocateByLargestRemainder(
      target.totalCents,
      [...ids, ...(includeMe ? [null] : [])].map(() => 1),
    );
    setAmounts(new Map(ids.map((id, index) => [id, centsToInput(parts[index]!)])));
  };

  const save = async (): Promise<void> => {
    setError(null);
    if (parsed.some((share) => share.cents === null)) {
      setError('Use valores como 12,50.');
      return;
    }
    if (!parsed.some((share) => (share.cents ?? 0) > 0)) {
      setError('Escolha quem divide e quanto é de cada um.');
      return;
    }
    if (myCents < 0) {
      setError(`As partes passam do total em ${formatCents(-myCents)}.`);
      return;
    }
    const shares: IShare[] = [
      ...parsed.map((share) => ({ personId: share.personId, amountCents: share.cents ?? 0 })),
      ...(myCents > 0 ? [{ personId: null, amountCents: myCents }] : []),
    ];
    try {
      await split.mutateAsync({ movementId: target.movementId, shares });
      onClose();
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível salvar o rateio. Tente de novo.'));
    }
  };

  const remove = async (): Promise<void> => {
    setError(null);
    try {
      await split.mutateAsync({ movementId: target.movementId, shares: null });
      onClose();
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível tirar o rateio. Tente de novo.'));
    }
  };

  return (
    <section
      aria-label={`Ratear ${target.description}`}
      className="space-y-4 border-t border-line bg-raised/60 px-5 py-4"
    >
      <p className="text-sm text-ink-muted">
        {target.installments
          ? `rateio da compra inteira: ${target.installments} parcelas, total estimado ${formatCents(target.totalCents)}. vale para todas as parcelas, inclusive as que ainda vão cair.`
          : `rateio de ${formatCents(target.totalCents)}.`}
        {fromRecurrence &&
          ' este é o rateio padrão da assinatura. salvar aqui muda só este lançamento; para todos, edite a assinatura.'}
      </p>
      {error && <Alert>{error}</Alert>}
      {people.isSuccess && choosable.length === 0 && (
        <p className="text-sm">
          ninguém para dividir ainda.{' '}
          <Link to="/pessoas" className="font-semibold underline underline-offset-4">
            cadastre alguém em pessoas
          </Link>
          .
        </p>
      )}
      {choosable.length > 0 && (
        <>
          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-medium">quem divide</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {choosable.map((person) => (
                <label key={person.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-ink"
                    checked={amounts.has(person.id)}
                    onChange={() => toggle(person.id)}
                  />
                  {person.name}
                </label>
              ))}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-ink"
                  checked={includeMe}
                  onChange={(event) => setIncludeMe(event.target.checked)}
                />
                eu também
              </label>
            </div>
          </fieldset>
          {amounts.size > 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {choosable
                .filter((person) => amounts.has(person.id))
                .map((person) => (
                  <TextField
                    key={person.id}
                    label={`Parte de ${person.name}`}
                    inputMode="decimal"
                    placeholder="0,00"
                    value={amounts.get(person.id)}
                    onChange={(event) =>
                      setAmounts(new Map(amounts).set(person.id, event.target.value))
                    }
                  />
                ))}
            </div>
          )}
          <p className="text-sm" aria-live="polite">
            minha parte:{' '}
            <span className={myCents < 0 ? 'font-semibold text-negative' : 'font-semibold'}>
              <Money cents={myCents} />
            </span>
          </p>
        </>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {choosable.length > 0 && (
          <>
            <Button
              variant="dark"
              className="h-10"
              loading={split.isPending}
              onClick={() => void save()}
            >
              salvar rateio
            </Button>
            <Button
              variant="ghost"
              className="h-10"
              disabled={amounts.size === 0}
              onClick={splitEvenly}
            >
              dividir igual
            </Button>
          </>
        )}
        <Button variant="ghost" className="h-10" onClick={onClose}>
          cancelar
        </Button>
        {target.current && !fromRecurrence && (
          <Button
            variant="ghost"
            className="ml-auto h-10 text-negative"
            loading={split.isPending}
            onClick={() => void remove()}
          >
            tirar rateio
          </Button>
        )}
      </div>
    </section>
  );
}
