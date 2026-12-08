import { z } from 'zod';

export const connectionFormSchema = z.object({
  itemId: z
    .string()
    .trim()
    .min(1, 'Cole o código da conexão')
    .uuid('Esse código não parece certo. Confira se copiou ele inteiro'),
});

export type IConnectionForm = z.infer<typeof connectionFormSchema>;
