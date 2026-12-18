import { useState } from 'react';
import { useLocation } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { describeApiError } from '@shared/lib/describe-api-error';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { Wordmark } from '@shared/ui/wordmark';
import { type ApiTokenScope } from '@features/settings/settings-api';
import {
  authorizationRequestOf,
  decideAuthorization,
  describeAuthorization,
  leaveTo,
} from './oauth-api';

const ACCESS: Record<'read' | 'annotate', { label: string; hint: string }> = {
  read: { label: 'só ler', hint: 'vê o extrato, o resumo, cartões, pessoas e empréstimos' },
  annotate: {
    label: 'ler e anotar',
    hint: 'também classifica, põe categoria, divide, cria regras e escreve avisos no início. nunca apaga nada do extrato',
  },
};

/**
 * `/autorizar`: um app (o conector do Claude) pede para usar o MCP. O dono vê
 * quem pede e para onde o acesso vai, escolhe o que o app pode fazer e
 * autoriza ou nega. Autorizar cria uma chave, que aparece em configurações.
 */
export function AuthorizePage() {
  const { search } = useLocation();
  const request = authorizationRequestOf(new URLSearchParams(search));
  const info = useQuery({
    queryKey: ['oauth-authorization', search],
    queryFn: () => describeAuthorization(request),
    retry: false,
  });
  const [chosen, setChosen] = useState<'read' | 'annotate' | null>(null);
  const access = chosen ?? (info.data?.scopes.includes('annotate') ? 'annotate' : 'read');
  const decide = useMutation({
    mutationFn: (approved: boolean) => {
      const scopes: ApiTokenScope[] = access === 'annotate' ? ['read', 'annotate'] : ['read'];
      return decideAuthorization(request, { approved, scopes });
    },
    onSuccess: ({ redirectTo }) => leaveTo.go(redirectTo),
  });

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas p-6">
      <div className="w-full max-w-md space-y-6 rounded-[2rem] border border-line bg-surface p-8">
        <Wordmark className="text-2xl" />
        {info.isPending && <p className="text-ink-muted">lendo o pedido…</p>}
        {info.error && (
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight">pedido de acesso inválido</h1>
            <Alert>{describeApiError(info.error, 'Não foi possível ler o pedido.')}</Alert>
            <p className="text-sm text-ink-muted">volte ao app e tente conectar de novo.</p>
          </div>
        )}
        {info.data && (
          <form
            aria-labelledby="titulo-autorizar"
            className="space-y-6"
            onSubmit={(event) => {
              event.preventDefault();
              decide.mutate(true);
            }}
          >
            <div className="space-y-2">
              <h1 id="titulo-autorizar" className="text-2xl font-extrabold tracking-tight">
                conectar {info.data.clientName} ao dindin?
              </h1>
              <p className="text-sm text-ink-muted">
                o acesso volta para{' '}
                <span className="font-semibold text-ink">{info.data.redirectHost}</span>. o que o
                app ler vai para a empresa que o oferece.
              </p>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">o que o app pode fazer</legend>
              {(['read', 'annotate'] as const).map((option) => (
                <label key={option} className="flex items-start gap-3 text-sm">
                  <input
                    type="radio"
                    name="access"
                    value={option}
                    checked={access === option}
                    onChange={() => setChosen(option)}
                    className="mt-1 accent-ink"
                  />
                  <span>
                    <span className="font-semibold">{ACCESS[option].label}</span>
                    <span className="block text-ink-muted">{ACCESS[option].hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <p className="text-sm text-ink-muted">
              o acesso aparece em configurações, em assistentes, e você pode revogar quando quiser.
            </p>
            {decide.error && (
              <Alert>{describeApiError(decide.error, 'Não foi possível responder ao app.')}</Alert>
            )}
            <div className="flex flex-wrap gap-3">
              <Button type="submit" variant="dark" loading={decide.isPending && decide.variables}>
                autorizar
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={decide.isPending}
                onClick={() => decide.mutate(false)}
              >
                negar
              </Button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
