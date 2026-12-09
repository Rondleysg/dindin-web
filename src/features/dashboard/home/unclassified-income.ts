/** O extrato do mês, só com as entradas que ainda esperam classificação. */
export function unclassifiedIncomeLink(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const params = new URLSearchParams({
    classificacao: 'UNCLASSIFIED',
    de: `${month}-01`,
    ate: `${month}-${String(lastDay).padStart(2, '0')}`,
  });
  return `/extrato?${params.toString()}`;
}
