import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail').email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});

export type ILoginForm = z.infer<typeof loginFormSchema>;
