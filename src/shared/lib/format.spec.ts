import {
  daysUntil,
  formatCents,
  formatDayHeading,
  formatFullDate,
  formatShortDate,
  formatSignedCents,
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

  it('conta os dias até uma data', () => {
    const now = new Date('2026-12-07T12:00:00.000Z');

    expect(daysUntil('2026-12-17T12:00:00.000Z', now)).toBe(10);
    expect(daysUntil('2026-12-06T12:00:00.000Z', now)).toBe(-1);
  });
});
