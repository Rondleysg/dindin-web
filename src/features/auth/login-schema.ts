import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail').email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});

export type ILoginForm = z.infer<typeof loginFormSchema>;

/** Os mesmos limites da API: nome até 80 caracteres e senha de 12 a 128. */
export const setupFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe o seu nome').max(80, 'Use no máximo 80 caracteres'),
    email: z.string().trim().min(1, 'Informe o e-mail').email('E-mail inválido'),
    password: z
      .string()
      .min(12, 'Use pelo menos 12 caracteres')
      .max(128, 'Use no máximo 128 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'As senhas não são iguais',
    path: ['confirmPassword'],
  });

export type ISetupForm = z.infer<typeof setupFormSchema>;
