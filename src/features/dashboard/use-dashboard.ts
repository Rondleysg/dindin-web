import { useQuery } from '@tanstack/react-query';
import { getMonthSummary } from './dashboard-api';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  month: (month: string) => ['dashboard', month] as const,
};

export function useMonthSummary(month: string) {
  return useQuery({
    queryKey: dashboardKeys.month(month),
    queryFn: () => getMonthSummary(month),
    placeholderData: (previous) => previous,
  });
}
