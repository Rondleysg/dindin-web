import { useState, type FormEvent } from 'react';
import { clsx } from 'clsx';
import { ApiError } from '@shared/lib/api-client';
import { describeApiError } from '@shared/lib/describe-api-error';
import { formatDateTime, formatSince } from '@shared/lib/format';
import { motion, useReducedMotion } from 'motion/react';
import { WarningIcon } from '@shared/ui/icons';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { Panel } from '@shared/ui/panel';
import { EmptyState, Loading, SkeletonList } from '@shared/ui/states';
import { StatusBadge } from '@shared/ui/status-badge';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { AssistantsSection } from './assistants-section';
import { AUDIT_LABEL, describeIp, describeUserAgent, SUSPICIOUS } from './audit-labels';
import { DELETE_CONFIRMATION, type IAuditEvent } from './settings-api';
import { useAuditEvents, useDeleteAccount, useExportData } from './use-settings';

function ExportSection() {
  const exportData = useExportData();
  const [done, setDone] = useState(false);

  const run = (): void => {
    setDone(false);
    exportData.mutate(undefined, { onSuccess: () => setDone(true) });
  };

  return (
    <Panel title="exportar os dados">
      <p className="-mt-2 text-sm text-ink-muted">
        um arquivo com tudo o que o dindin guarda: conexões, contas, lançamentos, anotações,
        pessoas, regras, recorrências e os acessos. a sua senha não vai junto.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="dark" loading={exportData.isPending} onClick={run}>
          baixar meus dados
        </Button>
        {done && (
          <p role="status">
            <StatusBadge status="good">Arquivo baixado.</StatusBadge>
          </p>
        )}
      </div>
      {exportData.error && (
        <Alert>
          {describeApiError(exportData.error, 'Não foi possível exportar. Tente de novo.')}
        </Alert>
      )}
    </Panel>
  );
}

/** "nada estranho" ou "2 tentativas suspeitas", pelos registros que a tela lista. */
function auditConclusion(events: readonly IAuditEvent[] | undefined): string | undefined {
  if (!events) return undefined;
  if (events.length === 0) return 'nenhum registro ainda';
  const suspicious = events.filter((event) => SUSPICIOUS.has(event.type)).length;
  if (suspicious === 0) return 'nada estranho nos acessos';
  return suspicious === 1 ? '1 tentativa estranha' : `${suspicious} tentativas estranhas`;
}

function AuditSection() {
  const audit = useAuditEvents();

  return (
    <Panel
      title="acessos recentes"
      conclusion={auditConclusion(audit.data)}
      axis="cada entrada, senha errada, exportação e tentativa de exclusão. some depois de 180 dias."
    >
      {audit.isPending && (
        <Loading label="carregando os acessos">
          <SkeletonList rows={3} />
        </Loading>
      )}
      {audit.error && (
        <Alert>{describeApiError(audit.error, 'Não foi possível ler os acessos.')}</Alert>
      )}
      {audit.data?.length === 0 && <EmptyState title={<>nenhum registro ainda.</>} />}
      {audit.data && audit.data.length > 0 && (
        <ul aria-label="Acessos" className="divide-y divide-line border-t border-line">
          {audit.data.map((event) => (
            <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
              <span
                className={clsx(
                  'font-semibold',
                  'flex items-center gap-1.5',
                  SUSPICIOUS.has(event.type) ? 'text-bad' : 'text-ink',
                )}
              >
                {SUSPICIOUS.has(event.type) && (
                  <WarningIcon aria-hidden className="size-4 shrink-0" strokeWidth={2.4} />
                )}
                {AUDIT_LABEL[event.type]}
                {event.detail && (
                  <span className="font-normal text-ink-muted"> · {event.detail}</span>
                )}
              </span>
              <span className="text-sm text-ink-muted">
                <span title={formatDateTime(event.at)}>{formatSince(event.at)}</span> ·{' '}
                {describeUserAgent(event.userAgent)}
                {describeIp(event.ip) && ` · ${describeIp(event.ip)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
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
    <Panel
      title="excluir tudo"
      conclusion="não dá para desfazer"
      action={<WarningIcon aria-hidden className="size-6 shrink-0 text-bad" strokeWidth={2.2} />}
      className="border-bad/40"
    >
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
          className="bg-bad text-white"
          disabled={!confirmed || !password || remove.isPending}
          loading={remove.isPending}
        >
          excluir tudo para sempre
        </Button>
      </form>
    </Panel>
  );
}

export function SettingsPage() {
  const reduce = useReducedMotion();
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">configurações</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          seus dados: levar, conferir quem entrou e apagar.
        </p>
      </div>
      <motion.div
        variants={FIRST_LOAD}
        initial={reduce ? false : 'hidden'}
        animate="shown"
        className="space-y-4"
      >
        <AssistantsSection />
        <ExportSection />
        <AuditSection />
        <DeleteSection />
      </motion.div>
    </section>
  );
}
