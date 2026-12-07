import { z } from 'zod';

/** O formato do ambiente, separado de `env.ts` para ser testável sem efeito colateral. */
export const envSchema = z.object({
  // Sem barra no fim: os caminhos das chamadas começam com `/`.
  VITE_API_URL: z
    .string()
    .url('VITE_API_URL precisa ser uma URL')
    .default('http://localhost:3334/api')
    .transform((value) => value.replace(/\/+$/, '')),
});

export type IEnv = Readonly<z.infer<typeof envSchema>>;

export function parseEnv(source: Readonly<Record<string, unknown>>): IEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Configuração de ambiente inválida:\n${issues.join('\n')}`);
  }
  return Object.freeze(parsed.data);
}
