import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dashboardKeys } from '@features/dashboard/use-dashboard';
import { movementKeys } from '@features/movements/use-movements';
import {
  createLoan,
  deleteLoan,
  getLoan,
  getPortfolio,
  type ILoanInput,
  type ILoanTerms,
  listLoans,
  previewLoan,
  reactivateLoan,
  updateLoan,
  writeOffLoan,
} from './loans-api';

export const loanKeys = {
  all: ['loans'] as const,
  list: (personId?: string) => ['loans', 'list', personId ?? null] as const,
  detail: (id: string) => ['loans', 'detail', id] as const,
  portfolio: ['loans', 'portfolio'] as const,
  preview: (terms: ILoanTerms | null) => ['loans', 'preview', terms] as const,
};

export function useLoans(personId?: string, options: { readonly enabled?: boolean } = {}) {
  return useQuery({
    queryKey: loanKeys.list(personId),
    queryFn: () => listLoans(personId),
    enabled: options.enabled ?? true,
  });
}

export function useLoan(id: string) {
  return useQuery({ queryKey: loanKeys.detail(id), queryFn: () => getLoan(id) });
}

export function usePortfolio() {
  return useQuery({ queryKey: loanKeys.portfolio, queryFn: getPortfolio });
}

/** A taxa de um contrato enquanto se digita: só pergunta com os campos completos. */
export function useLoanPreview(terms: ILoanTerms | null) {
  return useQuery({
    queryKey: loanKeys.preview(terms),
    queryFn: () => previewLoan(terms!),
    enabled: terms !== null,
    retry: false,
    staleTime: Infinity,
  });
}

/**
 * Mudar um empréstimo reclassifica o extrato: as parcelas reconhecidas, a
 * fila "a revisar" e a sobra do mês.
 */
function useInvalidateLoans() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [loanKeys.all, movementKeys.all, dashboardKeys.all].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useCreateLoan() {
  const invalidate = useInvalidateLoans();
  return useMutation({ mutationFn: createLoan, onSuccess: invalidate });
}

export function useUpdateLoan() {
  const invalidate = useInvalidateLoans();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ILoanInput> }) =>
      updateLoan(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteLoan() {
  const invalidate = useInvalidateLoans();
  return useMutation({ mutationFn: deleteLoan, onSuccess: invalidate });
}

export function useWriteOff() {
  const invalidate = useInvalidateLoans();
  return useMutation({
    mutationFn: ({ id, writtenOff }: { id: string; writtenOff: boolean }) =>
      writtenOff ? writeOffLoan(id) : reactivateLoan(id),
    onSuccess: invalidate,
  });
}
