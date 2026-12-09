import { useState, type FormEvent } from 'react';
import { clsx } from 'clsx';
import { ApiError } from '@shared/lib/api-client';
import { describeApiError } from '@shared/lib/describe-api-error';
import { formatDateTime } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { AssistantsSection } from './assistants-section';
import { AUDIT_LABEL, describeIp, describeUserAgent, SUSPICIOUS } from './audit-labels';
import { DELETE_CONFIRMATION } from './settings-api';
import { useAuditEvents, useDeleteAccount, useExportData } from './use-settings';

function ExportSection() {
  const exportData = useExportData();
  const [done, setDone] = useState(false);

  const run = (): void => {
    setDone(false);
    exportData.mutate(undefined, { onSuccess: () => setDone(true) });
  };

  return (
    <section
      aria-labelledby="exportar"
      className="space-y-3 rounded-card border border-line bg-surface p-6"
    >
      <h2 id="exportar" className="text-xl font-extrabold tracking-tight">
        exportar os dados
      </h2>
      <p className="text-sm text-ink-muted">
        um arquivo com tudo o que o dindin guarda: conexões, contas, lançamentos, anotações,
        pessoas, regras, recorrências e os acessos. a sua senha não vai junto.
      </p>
      <Button variant="dark" loading={exportData.isPending} onClick={run}>
        baixar meus dados
      </Button>
      {done && (
        <p role="status" className="text-sm font-medium text-positive">
          Arquivo baixado.
        </p>
      )}
      {exportData.error && (
        <Alert>
          {describeApiError(exportData.error, 'Não foi possível exportar. Tente de novo.')}
        </Alert>
      )}
    </section>
  );
}

function AuditSection() {
  const audit = useAuditEvents();

  return (
    <section
      aria-labelledby="acessos"
      className="space-y-3 rounded-card border border-line bg-surface p-6"
    >
      <h2 id="acessos" className="text-xl font-extrabold tracking-tight">
        acessos recentes
      </h2>
      <p className="text-sm text-ink-muted">
        cada entrada, senha errada, exportação e tentativa de exclusão. some depois de 180 dias.
      </p>
      {audit.isPending && <p className="text-sm text-ink-muted">carregando…</p>}
      {audit.error && (
        <Alert>{describeApiError(audit.error, 'Não foi possível ler os acessos.')}</Alert>
      )}
      {audit.data?.length === 0 && <p className="text-sm text-ink-muted">nenhum registro ainda.</p>}
      {audit.data && audit.data.length > 0 && (
        <ul aria-label="Acessos" className="divide-y divide-line border-t border-line">
          {audit.data.map((event) => (
            <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
              <span
                className={clsx(
                  'font-semibold',
                  SUSPICIOUS.has(event.type) ? 'text-negative' : 'text-ink',
                )}
              >
                {AUDIT_LABEL[event.type]}
                {event.detail && (
                  <span className="font-normal text-ink-muted"> · {event.detail}</span>
                )}
              </span>
              <span className="text-sm text-ink-muted">
                {formatDateTime(event.at)} · {describeUserAgent(event.userAgent)}
                {describeIp(event.ip) && ` · ${describeIp(event.ip)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function describeDeleteError(error: unknown): string {
  // A Pluggy fora é 502, e a mensagem da API diz que nada foi apagado.
  if (error instanceof ApiError && error.code === 'PROVIDER_UNAVAILABLE') return error.message;
  return describeApiError(error, 'Não foi possível excluir. Tente de novo.');
}

function DeleteSection() {
  const remove = useDeleteAccount();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const confirmed = confirmation.trim() === DELETE_CONFIRMATION;

  const onSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!confirmed || !password) return;
    setError(null);
    try {
      // Sem sessão depois disto, a rota protegida leva à tela de entrar.
      await remove.mutateAsync(password);
    } catch (caught) {
      setError(describeDeleteError(caught));
    }
  };

  return (
    <section
      aria-labelledby="excluir"
      className="space-y-4 rounded-card border border-negative/40 bg-surface p-6"
    >
      <h2 id="excluir" className="text-xl font-extrabold tracking-tight text-negative">
        excluir tudo
      </h2>
      <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
        <li>
          apaga as conexões na Pluggy e tudo aqui: lançamentos, anotações, pessoas, regras,
          recorrências e a sua conta.
        </li>
        <li>não dá para desfazer. se quiser uma cópia, baixe os seus dados antes.</li>
        <li>
          depois, revogue o compartilhamento no app de cada banco e no Meu Pluggy, para ter certeza
          de que nada mais é lido.
        </li>
      </ul>
      <form aria-label="Excluir tudo" className="space-y-4" onSubmit={(e) => void onSubmit(e)}>
        <TextField
          label="Sua senha"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          label={`Digite ${DELETE_CONFIRMATION} para confirmar`}
          autoComplete="off"
          spellCheck={false}
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />
        {error && <Alert>{error}</Alert>}
        <Button
          type="submit"
          variant="dark"
          className="bg-negative text-white"
          disabled={!confirmed || !password || remove.isPending}
          loading={remove.isPending}
        >
          excluir tudo para sempre
        </Button>
      </form>
    </section>
  );
}

export function SettingsPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">configurações</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          seus dados: levar, conferir quem entrou e apagar.
        </p>
      </div>
      <AssistantsSection />
      <ExportSection />
      <AuditSection />
      <DeleteSection />
    </section>
  );
}
