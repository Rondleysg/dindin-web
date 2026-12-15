import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { DURATION, EASE_OUT, ENTER, FIRST_LOAD } from '@shared/ui/motion/presets';
import { ApiError, NETWORK_ERROR_CODE } from '@shared/lib/api-client';
import { describeApiError } from '@shared/lib/describe-api-error';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { Wordmark } from '@shared/ui/wordmark';
import { loginFormSchema, setupFormSchema, type ILoginForm, type ISetupForm } from './login-schema';
import { type ILoginRedirectState } from './route-guards';
import { signIn, signUp } from './session';
import { useSession } from './session-store';
import { useSetupStatus } from './use-setup-status';

function describeLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === NETWORK_ERROR_CODE)
      return 'Não foi possível conectar ao Dindin. Tente de novo em instantes.';
    // 401 e 429 trazem do servidor a mensagem certa para a tela.
    if (error.status === 401 || error.status === 429) return error.message;
  }
  return 'Algo deu errado ao entrar. Tente de novo.';
}

function AccountDeletedNotice() {
  return (
    <p role="status" className="rounded-field border border-line bg-raised px-4 py-3 text-sm">
      tudo foi apagado: os seus dados e as conexões com os bancos.
    </p>
  );
}

function LoginForm({ accountDeleted }: { readonly accountDeleted: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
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

      {accountDeleted && <AccountDeletedNotice />}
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
    </form>
  );
}

/** O primeiro acesso: o Dindin ainda não tem conta, e quem abre a tela cria a sua. */
function SetupForm({ accountDeleted }: { readonly accountDeleted: boolean }) {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ISetupForm>({ resolver: zodResolver(setupFormSchema) });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setSubmitError(null);
    try {
      await signUp({ name, email, password });
      await navigate('/', { replace: true });
    } catch (error) {
      setSubmitError(describeApiError(error, 'Algo deu errado ao criar a conta. Tente de novo.'));
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="w-full max-w-sm space-y-6"
      aria-labelledby="titulo-criar-conta"
    >
      <div className="space-y-1">
        <h2 id="titulo-criar-conta" className="text-3xl font-extrabold tracking-tight">
          criar sua conta
        </h2>
        <p className="text-ink-muted">
          é o primeiro acesso. o dindin tem uma conta só, e ela é sua.
        </p>
      </div>

      {accountDeleted && <AccountDeletedNotice />}
      {submitError && <Alert>{submitError}</Alert>}

      <TextField
        label="Nome"
        autoComplete="name"
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label="E-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <TextField
        label="Senha (pelo menos 12 caracteres)"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <TextField
        label="Repita a senha"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      <Button type="submit" block loading={isSubmitting}>
        criar conta e entrar
      </Button>
    </form>
  );
}

export function LoginPage() {
  const session = useSession();
  const setupStatus = useSetupStatus();
  const accountDeleted = session.status === 'anonymous' && session.reason === 'account-deleted';
  const reduce = useReducedMotion();

  return (
    <motion.div
      variants={FIRST_LOAD}
      initial={reduce ? false : 'hidden'}
      animate="shown"
      className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]"
    >
      <section className="relative flex flex-col justify-between overflow-hidden bg-brand p-8 text-on-brand lg:p-14">
        <motion.div variants={ENTER}>
          <Wordmark className="text-3xl" />
        </motion.div>
        <motion.div variants={ENTER} className="relative z-10 max-w-md py-12 lg:py-0">
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight lg:text-6xl">
            seu dinheiro, todo num lugar só.
          </h1>
          <p className="mt-5 text-lg font-medium opacity-80">
            as contas do banco, o cartão e quem te deve. sem planilha, sem digitar tudo de novo.
          </p>
        </motion.div>
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-on-brand/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 right-24 size-40 rounded-full border-[14px] border-on-brand/10"
        />
      </section>

      <section
        className="flex items-center justify-center p-6 lg:p-14"
        aria-busy={setupStatus.isPending}
      >
        {/* Sem resposta (servidor fora), vale o login: o erro aparece ao tentar entrar. */}
        {setupStatus.isPending ? null : (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.enter, delay: 0.12, ease: EASE_OUT }}
            className="w-full max-w-sm rounded-card border border-line bg-surface p-6 lg:p-8"
          >
            {setupStatus.data === true ? (
              <SetupForm accountDeleted={accountDeleted} />
            ) : (
              <LoginForm accountDeleted={accountDeleted} />
            )}
          </motion.div>
        )}
      </section>
    </motion.div>
  );
}
