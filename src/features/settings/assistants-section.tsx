import { useState, type FormEvent } from 'react';
import { env } from '@shared/config/env';
import { describeApiError } from '@shared/lib/describe-api-error';
import { formatDateTime } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Panel } from '@shared/ui/panel';
import { StatusBadge } from '@shared/ui/status-badge';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { type ApiTokenScope, type IApiToken } from './settings-api';
import { useApiTokens, useCreateApiToken, useRevokeApiToken } from './use-settings';

/** O endereço do MCP: a mesma origem da API, em `/mcp`. */
const MCP_URL = new URL('/mcp', env.VITE_API_URL).href;

const ACCESS: Record<'read' | 'annotate', { label: string; hint: string }> = {
  read: { label: 'só ler', hint: 'vê o extrato, o resumo, cartões, pessoas e empréstimos' },
  annotate: {
    label: 'ler e anotar',
    hint: 'também classifica, põe categoria, divide, cria regras e escreve avisos no início. nunca apaga nada do extrato',
  },
};

function accessOf(token: IApiToken): 'read' | 'annotate' {
  return token.scopes.includes('annotate') ? 'annotate' : 'read';
}

function claudeCommand(token: string): string {
  return `claude mcp add --transport http dindin ${MCP_URL} --header "Authorization: Bearer ${token}"`;
}

/** A chave recém-criada: aparece uma vez, com o comando pronto para colar. */
function NewToken({ token, onDone }: { readonly token: string; readonly onDone: () => void }) {
  const [copied, setCopied] = useState<'token' | 'command' | null>(null);
  const copy = async (what: 'token' | 'command'): Promise<void> => {
    await navigator.clipboard.writeText(what === 'token' ? token : claudeCommand(token));
    setCopied(what);
  };
  return (
    <div role="status" className="space-y-3 rounded-field border border-line bg-raised p-4">
      <p className="text-sm font-semibold">
        copie agora: a chave não aparece de novo. se perder, revogue e crie outra.
      </p>
      <code className="block overflow-x-auto rounded-field bg-surface px-3 py-2 text-sm break-all">
        {token}
      </code>
      <p className="text-sm text-ink-muted">no Claude Code, rode:</p>
      <code className="block overflow-x-auto rounded-field bg-surface px-3 py-2 text-xs break-all">
        {claudeCommand(token)}
      </code>
      <div className="flex flex-wrap gap-2">
        <Button variant="dark" onClick={() => void copy('token')}>
          {copied === 'token' ? 'chave copiada' : 'copiar a chave'}
        </Button>
        <Button variant="ghost" onClick={() => void copy('command')}>
          {copied === 'command' ? 'comando copiado' : 'copiar o comando'}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          pronto
        </Button>
      </div>
    </div>
  );
}

function TokenRow({ token }: { readonly token: IApiToken }) {
  const revoke = useRevokeApiToken();
  const [confirming, setConfirming] = useState(false);
  const revoked = token.revokedAt !== null;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0 space-y-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{token.name}</span>
          <code className="text-xs text-ink-muted">{token.prefix}…</code>
          <StatusBadge status={revoked ? 'neutral' : 'good'}>
            {revoked ? 'revogada' : ACCESS[accessOf(token)].label}
          </StatusBadge>
        </p>
        <p className="text-sm text-ink-muted">
          criada em {formatDateTime(token.createdAt)} ·{' '}
          {token.lastUsedAt ? `último uso em ${formatDateTime(token.lastUsedAt)}` : 'nunca usada'}
        </p>
        {revoke.error && (
          <Alert>{describeApiError(revoke.error, 'Não foi possível revogar a chave.')}</Alert>
        )}
      </div>
      {!revoked &&
        (confirming ? (
          <div className="flex gap-2">
            <Button
              variant="dark"
              loading={revoke.isPending}
              onClick={() => revoke.mutate(token.id)}
              aria-label={`confirmar: revogar ${token.name}`}
            >
              revogar agora
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              cancelar
            </Button>
          </div>
        ) : (
          <Button
            variant="ghost"
            onClick={() => setConfirming(true)}
            aria-label={`revogar ${token.name}`}
          >
            revogar
          </Button>
        ))}
    </li>
  );
}

/** "1 chave ativa", "nenhuma chave ativa". */
function keysConclusion(tokens: readonly IApiToken[] | undefined): string | undefined {
  if (!tokens) return undefined;
  const active = tokens.filter((token) => token.revokedAt === null).length;
  if (active === 0) return 'nenhuma chave ativa';
  return active === 1 ? '1 chave ativa' : `${active} chaves ativas`;
}

/** Chaves para um assistente (MCP) ler e, se permitido, anotar os dados. */
export function AssistantsSection() {
  const tokens = useApiTokens();
  const create = useCreateApiToken();
  const [name, setName] = useState('');
  const [access, setAccess] = useState<'read' | 'annotate'>('read');
  const [created, setCreated] = useState<string | null>(null);

  const onSubmit = (event: FormEvent): void => {
    event.preventDefault();
    const scopes: ApiTokenScope[] = access === 'annotate' ? ['read', 'annotate'] : ['read'];
    create.mutate(
      { name: name.trim(), scopes },
      {
        onSuccess: (result) => {
          setCreated(result.token);
          setName('');
        },
      },
    );
  };

  return (
    <Panel title="assistentes (MCP)" conclusion={keysConclusion(tokens.data)}>
      <div className="-mt-2 space-y-2">
        <p className="text-sm text-ink-muted">
          uma chave deixa um assistente, como o Claude, consultar os seus dados pelo endereço{' '}
          <code className="text-ink">{MCP_URL}</code>.
        </p>
        <p className="text-sm text-ink-muted">
          no claude na web, no celular ou no claude duet, adicione um conector personalizado com
          esse endereço: o claude abre o dindin para você autorizar, sem chave.
        </p>
        <p className="text-sm text-ink-muted">
          o que o assistente lê vai para a empresa que o oferece. crie uma chave por assistente e
          revogue a que não usar mais.
        </p>
      </div>

      {created ? (
        <NewToken token={created} onDone={() => setCreated(null)} />
      ) : (
        <form aria-label="Nova chave" className="space-y-4" onSubmit={onSubmit}>
          <TextField
            label="Nome da chave"
            placeholder="ex.: Claude no notebook"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">o que a chave pode fazer</legend>
            {(['read', 'annotate'] as const).map((option) => (
              <label key={option} className="flex items-start gap-3 text-sm">
                <input
                  type="radio"
                  name="access"
                  value={option}
                  checked={access === option}
                  onChange={() => setAccess(option)}
                  className="mt-1 accent-ink"
                />
                <span>
                  <span className="font-semibold">{ACCESS[option].label}</span>
                  <span className="block text-ink-muted">{ACCESS[option].hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <Button
            type="submit"
            variant="dark"
            loading={create.isPending}
            disabled={name.trim().length === 0}
          >
            criar chave
          </Button>
          {create.error && (
            <Alert>{describeApiError(create.error, 'Não foi possível criar a chave.')}</Alert>
          )}
        </form>
      )}

      {tokens.error && (
        <Alert>{describeApiError(tokens.error, 'Não foi possível ler as chaves.')}</Alert>
      )}
      {tokens.data && tokens.data.length > 0 && (
        <ul aria-label="Chaves" className="divide-y divide-line border-t border-line">
          {tokens.data.map((token) => (
            <TokenRow key={token.id} token={token} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
