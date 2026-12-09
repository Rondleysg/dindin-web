import {
  formatCivilDate,
  investmentRateLabel,
  shortEntityName,
  typeLabel,
} from './investment-labels';

describe('investment-labels', () => {
  it.each([
    [{ rate: 120, rateType: 'CDI', fixedAnnualRate: null }, '120% do CDI'],
    [{ rate: 100, rateType: 'SELIC', fixedAnnualRate: null }, '100% da Selic'],
    [{ rate: 100, rateType: 'IPCA', fixedAnnualRate: 6.5 }, 'IPCA + 6,5% ao ano'],
    [{ rate: 12.5, rateType: 'PREFIXADO', fixedAnnualRate: null }, '12,5% ao ano'],
    [{ rate: null, rateType: null, fixedAnnualRate: 11 }, '11% ao ano'],
    [{ rate: null, rateType: null, fixedAnnualRate: null }, null],
  ])('taxa %o vira %s', (rate, label) => {
    expect(investmentRateLabel(rate)).toBe(label);
  });

  it('dá nome aos tipos e deixa legível o que não conhece', () => {
    expect(typeLabel('TREASURY')).toBe('Tesouro');
    expect(typeLabel('REAL_ESTATE_FUND')).toBe('fundo imobiliário');
    expect(typeLabel('NOVO_TIPO')).toBe('novo tipo');
  });

  it('formata a data civil sem passar por fuso', () => {
    expect(formatCivilDate('2028-01-10')).toBe('10/01/2028');
  });

  it.each([
    [
      'CDB - NU FINANCEIRA S.A. - SOCIEDADE DE CREDITO, FINANCIAMENTO E INVESTIMENTO',
      'CDB Nu Financeira',
    ],
    ['CDB - PICPAY BANK - BANCO MULTIPLO S.A.', 'CDB Picpay Bank'],
    ['Nu Pagamentos S.A. - Instituição de Pagamento', 'Nu Pagamentos'],
    ['PICPAY INSTITUIÇÃO DE PAGAMENTO S.A', 'Picpay'],
    ['Tesouro Selic 2029', 'Tesouro Selic 2029'],
    ['BANCO DO BRASIL', 'Banco do Brasil'],
  ])('%s vira %s', (name, short) => {
    expect(shortEntityName(name)).toBe(short);
  });
});
