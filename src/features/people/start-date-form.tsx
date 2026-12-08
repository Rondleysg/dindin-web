import { useState, type FormEvent } from 'react';
import { describeApiError } from '@shared/lib/describe-api-error';
import { formatFullDate } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { useSettings, useUpdateSettings } from './use-people';

/** A data a partir da qual o saldo das pessoas conta. Antes dela, vale o saldo inicial. */
export function StartDateForm() {
  const settings = useSettings();
  const update = useUpdateSettings();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = settings.data?.startDate ?? null;
  const value = draft ?? current ?? '';

  const save = async (startDate: string | null): Promise<void> => {
    setError(null);
    try {
      await update.mutateAsync({ startDate });
      setDraft(null);
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível salvar. Tente de novo.'));
    }
  };

  const onSubmit = (event: FormEvent): void => {
    event.preventDefault();
    void save(value || null);
  };

  return (
    <form
      aria-label="Data de início"
      onSubmit={onSubmit}
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="font-bold">data de início</h2>
      <p className="text-sm text-ink-muted">
        {current
          ? `o saldo conta o que vence a partir de ${formatFullDate(`${current}T15:00:00Z`)}. o que veio antes está no saldo inicial de cada pessoa.`
          : 'sem data de início: o saldo conta tudo o que foi rateado.'}
      </p>
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-48">
          <TextField
            label="A partir de"
            type="date"
            value={value}
            onChange={(event) => setDraft(event.target.value)}
          />
        </div>
        <Button type="submit" variant="dark" className="h-12" loading={update.isPending}>
          salvar
        </Button>
        {current && (
          <Button variant="ghost" className="h-12" onClick={() => void save(null)}>
            contar tudo
          </Button>
        )}
      </div>
    </form>
  );
}
