import { z } from 'zod';

export const connectionFormSchema = z.object({
  itemId: z.string().trim().min(1, 'Cole o itemId').uuid('O itemId é um UUID, como 2f1c…-…-…'),
});

export type IConnectionForm = z.infer<typeof connectionFormSchema>;
