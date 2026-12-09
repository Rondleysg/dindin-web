import { useQuery } from '@tanstack/react-query';
import { getInvestments } from './investments-api';

export const investmentKeys = {
  all: ['investments'] as const,
};

export function useInvestments() {
  return useQuery({ queryKey: investmentKeys.all, queryFn: getInvestments });
}
