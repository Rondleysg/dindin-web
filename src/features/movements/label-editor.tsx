import { useState, type FormEvent } from 'react';
import { describeApiError } from '@shared/lib/describe-api-error';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { useSetLabel } from './use-label';

const MAX_LENGTH = 60;

/**
 * O apelido de um lançamento: um nome que eu (e quem recebe a cobrança)
 * entende no lugar do que o banco escreve. Numa parcela, vale para a compra
 * inteira.
 */
export function LabelEditor({
  movementId,
  bankName,
  current,
  installments,
  onClose,
}: {
  readonly movementId: string;
  readonly bankName: string;
  readonly current: string | null;
  /** Numa parcela, quantas parcelas tem a compra. */
  readonly installments: number | null;
  readonly onClose: () => void;
}) {
  const [text, setText] = useState(current ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSetLabel();

  const submit = async (label: string | null): Promise<void> => {
    setError(null);
    try {
      await save.mutateAsync({ movementId, label });
      onClose();
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível salvar o apelido. Tente de novo.'));
    }
  };
  const onSubmit = (event: FormEvent): void => {
    event.preventDefault();
    const label = text.trim();
    void submit(label === '' ? null : label);
  };

  return (
    <form
      aria-label="Apelido"
      onSubmit={onSubmit}
      className="mx-5 mb-4 space-y-3 rounded-card border border-line bg-raised/40 p-4"
    >
      <TextField
        label="Apelido"
        value={text}
        maxLength={MAX_LENGTH}
        placeholder="ex.: caixa de som"
        autoFocus
        onChange={(event) => setText(event.target.value)}
      />
      <p className="text-sm text-ink-muted">
        no banco: {bankName}.{' '}
        {installments
          ? `vale para as ${installments} parcelas e aparece na cobrança das pessoas.`
          : 'aparece no extrato e na cobrança das pessoas.'}
      </p>
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="dark" className="h-10" loading={save.isPending}>
          salvar
        </Button>
        {current && (
          <Button
            type="button"
            variant="ghost"
            className="h-10"
            disabled={save.isPending}
            onClick={() => void submit(null)}
          >
            voltar ao nome do banco
          </Button>
        )}
        <Button type="button" variant="ghost" className="h-10" onClick={onClose}>
          cancelar
        </Button>
      </div>
    </form>
  );
}
