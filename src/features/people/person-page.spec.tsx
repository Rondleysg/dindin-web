import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockPatchRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { ANA, balance, person } from '@test/open-finance-fixtures';
import { loan } from '@test/loan-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';
import { resetHideValues } from '@shared/ui/hide-values';
import { type IPersonDetail } from './people-api';

const ANA_OWING = person({
  openingBalanceCents: 1000,
  balance: balance({
    openingCents: 1000,
    dueCents: 6000,
    upcomingCents: 3000,
    paidCents: 2000,
    overdueCents: 4000,
    outstandingCents: 7000,
  }),
});

// Datas longe de hoje: uma sempre vencida, outra sempre a vencer.
const DETAIL: IPersonDetail = {
  person: ANA_OWING,
  startDate: '2020-01-01',
  schedule: [
    {
      scope: 'MOVEMENT',
      key: 'mov-jantar',
      accountId: 'acc-checking',
      description: 'JANTAR',
      dueDate: '2020-01-10',
      amountCents: 5000,
      installment: null,
      projected: false,
      movementId: 'mov-jantar',
    },
    {
      scope: 'PURCHASE',
      key: 'purchase-tv',
      accountId: 'acc-card',
      description: 'LOJA DE TV',
      dueDate: '2099-01-10',
      amountCents: 3000,
      installment: { number: 3, total: 3 },
      projected: true,
      movementId: null,
    },
  ],
  repayments: [
    { movementId: 'mov-pix', date: '2020-01-15', amountCents: 2000, description: 'PIX ANA' },
  ],
};

function renderPage() {
  return renderWithProviders(routes, { initialEntry: `/pessoas/${ANA.id}` });
}

describe('PersonPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest(`/people/${ANA.id}`, DETAIL);
    mockGetRequest('/loans', { loans: [] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mostra o saldo e separa o que venceu do que vai vencer', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Ana' })).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'saldo' });
    expect(within(summary).getByText(/^falta R\$\s70,00$/)).toBeInTheDocument();
    expect(summary.querySelector('[data-status="bad"]')).toHaveTextContent(/vencido R\$\s40,00/);
    expect(within(summary).getByText(/contando a partir de/)).toBeInTheDocument();

    const due = screen.getByRole('list', { name: 'já venceu' });
    expect(within(due).getByText('JANTAR')).toBeInTheDocument();
    const upcoming = screen.getByRole('list', { name: 'a vencer' });
    expect(within(upcoming).getByText('LOJA DE TV')).toBeInTheDocument();
    expect(within(upcoming).getByText('previsto').closest('[data-status]')).toHaveAttribute(
      'data-status',
      'projected',
    );
    expect(within(upcoming).getByText(/parcela 3\/3/)).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: 'recebimentos' })).getByText('PIX ANA'),
    ).toBeInTheDocument();
  });

  it('monta a mensagem de cobrança', async () => {
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'ver tudo' }));

    const message = screen.getByRole('textbox', { name: 'Mensagem de cobrança' });
    expect((message as HTMLTextAreaElement).value).toMatch(/Ana/);
    expect((message as HTMLTextAreaElement).value).toMatch(/JANTAR/);
  });

  it('com os valores ocultos, a mensagem aparece mascarada, mas copia os valores de verdade', async () => {
    localStorage.setItem('dindin:ocultar-valores', '1');
    resetHideValues();
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'ver tudo' }));

    const message = screen.getByRole('textbox', { name: 'Mensagem de cobrança' });
    expect((message as HTMLTextAreaElement).value).toMatch(/R\$\s••••/);
    expect(screen.getByRole('region', { name: 'saldo' })).not.toHaveTextContent(/R\$\s?\d/);
    expect(screen.getByRole('region', { name: 'o saldo no tempo' })).not.toHaveTextContent(
      /R\$\s?\d/,
    );
    expect((message as HTMLTextAreaElement).value).not.toMatch(/R\$\s?\d/);

    await user.click(screen.getByRole('button', { name: 'copiar' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/R\$\s\d/));
  });

  it('lista os empréstimos da pessoa e cobra a parcela atrasada', async () => {
    mockGetRequest('/loans', { loans: [loan()] });
    const get = vi.spyOn(api, 'get');
    const user = userEvent.setup();

    renderPage();

    const loans = await screen.findByRole('list', { name: 'empréstimos' });
    expect(
      within(loans).getByRole('link', { name: 'Ana, R$ 1.000,00 em 10× mensais de R$ 130,00' }),
    ).toHaveAttribute('href', '/emprestimos/loan-ana');
    expect(get).toHaveBeenCalledWith('/loans', { searchParams: { personId: ANA.id } });

    await user.click(screen.getByRole('button', { name: 'ver tudo' }));
    const message = screen.getByRole('textbox', { name: 'Mensagem de cobrança' });
    expect((message as HTMLTextAreaElement).value).toMatch(
      /Do empréstimo:\n- R\$\s1\.000,00 em 10× de R\$\s130,00 · 1 parcela atrasada · falta R\$\s130,00/,
    );
  });

  it('o saldo no tempo diz desde quando ela deve e o que ainda vai vencer', async () => {
    renderPage();

    const history = await screen.findByRole('region', { name: 'o saldo no tempo' });
    expect(
      within(history).getByRole('heading', { name: /^Ana te deve R\$\s40,00 desde jan\/20$/ }),
    ).toBeInTheDocument();
    expect(history).toHaveTextContent(/e vencem mais R\$\s30,00 até jan\/99/);
    expect(within(history).getByRole('img', { name: /o saldo com Ana/ })).toBeInTheDocument();
  });

  it('a cobrança mostra a prévia e o que venceu; sem nada a cobrar, diz que está em dia', async () => {
    const { unmount } = renderPage();
    const charge = await screen.findByRole('region', { name: 'cobrança' });
    expect(
      within(charge).getByRole('heading', { name: /R\$\s40,00 já venceu/ }),
    ).toBeInTheDocument();
    expect(charge).toHaveTextContent(/Oi, Ana!/);
    unmount();

    mockGetRequest(`/people/${ANA.id}`, {
      ...DETAIL,
      person: person({ balance: balance({ outstandingCents: 0 }) }),
    });
    renderPage();
    const settled = await screen.findByRole('region', { name: 'cobrança' });
    expect(within(settled).getByRole('heading', { name: 'nada a cobrar' })).toBeInTheDocument();
    expect(within(settled).getByText('em dia')).toBeInTheDocument();
    expect(within(settled).queryByRole('button', { name: 'copiar' })).not.toBeInTheDocument();
  });

  it('a vencer mostra as 5 próximas e "ver as outras"; o estorno fica em verde', async () => {
    const future = Array.from({ length: 7 }, (_, index) => ({
      ...DETAIL.schedule[1]!,
      key: `tv-${index}`,
      description: `PARCELA ${index + 1}`,
      dueDate: `2099-0${index + 1}-10`,
    }));
    mockGetRequest(`/people/${ANA.id}`, {
      ...DETAIL,
      schedule: [{ ...DETAIL.schedule[0]!, amountCents: -1500, description: 'ESTORNO' }, ...future],
    });
    const user = userEvent.setup();

    renderPage();
    const upcoming = await screen.findByRole('list', { name: 'a vencer' });
    expect(within(upcoming).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByText(/^7 partes/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ver as outras 2' }));
    expect(within(upcoming).getAllByRole('listitem')).toHaveLength(7);
    await user.click(screen.getByRole('button', { name: 'ver menos' }));
    expect(within(upcoming).getAllByRole('listitem')).toHaveLength(5);

    const refund = within(screen.getByRole('list', { name: 'já venceu' })).getByText('ESTORNO');
    expect(refund.closest('li')?.querySelector('[data-meaning="good"], .text-good')).not.toBeNull();
  });

  it('editar e arquivar ficam ao lado do nome', async () => {
    renderPage();

    const title = await screen.findByRole('heading', { name: 'Ana', level: 1 });
    const header = title.parentElement!;
    expect(within(header).getByRole('button', { name: 'editar' })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: 'arquivar' })).toBeInTheDocument();
  });

  it('mostra por que não dá para arquivar', async () => {
    mockPatchRequest(
      `/people/${ANA.id}`,
      {
        code: 'BUSINESS_RULE_VIOLATION',
        message: 'Só dá para arquivar quem está com o saldo zerado',
      },
      409,
    );
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'arquivar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Só dá para arquivar quem está com o saldo zerado',
    );
  });

  it('edita o nome e o saldo inicial', async () => {
    mockPatchRequest(`/people/${ANA.id}`, { person: ANA_OWING });
    const patch = vi.spyOn(api, 'patch');
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'editar' }));
    const form = screen.getByRole('form', { name: 'Editar Ana' });
    expect(within(form).getByLabelText('Saldo na data de início')).toHaveValue('10,00');
    await user.clear(within(form).getByLabelText('Nome'));
    await user.type(within(form).getByLabelText('Nome'), 'Ana Paula');
    await user.clear(within(form).getByLabelText('Saldo na data de início'));
    await user.type(within(form).getByLabelText('Saldo na data de início'), '20,00');
    await user.selectOptions(within(form).getByLabelText('Quem deve'), 'eu devo à pessoa');
    await user.click(within(form).getByRole('button', { name: 'salvar' }));

    expect(patch).toHaveBeenCalledWith(`/people/${ANA.id}`, {
      name: 'Ana Paula',
      openingBalanceCents: -2000,
    });
    await waitFor(() =>
      expect(screen.queryByRole('form', { name: 'Editar Ana' })).not.toBeInTheDocument(),
    );
  });
});
