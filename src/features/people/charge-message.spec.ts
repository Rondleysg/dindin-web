import { loan } from '@test/loan-fixtures';
import { chargeMessage } from './charge-message';
import { type IPersonDetail, type IScheduleEntry } from './people-api';

function entry(overrides: Partial<IScheduleEntry> = {}): IScheduleEntry {
  return {
    scope: 'MOVEMENT',
    key: 'k',
    accountId: 'acc',
    description: 'PIZZARIA',
    dueDate: '2026-12-05',
    amountCents: 4000,
    installment: null,
    projected: false,
    movementId: 'm',
    ...overrides,
  };
}

function detail(
  balance: Partial<IPersonDetail['person']['balance']>,
  schedule: IScheduleEntry[] = [],
): IPersonDetail {
  return {
    person: {
      id: 'ana',
      name: 'Ana Souza',
      openingBalanceCents: 0,
      archived: false,
      balance: {
        openingCents: 0,
        dueCents: 0,
        upcomingCents: 0,
        paidCents: 0,
        overdueCents: 0,
        outstandingCents: 0,
        ...balance,
      },
    },
    startDate: null,
    schedule,
    repayments: [],
  };
}

const TODAY = '2026-12-08';

describe('chargeMessage', () => {
  it('lista o que venceu, o que foi pago, os próximos vencimentos e o total', () => {
    const message = chargeMessage(
      detail(
        {
          openingCents: 1000,
          dueCents: 10000,
          upcomingCents: 10000,
          paidCents: 3000,
          overdueCents: 7000,
          outstandingCents: 17000,
        },
        [
          entry(),
          entry({
            description: 'LOJA DE TV',
            dueDate: '2026-12-06',
            amountCents: 5000,
            installment: { number: 1, total: 3 },
          }),
          entry({ dueDate: '2027-01-10', amountCents: 5000, projected: true }),
          entry({ dueDate: '2027-01-10', amountCents: 2000 }),
          entry({ dueDate: '2027-02-10', amountCents: 3000 }),
        ],
      ),
      TODAY,
    );

    expect(message).toBe(
      [
        'Oi, Ana! Segue o resumo do que a gente dividiu.',
        '',
        'Já venceu: R$ 100,00',
        '- saldo anterior · R$ 10,00',
        '- 05/12 · PIZZARIA · R$ 40,00',
        '- 06/12 · LOJA DE TV (parcela 1/3) · R$ 50,00',
        'Você já me mandou R$ 30,00, então falta R$ 70,00 do que venceu.',
        '',
        'Próximos vencimentos:',
        '- 10/01 · R$ 70,00',
        '- 10/02 · R$ 30,00',
        '',
        'No total, falta R$ 170,00.',
      ].join('\n'),
    );
  });

  it('estorno aparece com sinal; pago o que venceu, diz que está pago', () => {
    const message = chargeMessage(
      detail({ dueCents: 3000, paidCents: 3000, upcomingCents: 2000, outstandingCents: 2000 }, [
        entry({ amountCents: 4000 }),
        entry({ description: 'ESTORNO LOJA', amountCents: -1000 }),
        entry({ dueDate: '2027-01-10', amountCents: 2000 }),
      ]),
      TODAY,
    );

    expect(message).toContain('- 05/12 · ESTORNO LOJA · − R$ 10,00 (estorno)');
    expect(message).toContain('o que venceu está pago.');
  });

  it('só parcelas futuras: sem a parte do que venceu', () => {
    const message = chargeMessage(
      detail({ upcomingCents: 2000, outstandingCents: 2000 }, [
        entry({ dueDate: '2027-01-10', amountCents: 2000 }),
      ]),
      TODAY,
    );

    expect(message).not.toContain('Já venceu');
    expect(message).toContain('Próximos vencimentos:');
  });

  it('nada em aberto, ou crédito a favor da pessoa', () => {
    expect(chargeMessage(detail({}), TODAY)).toBe(
      'Oi, Ana! Está tudo certo entre a gente: nada em aberto.',
    );
    expect(chargeMessage(detail({ outstandingCents: -1500 }), TODAY)).toBe(
      'Oi, Ana! Você me pagou R$ 15,00 a mais: fica de crédito para a próxima.',
    );
  });

  describe('com empréstimo', () => {
    const LATE = '- R$ 1.000,00 em 10× de R$ 130,00 · 1 parcela atrasada · falta R$ 130,00';

    it('soma as parcelas atrasadas à parte, depois do total do rateio', () => {
      const message = chargeMessage(
        detail({ upcomingCents: 2000, outstandingCents: 2000 }, [
          entry({ dueDate: '2027-01-10', amountCents: 2000 }),
        ]),
        TODAY,
        [loan()],
      );

      expect(
        message.endsWith(['No total, falta R$ 20,00.', '', 'Do empréstimo:', LATE].join('\n')),
      ).toBe(true);
    });

    it('sem nada do rateio, cobra só o empréstimo', () => {
      expect(chargeMessage(detail({}), TODAY, [loan()])).toBe(
        ['Oi, Ana! Segue o que está em aberto.', '', 'Do empréstimo:', LATE].join('\n'),
      );
    });

    it('o crédito do rateio não abate o empréstimo', () => {
      expect(chargeMessage(detail({ outstandingCents: -1500 }), TODAY, [loan()])).toBe(
        [
          'Oi, Ana! Segue o que está em aberto.',
          '',
          'Do empréstimo:',
          LATE,
          '',
          'Do que a gente dividiu, você me pagou R$ 15,00 a mais.',
        ].join('\n'),
      );
    });

    it('empréstimo em dia ou perdido não entra na cobrança', () => {
      const onTime = loan({ progress: { ...loan().progress, overdueCents: 0 } });
      const lost = loan({ status: 'WRITTEN_OFF' });

      expect(chargeMessage(detail({}), TODAY, [onTime, lost])).toBe(
        'Oi, Ana! Está tudo certo entre a gente: nada em aberto.',
      );
    });
  });
});
