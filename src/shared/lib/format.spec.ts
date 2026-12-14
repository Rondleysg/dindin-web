import {
  centsToInput,
  formatCompactCents,
  formatPercent,
  formatRelativeDay,
  HIDDEN_MONEY,
  maskMoneyText,
  formatMonth,
  formatShortMonth,
  formatCents,
  formatDayHeading,
  formatFullDate,
  formatShortDate,
  formatSignedCents,
  parseCents,
  toCivilDate,
} from './format';

describe('format', () => {
  it('formata centavos em reais', () => {
    expect(formatCents(123456)).toBe('R$ 1.234,56');
    expect(formatCents(-5)).toBe('-R$ 0,05');
    expect(formatCents(0)).toBe('R$ 0,00');
  });

  it('formata o valor do lançamento com o sentido', () => {
    expect(formatSignedCents(1000)).toBe('+ R$ 10,00');
    expect(formatSignedCents(-1000)).toBe('− R$ 10,00');
    expect(formatSignedCents(0)).toBe('R$ 0,00');
  });

  it('a data civil não muda com o fuso de quem abre a tela', () => {
    expect(formatDayHeading('2026-12-07')).toMatch(/7 de dez/);
    expect(formatShortDate('2026-12-12')).toBe('12/12');
  });

  it('a data de um instante segue São Paulo', () => {
    expect(formatFullDate('2027-12-01T02:00:00.000Z')).toBe('30/11/2027');
    expect(toCivilDate(new Date('2026-12-08T02:30:00.000Z'))).toBe('2026-12-07');
  });
});

describe('parseCents', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12,50', 1250],
    ['1.234,56', 123456],
    ['1234.56', 123456],
    ['R$ 9,99', 999],
    ['1.234', 123400],
  ])('%s → %d', (input, expected) => {
    expect(parseCents(input)).toBe(expected);
  });

  it.each(['', 'abc', '0', '0,00', '12,345', '-5', '1,2,3'])('%s não é valor', (input) => {
    expect(parseCents(input)).toBeNull();
  });
});

describe('meses', () => {
  it('formatMonth escreve o mês por extenso', () => {
    expect(formatMonth('2026-12')).toBe('dezembro de 2026');
  });

  it('formatShortMonth abrevia e só mostra o ano quando é outro', () => {
    expect(formatShortMonth('2026-12', '2026')).toBe('dez');
    expect(formatShortMonth('2027-01', '2026')).toBe('jan/27');
  });
});

describe('centsToInput', () => {
  it('volta para o formato que o campo aceita', () => {
    expect(centsToInput(123456)).toBe('1234,56');
    expect(centsToInput(5)).toBe('0,05');
    expect(centsToInput(-1050)).toBe('-10,50');
    expect(centsToInput(0)).toBe('');
    expect(parseCents(centsToInput(123456))).toBe(123456);
  });
});

describe('formatCompactCents', () => {
  it.each([
    [12345, 'R$ 123,45'],
    [123456, 'R$ 1,2 mil'],
    [100000, 'R$ 1 mil'],
    [345678900, 'R$ 3,5 mi'],
    [-123456, '-R$ 1,2 mil'],
  ])('%d → %s', (cents, expected) => {
    expect(formatCompactCents(cents)).toBe(expected);
  });
});

describe('formatPercent', () => {
  it('sem sinal e com sinal', () => {
    expect(formatPercent(12)).toBe('12%');
    expect(formatPercent(12.5)).toBe('12,5%');
    expect(formatPercent(12, { signed: true })).toBe('+12%');
    expect(formatPercent(-12, { signed: true })).toBe('−12%');
    expect(formatPercent(0, { signed: true })).toBe('0%');
  });
});

describe('formatRelativeDay', () => {
  it.each([
    ['2026-12-14', 'hoje'],
    ['2026-12-15', 'amanhã'],
    ['2026-12-13', 'ontem'],
    ['2026-12-17', 'em 3 dias'],
    ['2026-12-11', 'há 3 dias'],
    ['2027-01-01', 'em 18 dias'],
  ])('%s → %s', (civil, expected) => {
    expect(formatRelativeDay(civil, '2026-12-14')).toBe(expected);
  });
});

describe('maskMoneyText', () => {
  it('troca os valores, com e sem sinal, e deixa percentuais, datas e contagens', () => {
    expect(
      maskMoneyText(
        'faltam R$ 1.234,56 até 12/12; − R$ 10,00 e -R$ 5,00 e + R$ 3,00; 2 faturas, 12% a menos',
        true,
      ),
    ).toBe(
      `faltam ${HIDDEN_MONEY} até 12/12; ${HIDDEN_MONEY} e ${HIDDEN_MONEY} e ${HIDDEN_MONEY}; 2 faturas, 12% a menos`,
    );
  });

  it('com os valores à mostra, devolve o texto como veio', () => {
    expect(maskMoneyText('falta R$ 10,00', false)).toBe('falta R$ 10,00');
  });

  it('aceita o espaço não separável depois do símbolo', () => {
    expect(maskMoneyText('R$\u00a01.000', true)).toBe(HIDDEN_MONEY);
  });
});
