import { useQuery } from '@tanstack/react-query';
import { getBill, listBills, listCards } from './cards-api';

export const cardKeys = {
  all: ['cards'] as const,
  bills: (cardId: string) => ['cards', cardId, 'bills'] as const,
  bill: (cardId: string, month: string) => ['cards', cardId, 'bills', month] as const,
};

export function useCards() {
  return useQuery({ queryKey: cardKeys.all, queryFn: listCards });
}

export function useBills(cardId: string) {
  return useQuery({ queryKey: cardKeys.bills(cardId), queryFn: () => listBills(cardId) });
}

export function useBill(cardId: string, month: string) {
  return useQuery({
    queryKey: cardKeys.bill(cardId, month),
    queryFn: () => getBill(cardId, month),
  });
}
