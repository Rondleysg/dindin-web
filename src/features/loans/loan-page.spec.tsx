import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockDeleteRequest, mockGetRequest, mockPostRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { ANA } from '@test/open-finance-fixtures';
import { loan, loanDetail } from '@test/loan-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/emprestimos/loan-ana' });
}

describe('LoanPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/loans/loan-ana', loanDetail());
    mockGetRequest('/people', { people: [ANA] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mostra o resumo, o cronograma e os recebimentos', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: /Ana/ })).toBeInTheDocument();
    expect(screen.getByText('R$ 1.000,00 em 10× mensais de R$ 130,00')).toBeInTheDocument();
    // O destaque diz a situação numa frase, com o anel de parcelas pagas.
    const summary = screen.getByRole('region', { name: 'resumo' });
    expect(
      within(summary).getByRole('heading', { name: /^1 parcela atrasada: R\$\s130,00$/ }),
    ).toBeInTheDocument();
    expect(
      within(summary).getByRole('img', { name: '2 de 10 parcelas pagas' }),
    ).toBeInTheDocument();
    expect(screen.getByText('4,97% ao mês')).toBeInTheDocument();

    // A trilha: uma bolinha por parcela, com o estado no nome.
    const track = within(summary).getByRole('group', { name: 'as parcelas, da primeira à última' });
    const dots = within(track).getAllByRole('button');
    expect(dots.map((dot) => dot.getAttribute('data-status'))).toEqual([
      'PAID',
      'PAID',
      'OVERDUE',
      'PENDING',
    ]);
    expect(dots[2]).toHaveAccessibleName(/^3ª, 05\/11, R\$\s130,00, atrasada$/);
    // Sem nada escolhido, o detalhe mostra a próxima a pagar.
    expect(within(summary).getByRole('status')).toHaveTextContent(/^próxima: 3ª/);

    const installments = within(screen.getByRole('list', { name: 'parcelas' })).getAllByRole(
      'listitem',
    );
    expect(installments).toHaveLength(4);
    expect(within(installments[0]!).getByText('paga')).toBeInTheDocument();
    expect(within(installments[2]!).getByText('atrasada')).toBeInTheDocument();
    expect(within(installments[3]!).getByText('a vencer')).toBeInTheDocument();

    const payments = screen.getByRole('list', { name: 'recebimentos' });
    expect(within(payments).getByText('PIX ANA PARCELA')).toBeInTheDocument();
    expect(within(payments).getByText('a revisar')).toBeInTheDocument();
  });

  it('mostra o que foi recebido antes do Dindin', async () => {
    mockGetRequest(
      '/loans/loan-ana',
      loanDetail({
        loan: loan({
          priorPayments: [
            { date: '2026-09-05', amountCents: 13_000 },
            { date: '2026-10-05', amountCents: 13_000 },
          ],
        }),
        payments: [],
      }),
    );
    renderPage();

    const prior = await screen.findByRole('list', { name: 'recebido antes do Dindin' });
    expect(within(prior).getAllByRole('listitem')).toHaveLength(2);
    expect(within(prior).getAllByText('R$ 130,00')).toHaveLength(2);
    expect(screen.queryByText(/nenhuma parcela recebida ainda/)).not.toBeInTheDocument();
  });

  it('dá como perdido e desfaz', async () => {
    mockPostRequest('/loans/loan-ana/write-off', {
      loan: loan({ status: 'WRITTEN_OFF', writtenOffOn: '2026-12-08' }),
    });
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderPage();
    const button = await screen.findByRole('button', { name: 'dar como perdido' });
    mockGetRequest(
      '/loans/loan-ana',
      loanDetail({
        loan: loan({
          status: 'WRITTEN_OFF',
          writtenOffOn: '2026-12-08',
          progress: { ...loan().progress, situation: 'LOST', lossCents: 74_000 },
        }),
      }),
    );
    await user.click(button);
    await waitFor(() => expect(post).toHaveBeenCalledWith('/loans/loan-ana/write-off', {}));
    const summary = await screen.findByRole('region', { name: 'resumo' });
    expect(
      await within(summary).findByRole('heading', { name: /^dado como perdido: R\$\s740,00$/ }),
    ).toBeInTheDocument();

    mockDeleteRequest('/loans/loan-ana/write-off', { loan: loan() });
    const del = vi.spyOn(api, 'delete');
    await user.click(await screen.findByRole('button', { name: 'desfazer a perda' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/loans/loan-ana/write-off'));
  });

  it('com lançamento ligado, explica por que não apaga', async () => {
    mockDeleteRequest(
      '/loans/loan-ana',
      {
        code: 'BUSINESS_RULE_VIOLATION',
        message:
          'Este empréstimo tem lançamentos do extrato ligados. Desligue-os antes, ou dê baixa',
      },
      409,
    );
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'apagar' }));
    await user.click(screen.getByRole('button', { name: 'confirmar: apagar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/tem lançamentos do extrato/);
    expect(screen.getByRole('heading', { name: /Ana/ })).toBeInTheDocument();
  });

  it('a correção abre com o contrato atual, inclusive a frequência', async () => {
    mockGetRequest(
      '/loans/loan-ana',
      loanDetail({ loan: loan({ frequency: 'WEEKLY', contains: 'ANA SOUZA' }) }),
    );
    mockPostRequest('/loans/preview', { returns: loan().returns });
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'corrigir' }));
    const form = await screen.findByRole('form', { name: 'Corrigir empréstimo' });

    expect(within(form).getByLabelText('Paga')).toHaveValue('WEEKLY');
    await waitFor(() => expect(within(form).getByLabelText('Pessoa')).toHaveValue(ANA.id));
    expect(within(form).getByLabelText('Valor da parcela')).toHaveValue('130,00');
    expect(within(form).getByLabelText('Como aparece no extrato (opcional)')).toHaveValue(
      'ANA SOUZA',
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
    });
  });
});
