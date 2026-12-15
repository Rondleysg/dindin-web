import { datesOf, periodOf } from './movement-filters';

const TODAY = '2026-12-14';
const read = (search: string) => periodOf(new URLSearchParams(search), TODAY);

describe('periodOf e datesOf', () => {
  it('sem nada na URL, é o mês atual inteiro', () => {
    expect(read('')).toEqual({ kind: 'month', month: '2026-12', day: null });
    expect(datesOf(read(''))).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('mes escolhe outro mês, e dia estreita para um dia dele', () => {
    expect(datesOf(read('mes=2026-02'))).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(datesOf(read('mes=2026-11&dia=2026-11-05'))).toEqual({
      from: '2026-11-05',
      to: '2026-11-05',
    });
    // Um dia de outro mês, ou um mês inválido, não vale.
    expect(read('mes=2026-11&dia=2026-12-05')).toEqual({
      kind: 'month',
      month: '2026-11',
      day: null,
    });
    expect(read('mes=2026-13')).toMatchObject({ month: '2026-12' });
  });

  it('de/ate é o período livre e passa na frente do mês, como nos links antigos', () => {
    expect(read('mes=2026-11&de=2026-10-01&ate=2026-10-15')).toEqual({
      kind: 'range',
      from: '2026-10-01',
      to: '2026-10-15',
    });
    expect(datesOf(read('de=2026-10-01'))).toEqual({ from: '2026-10-01' });
  });

  it('tudo=1 é o histórico inteiro, sem datas', () => {
    expect(read('tudo=1&de=2026-10-01')).toEqual({ kind: 'all' });
    expect(datesOf(read('tudo=1'))).toEqual({});
  });
});
