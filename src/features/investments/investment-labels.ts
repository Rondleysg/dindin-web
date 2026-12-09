import { type IInvestmentRate } from './investments-api';

const TYPE_LABELS: Readonly<Record<string, string>> = {
  CDB: 'CDB',
  RDB: 'RDB',
  LCI: 'LCI',
  LCA: 'LCA',
  LC: 'LC',
  CRI: 'CRI',
  CRA: 'CRA',
  DEBENTURE: 'debênture',
  TREASURY: 'Tesouro',
  POUPANCA: 'poupança',
  SAVINGS: 'poupança',
  FIXED_INCOME: 'renda fixa',
  MUTUAL_FUND: 'fundo',
  INVESTMENT_FUND: 'fundo',
  MULTIMARKET_FUND: 'fundo multimercado',
  FIXED_INCOME_FUND: 'fundo de renda fixa',
  STOCK_FUND: 'fundo de ações',
  ETF: 'ETF',
  EQUITY: 'ações',
  STOCK: 'ações',
  REAL_ESTATE_FUND: 'fundo imobiliário',
  BDR: 'BDR',
  SECURITY: 'previdência',
  PENSION: 'previdência',
  COE: 'COE',
  RESERVE: 'caixinha',
};

/** `CDB`, `TREASURY` → o nome que se fala. */
export function typeLabel(key: string): string {
  return TYPE_LABELS[key] ?? key.toLowerCase().replaceAll('_', ' ');
}

const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/** O nome do indexador, já com o artigo: `do CDI`, `da Selic`. */
const INDEXERS: Readonly<Record<string, { readonly name: string; readonly of: string }>> = {
  CDI: { name: 'CDI', of: 'do CDI' },
  SELIC: { name: 'Selic', of: 'da Selic' },
  IPCA: { name: 'IPCA', of: 'do IPCA' },
  IGPM: { name: 'IGP-M', of: 'do IGP-M' },
  TR: { name: 'TR', of: 'da TR' },
};

/** `120% do CDI`, `100% da Selic`, `IPCA + 6% ao ano`, `12% ao ano`; `null` sem taxa. */
export function investmentRateLabel({
  rate,
  rateType,
  fixedAnnualRate,
}: IInvestmentRate): string | null {
  const indexer = rateType ? INDEXERS[rateType.toUpperCase()] : undefined;
  if (indexer && rate !== null) {
    if (indexer.name === 'IPCA' || indexer.name === 'IGP-M') {
      return fixedAnnualRate !== null
        ? `${indexer.name} + ${percent.format(fixedAnnualRate)}% ao ano`
        : indexer.name;
    }
    return `${percent.format(rate)}% ${indexer.of}`;
  }
  const fixed = fixedAnnualRate ?? (rateType?.toUpperCase().startsWith('PRE') ? rate : null);
  return fixed !== null ? `${percent.format(fixed)}% ao ano` : null;
}

/** `2028-01-10` → `10/01/2028`, sem passar por fuso. */
export function formatCivilDate(civil: string): string {
  const [year, month, day] = civil.split('-');
  return `${day}/${month}/${year}`;
}

/** Siglas que ficam em maiúsculas no nome. */
const ACRONYMS = new Set([
  'CDB',
  'RDB',
  'LCI',
  'LCA',
  'LC',
  'CRI',
  'CRA',
  'ETF',
  'BDR',
  'COE',
  'CDI',
  'IPCA',
  'XP',
  'BTG',
  'BB',
]);
const CONNECTORS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

/** Pedaços de razão social que não ajudam a reconhecer o banco. */
const LEGAL_PART = /sociedade|banco m[uú]ltiplo|financiamento e investimento/i;
const LEGAL_SUFFIX = /\s*(\bS\.?\/?A\.?|\bLTDA\.?|institui[cç][aã]o de pagamento)\s*/gi;

function titleCase(text: string): string {
  if (text !== text.toUpperCase()) return text;
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((word, index) => {
      const upper = word.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      if (index > 0 && CONNECTORS.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * O nome que o banco manda, sem a razão social: `CDB - NU FINANCEIRA S.A. -
 * SOCIEDADE DE CREDITO…` vira `CDB Nu Financeira`; `Nu Pagamentos S.A. -
 * Instituição de Pagamento` vira `Nu Pagamentos`.
 */
export function shortEntityName(name: string): string {
  const parts = name
    .split(/\s+-\s+/)
    .filter((part) => !LEGAL_PART.test(part))
    .map((part) => part.replace(LEGAL_SUFFIX, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const short = parts.join(' ').trim();
  return short ? titleCase(short) : name;
}
