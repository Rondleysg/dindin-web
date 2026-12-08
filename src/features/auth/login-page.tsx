import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router';
import { ApiError, NETWORK_ERROR_CODE } from '@shared/lib/api-client';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { Wordmark } from '@shared/ui/wordmark';
import { loginFormSchema, type ILoginForm } from './login-schema';
import { type ILoginRedirectState } from './route-guards';
import { signIn } from './session';
import { useSession } from './session-store';

function describeLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === NETWORK_ERROR_CODE)
      return 'Não foi possível falar com a API. Tente de novo.';
    // 401 e 429 trazem do servidor a mensagem certa para a tela.
    if (error.status === 401 || error.status === 429) return error.message;
  }
  return 'Algo deu errado ao entrar. Tente de novo.';
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useSession();
  const accountDeleted = session.status === 'anonymous' && session.reason === 'account-deleted';
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ILoginForm>({ resolver: zodResolver(loginFormSchema) });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setSubmitError(null);
    try {
      await signIn(email, password);
      const from = (location.state as ILoginRedirectState | null)?.from;
      await navigate(from ?? '/', { replace: true });
    } catch (error) {
      setSubmitError(describeLoginError(error));
    }
  });

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col justify-between overflow-hidden bg-brand p-8 text-on-brand lg:p-14">
        <Wordmark className="text-3xl" />
        <div className="relative z-10 max-w-md py-12 lg:py-0">
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight lg:text-6xl">
            seu dinheiro, todo num lugar só.
          </h1>
          <p className="mt-5 text-lg font-medium opacity-80">
            as contas do banco, o cartão e quem te deve. sem planilha, sem digitar tudo de novo.
          </p>
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-on-brand/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 right-24 size-40 rounded-full border-[14px] border-on-brand/10"
        />
      </section>

      <section className="flex items-center justify-center p-6 lg:p-14">
        <form
          noValidate
          onSubmit={(event) => void onSubmit(event)}
          className="w-full max-w-sm space-y-6"
          aria-labelledby="titulo-entrar"
        >
          <div className="space-y-1">
            <h2 id="titulo-entrar" className="text-3xl font-extrabold tracking-tight">
              entrar
            </h2>
            <p className="text-ink-muted">que bom te ver de novo.</p>
          </div>

          {accountDeleted && (
            <p
              role="status"
              className="rounded-field border border-line bg-raised px-4 py-3 text-sm"
            >
              tudo foi apagado, aqui e na Pluggy. para usar de novo, crie a conta no servidor.
            </p>
          )}
          {submitError && <Alert>{submitError}</Alert>}

          <TextField
            label="E-mail"
            type="email"
            autoComplete="email"
            inputMode="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label="Senha"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" block loading={isSubmitting}>
            entrar
          </Button>

          <p className="text-center text-xs text-ink-muted">
            o dindin é de uma pessoa só. a conta é criada no servidor, com{' '}
            <code className="rounded bg-raised px-1">npm run user:create</code>.
          </p>
        </form>
      </section>
    </div>
  );
}
