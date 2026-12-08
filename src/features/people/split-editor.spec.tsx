import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockDeleteRequest, mockGetRequest, mockPatchRequest, mockPutRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import {
  ACCOUNTS,
  ANA,
  BIA,
  CATEGORIES,
  annotation,
  movement,
  movementPage,
} from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';
import { type IMovement } from '@features/movements/movements-api';

function renderStatement(items: IMovement[]) {
  mockGetRequest('/movements', movementPage(items));
  return renderWithProviders(routes, { initialEntry: '/extrato' });
}

function rowOf(description: string): HTMLElement {
  const row = screen.getByText(description).closest('li');
  if (!row) throw new Error(`sem linha para ${description}`);
  return row;
}

function splitResponse(shares: { personId: string | null; amountCents: number }[]) {
  return { split: { scope: 'MOVEMENT', purchaseKey: null, shares } };
}

describe('rateio no extrato', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/accounts', { accounts: ACCOUNTS });
    mockGetRequest('/categories', { categories: CATEGORIES });
    mockGetRequest('/people', { people: [ANA, BIA] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('divide igual comigo e manda as partes, que somam o valor', async () => {
    const target = movement({ description: 'JANTAR', amountCents: -9000 });
    mockPutRequest(`/movements/${target.id}/split`, splitResponse([]));
    const put = vi.spyOn(api, 'put');
    const user = userEvent.setup();

    renderStatement([target]);
    await user.click(await screen.findByRole('button', { name: 'Ratear JANTAR' }));
    const editor = screen.getByRole('region', { name: 'Ratear JANTAR' });
    expect(within(editor).getByText('rateio de R$ 90,00.')).toBeInTheDocument();
    expect(within(editor).getByRole('checkbox', { name: 'eu também' })).toBeChecked();
    await user.click(within(editor).getByRole('checkbox', { name: 'Ana' }));
    await user.click(within(editor).getByRole('button', { name: 'dividir igual' }));

    expect(within(editor).getByLabelText('Parte de Ana')).toHaveValue('45,00');
    expect(within(editor).getByText(/^minha parte:/)).toHaveTextContent(/R\$\s45,00/);
    await user.click(within(editor).getByRole('button', { name: 'salvar rateio' }));

    expect(put).toHaveBeenCalledWith(`/movements/${target.id}/split`, {
      shares: [
        { personId: ANA.id, amountCents: 4500 },
        { personId: null, amountCents: 4500 },
      ],
    });
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Ratear JANTAR' })).not.toBeInTheDocument(),
    );
  });

  it('sem mim, o centavo que sobra vai para a primeira pessoa', async () => {
    const target = movement({ description: 'UBER', amountCents: -10001 });
    mockPutRequest(`/movements/${target.id}/split`, splitResponse([]));
    const put = vi.spyOn(api, 'put');
    const user = userEvent.setup();

    renderStatement([target]);
    await user.click(await screen.findByRole('button', { name: 'Ratear UBER' }));
    const editor = screen.getByRole('region', { name: 'Ratear UBER' });
    await user.click(within(editor).getByRole('checkbox', { name: 'Ana' }));
    await user.click(within(editor).getByRole('checkbox', { name: 'Bia' }));
    await user.click(within(editor).getByRole('checkbox', { name: 'eu também' }));
    await user.click(within(editor).getByRole('button', { name: 'dividir igual' }));
    await user.click(within(editor).getByRole('button', { name: 'salvar rateio' }));

    expect(put).toHaveBeenCalledWith(`/movements/${target.id}/split`, {
      shares: [
        { personId: ANA.id, amountCents: 5001 },
        { personId: BIA.id, amountCents: 5000 },
      ],
    });
  });

  it('numa parcela, rateia a compra inteira pelo total estimado', async () => {
    const target = movement({
      description: 'LOJA DE TV',
      amountCents: -15000,
      installment: { number: 2, total: 3 },
      purchase: { key: 'purchase-tv', totalInstallments: 3, estimatedTotalCents: -45000 },
    });
    mockPutRequest(`/movements/${target.id}/split`, splitResponse([]));
    const put = vi.spyOn(api, 'put');
    const user = userEvent.setup();

    renderStatement([target]);
    await user.click(await screen.findByRole('button', { name: 'Ratear LOJA DE TV' }));
    const editor = screen.getByRole('region', { name: 'Ratear LOJA DE TV' });
    expect(
      within(editor).getByText(/rateio da compra inteira: 3 parcelas, total estimado R\$\s450,00/),
    ).toBeInTheDocument();
    await user.click(within(editor).getByRole('checkbox', { name: 'Ana' }));
    await user.type(within(editor).getByLabelText('Parte de Ana'), '150,00');
    await user.click(within(editor).getByRole('button', { name: 'salvar rateio' }));

    expect(put).toHaveBeenCalledWith(`/movements/${target.id}/split`, {
      shares: [
        { personId: ANA.id, amountCents: 15000 },
        { personId: null, amountCents: 30000 },
      ],
    });
  });

  it('partes que passam do total não saem', async () => {
    mockGetRequest('/people', { people: [ANA] });
    const target = movement({ description: 'JANTAR', amountCents: -9000 });
    const put = vi.spyOn(api, 'put');
    const user = userEvent.setup();

    renderStatement([target]);
    await user.click(await screen.findByRole('button', { name: 'Ratear JANTAR' }));
    const editor = screen.getByRole('region', { name: 'Ratear JANTAR' });
    await user.click(within(editor).getByRole('checkbox', { name: 'Ana' }));
    await user.type(within(editor).getByLabelText('Parte de Ana'), '100,00');
    await user.click(within(editor).getByRole('button', { name: 'salvar rateio' }));

    expect(within(editor).getByRole('alert')).toHaveTextContent(
      /As partes passam do total em R\$\s10,00/,
    );
    expect(put).not.toHaveBeenCalled();
  });

  it('mostra com quem foi rateado e tira o rateio', async () => {
    const target = movement({
      description: 'JANTAR',
      amountCents: -9000,
      split: {
        scope: 'MOVEMENT',
        purchaseKey: null,
        shares: [
          { personId: ANA.id, amountCents: 3000 },
          { personId: BIA.id, amountCents: 3000 },
          { personId: null, amountCents: 3000 },
        ],
      },
    });
    mockDeleteRequest(`/movements/${target.id}/split`, null, 204);
    const remove = vi.spyOn(api, 'delete');
    const user = userEvent.setup();

    renderStatement([target]);
    await screen.findByText('JANTAR');
    expect(await within(rowOf('JANTAR')).findByText('rateado com Ana e Bia')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ratear JANTAR' }));
    const editor = screen.getByRole('region', { name: 'Ratear JANTAR' });
    expect(within(editor).getByLabelText('Parte de Ana')).toHaveValue('30,00');
    expect(within(editor).getByLabelText('Parte de Bia')).toHaveValue('30,00');
    await user.click(within(editor).getByRole('button', { name: 'tirar rateio' }));

    expect(remove).toHaveBeenCalledWith(`/movements/${target.id}/split`);
  });

  it('o rateio padrão da assinatura avisa que salvar muda só o lançamento', async () => {
    const target = movement({
      description: 'NETFLIX.COM',
      amountCents: -5590,
      annotation: annotation({
        classificationSource: 'RECURRENCE',
        recurrenceId: 'rec-netflix',
        recurrenceMonth: '2026-12',
      }),
      split: {
        scope: 'RECURRENCE',
        purchaseKey: null,
        shares: [
          { personId: ANA.id, amountCents: 2795 },
          { personId: null, amountCents: 2795 },
        ],
      },
    });
    const user = userEvent.setup();

    renderStatement([target]);
    await screen.findByText('NETFLIX.COM');
    expect(await within(rowOf('NETFLIX.COM')).findByText('rateado com Ana')).toBeInTheDocument();
    expect(within(rowOf('NETFLIX.COM')).getByText('assinatura')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ratear NETFLIX.COM' }));
    const editor = screen.getByRole('region', { name: 'Ratear NETFLIX.COM' });
    expect(within(editor).getByText(/rateio padrão da assinatura/)).toBeInTheDocument();
    expect(within(editor).getByLabelText('Parte de Ana')).toHaveValue('27,95');
    // Tirar o rateio padrão de um lançamento só não existe: muda-se na assinatura.
    expect(within(editor).queryByRole('button', { name: 'tirar rateio' })).not.toBeInTheDocument();
  });

  it('só gasto ou estorno se rateia; recebimento mostra de quem veio', async () => {
    renderStatement([
      movement({
        description: 'TRANSFERENCIA',
        annotation: annotation({ classification: 'OWN_TRANSFER' }),
      }),
      movement({
        description: 'PIX RECEBIDO',
        amountCents: 4500,
        annotation: annotation({
          classification: 'PERSON_REPAYMENT',
          personId: ANA.id,
          personSource: 'RULE',
        }),
      }),
    ]);

    await screen.findByText('PIX RECEBIDO');
    expect(await within(rowOf('PIX RECEBIDO')).findByText('de Ana')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ratear TRANSFERENCIA' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ratear PIX RECEBIDO' })).not.toBeInTheDocument();
  });

  it('sem ninguém cadastrado, aponta para a tela de pessoas', async () => {
    mockGetRequest('/people', { people: [] });
    const user = userEvent.setup();

    renderStatement([movement({ description: 'JANTAR' })]);
    await user.click(await screen.findByRole('button', { name: 'Ratear JANTAR' }));

    expect(screen.getByRole('link', { name: 'cadastre alguém em pessoas' })).toHaveAttribute(
      'href',
      '/pessoas',
    );
    expect(screen.queryByRole('button', { name: 'salvar rateio' })).not.toBeInTheDocument();
  });

  it('no editor de classificação, escolher quem pagou vira devolução dessa pessoa', async () => {
    const target = movement({
      description: 'PIX RECEBIDO',
      amountCents: 4500,
      annotation: annotation({ classification: 'PERSON_REPAYMENT', classificationSource: 'RULE' }),
    });
    mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
    const patch = vi.spyOn(api, 'patch');
    const user = userEvent.setup();

    renderStatement([target]);
    await user.click(await screen.findByRole('button', { name: 'Classificar PIX RECEBIDO' }));
    const editor = screen.getByRole('form', { name: 'Classificar PIX RECEBIDO' });
    await user.selectOptions(within(editor).getByLabelText('Quem pagou'), 'Bia');
    await user.click(within(editor).getByRole('button', { name: 'salvar' }));

    expect(patch).toHaveBeenCalledWith(`/movements/${target.id}/annotation`, {
      classification: 'PERSON_REPAYMENT',
      personId: BIA.id,
      categoryId: 'AUTO',
    });
  });
});
