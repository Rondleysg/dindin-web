import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cardKeys } from '@features/cards/use-cards';
import { dashboardKeys } from '@features/dashboard/use-dashboard';
import { movementKeys } from '@features/movements/use-movements';
import {
  createPerson,
  getPerson,
  getSettings,
  type IShare,
  type ISplit,
  listPeople,
  removeSplit,
  setSplit,
  updatePerson,
  updateSettings,
} from './people-api';
import { peopleKeys } from './people-keys';

export function usePeople() {
  return useQuery({ queryKey: peopleKeys.list, queryFn: () => listPeople() });
}

/** As pessoas com a cobrança de um mês. Ao trocar de mês, o anterior fica na tela até o novo chegar. */
export function usePeopleInMonth(month: string) {
  return useQuery({
    queryKey: peopleKeys.month(month),
    queryFn: () => listPeople(month),
    placeholderData: keepPreviousData,
  });
}

export function usePerson(id: string, month?: string) {
  return useQuery({
    queryKey: peopleKeys.detail(id, month),
    queryFn: () => getPerson(id, month),
    placeholderData: keepPreviousData,
  });
}

export function useSettings() {
  return useQuery({ queryKey: peopleKeys.settings, queryFn: getSettings });
}

function useInvalidatePeople() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: peopleKeys.all });
}

export function useCreatePerson() {
  const invalidate = useInvalidatePeople();
  return useMutation({ mutationFn: createPerson, onSuccess: invalidate });
}

export function useUpdatePerson() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updatePerson>[1] }) =>
      updatePerson(id, input),
    onSuccess: invalidate,
  });
}

export function useUpdateSettings() {
  const invalidate = useInvalidatePeople();
  return useMutation({ mutationFn: updateSettings, onSuccess: invalidate });
}

/** Gravar ou tirar um rateio: muda o saldo das pessoas e o que o extrato e a fatura mostram. */
export function useSplit() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: peopleKeys.all }),
      queryClient.invalidateQueries({ queryKey: movementKeys.all }),
      queryClient.invalidateQueries({ queryKey: cardKeys.all }),
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
  return useMutation({
    mutationFn: async ({
      movementId,
      shares,
    }: {
      movementId: string;
      shares: readonly IShare[] | null;
    }): Promise<ISplit | null> => {
      if (shares) return setSplit(movementId, shares);
      await removeSplit(movementId);
      return null;
    },
    onSuccess: invalidate,
  });
}
