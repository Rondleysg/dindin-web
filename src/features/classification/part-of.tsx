import { useMoneyFormat } from '@shared/ui/use-money-format';

/** " · parte de um Pix de R$ 250,00": o recebimento que veio junto com outros. */
export function PartOf({ cents }: { readonly cents: number }) {
  const { formatCents } = useMoneyFormat();
  return <> · parte de um Pix de {formatCents(cents)}</>;
}
