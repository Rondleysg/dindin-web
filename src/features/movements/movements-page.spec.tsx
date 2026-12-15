import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  mockDeleteRequest,
  mockGetRequest,
  mockPatchRequest,
  mockPostRequest,
  mockPutRequest,
} from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import {
  ACCOUNTS,
  ANA,
  BIA,
  annotation,
  CARD,
  CATEGORIES,
  FOOD,
  MARKET,
  movement,
  movementPage,
  movementSummary,
  SALARY,
  WALLET,
} from '@test/open-finance-fixtures';
import { loan } from '@test/loan-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';
import { toCivilDate } from '@shared/lib/format';

function renderPage(path = '/extrato') {
  return renderWithProviders(routes, { initialEntry: path });
}

type ISpy = { readonly mock: { readonly calls: readonly unknown[][] } };

/** A última leitura do extrato, sem a contagem da fila de revisão (`pageSize: 1`). */
function lastMovementsQuery(get: ISpy) {
  const call = get.mock.calls
    .filter(
      ([path, options]) =>
        path === '/movements' &&
        (options as { searchParams: { pageSize: number } }).searchParams.pageSize !== 1,
    )
    .at(-1);
  return (call?.[1] as { searchParams: Record<string, unknown> } | undefined)?.searchParams;
}

function rowOf(description: string): HTMLElement {
  const row = screen.getByText(description).closest('li');
  if (!row) throw new Error(`sem linha para ${description}`);
  return row;
}

describe('MovementsPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/accounts', { accounts: ACCOUNTS });
    mockGetRequest('/people', { people: [] });
    mockGetRequest('/loans', { loans: [] });
    mockGetRequest('/categories', { categories: CATEGORIES });
    mockGetRequest('/movements/summary', movementSummary());
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('extrato', () => {
    it('mostra o apelido no lugar do nome do banco e grava um novo', async () => {
      mockGetRequest(
        '/movements',
        movementPage([
          movement({
            id: 'mov-ml',
            description: 'MP*MERCADOLIV OSASCO BR',
            label: 'caixa de som',
            installment: { number: 2, total: 9 },
            purchase: { key: 'k-ml', totalInstallments: 9, estimatedTotalCents: -90_000 },
          }),
          movement({ id: 'mov-pizza', description: 'PIZZARIA' }),
        ]),
      );
      mockPutRequest('/movements/mov-pizza/label', {
        label: { scope: 'MOVEMENT', label: 'jantar' },
      });
      const put = vi.spyOn(api, 'put');
      const user = userEvent.setup();

      renderPage();
      await screen.findByText('caixa de som');
      const labeled = rowOf('caixa de som');
      expect(labeled).toHaveTextContent(/MP\*MERCADOLIV OSASCO BR/);
      expect(within(labeled).getByRole('button', { name: /^Apelido de/ })).toHaveTextContent(
        'mudar apelido',
      );

      const pizza = rowOf('PIZZARIA');
      await user.click(within(pizza).getByRole('button', { name: 'Apelido de PIZZARIA' }));
      const form = within(pizza).getByRole('form', { name: 'Apelido' });
      await user.type(within(form).getByLabelText('Apelido'), '  jantar ');
      await user.click(within(form).getByRole('button', { name: 'salvar' }));

      expect(put).toHaveBeenCalledWith('/movements/mov-pizza/label', { label: 'jantar' });
      await waitFor(() => expect(within(pizza).queryByRole('form')).not.toBeInTheDocument());
    });

    it('agrupa por dia e mostra valor, conta, método e parcela', async () => {
      mockGetRequest(
        '/movements',
        movementPage([
          movement({
            date: '2026-12-07',
            time: '23:30',
            description: 'PIZZARIA',
            status: 'PENDING',
            method: 'PIX',
          }),
          movement({ date: '2026-12-05', description: 'SALARIO', amountCents: 850000 }),
          movement({
            date: '2026-12-05',
            accountId: CARD.id,
            description: 'SMART FIT',
            amountCents: -8990,
            method: 'CARD',
            installment: { number: 2, total: 6 },
          }),
        ]),
      );

      renderPage();

      const seventh = await screen.findByRole('region', { name: /7 de dez/ });
      expect(within(seventh).getByText('PIZZARIA')).toBeInTheDocument();
      expect(within(seventh).getByText('pendente')).toBeInTheDocument();
      expect(
        within(seventh).getByText('às 23:30 · GOLD Conta Corrente •••• 2350 · pix'),
      ).toBeInTheDocument();

      const fifth = screen.getByRole('region', { name: /5 de dez/ });
      expect(within(fifth).getByText('+ R$ 8.500,00')).toBeInTheDocument();
      expect(within(fifth).getByText('− R$ 89,90')).toBeInTheDocument();
      expect(
        within(fifth).getByText('UNICLASS BLACK •••• 9437 · cartão · parcela 2/6'),
      ).toBeInTheDocument();
      expect(screen.getByText('mostrando 3 de 3')).toBeInTheDocument();
    });

    it('marca como futura a parcela que o banco já lançou para depois de hoje', async () => {
      mockGetRequest(
        '/movements',
        movementPage([
          movement({ date: '2999-01-10', description: 'PARCELA 5/10', status: 'PENDING' }),
          movement({ date: '2000-01-10', description: 'COMPRA ANTIGA', status: 'PENDING' }),
        ]),
      );

      renderPage();

      await screen.findByText('PARCELA 5/10');
      expect(within(rowOf('PARCELA 5/10')).getByText('futuro')).toBeInTheDocument();
      expect(within(rowOf('PARCELA 5/10')).queryByText('pendente')).not.toBeInTheDocument();
      expect(within(rowOf('COMPRA ANTIGA')).getByText('pendente')).toBeInTheDocument();
    });

    it('filtra pela conta escolhida', async () => {
      mockGetRequest('/movements', movementPage([movement()]));
      const get = vi.spyOn(api, 'get');
      const user = userEvent.setup();

      const { router } = renderPage();
      await screen.findByText('CONDOMINIO EDIFICIO SOLAR');
      await user.click(screen.getByRole('button', { name: 'filtros' }));
      await user.selectOptions(screen.getByLabelText('Conta'), 'UNICLASS BLACK •••• 9437');

      await waitFor(() => expect(lastMovementsQuery(get)).toMatchObject({ accountId: CARD.id }));
      expect(router.state.location.search).toBe(`?conta=${CARD.id}`);
    });

    it('lê os filtros da URL', async () => {
      mockGetRequest('/movements', movementPage([]));
      const get = vi.spyOn(api, 'get');

      renderPage(
        `/extrato?status=PENDING&de=2026-12-01&ate=2026-12-31&classificacao=INCOME&categoria=${SALARY.id}`,
      );

      await screen.findByText('nenhum lançamento com esses filtros.');
      expect(lastMovementsQuery(get)).toEqual({
        status: 'PENDING',
        from: '2026-12-01',
        to: '2026-12-31',
        classification: 'INCOME',
        categoryId: SALARY.id,
        page: 1,
        pageSize: 50,
      });
      await userEvent.setup().click(screen.getByRole('button', { name: 'filtros · 4' }));
      expect(screen.getByLabelText('Situação')).toHaveValue('PENDING');
      expect(screen.getByLabelText('Classificação')).toHaveValue('INCOME');
    });

    it('carrega a próxima página', async () => {
      mockGetRequest(
        '/movements',
        movementPage([movement({ description: 'PRIMEIRA' })], { total: 2, pageSize: 1 }),
      );
      const get = vi.spyOn(api, 'get');
      const user = userEvent.setup();

      renderPage();
      await screen.findByText('PRIMEIRA');
      mockGetRequest(
        '/movements',
        movementPage([movement({ description: 'SEGUNDA', date: '2026-11-30' })], {
          page: 2,
          pageSize: 1,
          total: 2,
        }),
      );
      await user.click(screen.getByRole('button', { name: 'carregar mais' }));

      expect(await screen.findByText('SEGUNDA')).toBeInTheDocument();
      expect(get.mock.calls.filter(([path]) => path === '/movements').at(-1)?.[1]).toMatchObject({
        searchParams: { page: 2 },
      });
      expect(screen.getByText('mostrando 2 de 2')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'carregar mais' })).not.toBeInTheDocument();
    });

    it('sem conta nenhuma, leva às conexões', async () => {
      mockGetRequest('/accounts', { accounts: [] });
      mockGetRequest('/movements', movementPage([]));

      renderPage();

      expect(await screen.findByRole('link', { name: 'conectar o primeiro' })).toHaveAttribute(
        'href',
        '/conexoes',
      );
      expect(screen.queryByText('nenhum lançamento com esses filtros.')).not.toBeInTheDocument();
    });

    it('avisa quando o extrato não carrega', async () => {
      mockGetRequest('/movements', { code: 'INTERNAL_ERROR', message: 'x' }, 500);

      renderPage();

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível carregar o extrato.',
      );
    });
  });

  describe('período e resumo', () => {
    const SUMMARY = movementSummary({
      inCents: 500_000,
      outCents: 52_000,
      count: 9,
      days: [
        { date: '2026-12-01', inCents: 500_000, outCents: 0, count: 1 },
        { date: '2026-12-05', inCents: 0, outCents: 40_000, count: 7 },
        { date: '2026-12-06', inCents: 0, outCents: 12_000, count: 1 },
      ],
    });

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T15:00:00Z') });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('abre no mês atual, com o calendário, os números e o total de cada dia', async () => {
      mockGetRequest('/movements/summary', SUMMARY);
      mockGetRequest('/movements', movementPage([movement({ date: '2026-12-05' })], { total: 3 }));
      const get = vi.spyOn(api, 'get');

      renderPage();

      expect(await screen.findByRole('heading', { name: 'dezembro de 2026' })).toBeInTheDocument();
      await waitFor(() =>
        expect(lastMovementsQuery(get)).toMatchObject({ from: '2026-12-01', to: '2026-12-31' }),
      );
      const calendar = await screen.findByRole('region', { name: 'dia a dia' });
      expect(
        within(calendar).getByRole('heading', {
          name: /^o dia mais caro foi 05\/12: R\$\s400,00$/,
        }),
      ).toBeInTheDocument();
      expect(within(calendar).getAllByRole('button', { pressed: false })).toHaveLength(31);

      await waitFor(() =>
        expect(screen.getByRole('region', { name: 'entradas' })).toHaveTextContent(
          /R\$\s5\.000,00/,
        ),
      );
      expect(screen.getByRole('region', { name: 'saldo' })).toHaveTextContent('sobrou');
      const fifth = screen.getByRole('region', { name: /5 de dez/ });
      expect(within(fifth).getByText(/^saiu/)).toHaveTextContent(/saiu R\$\s400,00/);
    });

    it('as setas trocam o mês, e a da frente para no mês atual sem lançamento à frente', async () => {
      mockGetRequest('/movements/summary', movementSummary());
      mockGetRequest('/movements', movementPage([]));
      const get = vi.spyOn(api, 'get');
      const user = userEvent.setup();

      const { router } = renderPage();
      expect(await screen.findByRole('button', { name: 'próximo mês' })).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'mês anterior' }));

      expect(router.state.location.search).toBe('?mes=2026-11');
      expect(await screen.findByRole('heading', { name: 'novembro de 2026' })).toBeInTheDocument();
      await waitFor(() =>
        expect(lastMovementsQuery(get)).toMatchObject({ from: '2026-11-01', to: '2026-11-30' }),
      );
      expect(screen.getByRole('button', { name: 'próximo mês' })).toBeEnabled();
    });

    it('clicar num dia filtra a lista por ele, e clicar de novo volta ao mês', async () => {
      mockGetRequest('/movements/summary', SUMMARY);
      mockGetRequest('/movements', movementPage([movement({ date: '2026-12-05' })]));
      const get = vi.spyOn(api, 'get');
      const user = userEvent.setup();

      const { router } = renderPage();
      const calendar = await screen.findByRole('region', { name: 'dia a dia' });
      await user.click(within(calendar).getByRole('button', { name: /^sáb\., 5 de dez/ }));

      expect(router.state.location.search).toBe('?dia=2026-12-05');
      await waitFor(() =>
        expect(lastMovementsQuery(get)).toMatchObject({ from: '2026-12-05', to: '2026-12-05' }),
      );
      expect(
        await within(calendar).findByRole('heading', {
          name: /^05\/12: saiu R\$\s400,00 em 7 lançamentos$/,
        }),
      ).toBeInTheDocument();

      await user.click(within(calendar).getByRole('button', { pressed: true }));
      expect(router.state.location.search).toBe('');
    });

    it('"todo o histórico" tira as datas, e "voltar ao mês" volta', async () => {
      mockGetRequest('/movements', movementPage([]));
      const get = vi.spyOn(api, 'get');
      const user = userEvent.setup();

      const { router } = renderPage('/extrato?mes=2026-10');
      await user.click(await screen.findByRole('button', { name: 'todo o histórico' }));

      expect(router.state.location.search).toBe('?tudo=1');
      await waitFor(() => expect(lastMovementsQuery(get)).not.toHaveProperty('from'));
      expect(screen.queryByRole('region', { name: 'dia a dia' })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'voltar ao mês' }));
      expect(router.state.location.search).toBe('');
    });

    it('"revisar agora" liga a fila de revisão', async () => {
      mockGetRequest('/movements', movementPage([movement()], { total: 4 }));
      const user = userEvent.setup();

      const { router } = renderPage();
      await user.click(await screen.findByRole('button', { name: 'revisar agora' }));

      expect(router.state.location.search).toBe('?revisar=1');
    });
  });

  describe('busca e filtros', () => {
    it('a busca espera a pessoa parar de digitar e vai para a URL', async () => {
      mockGetRequest('/movements', movementPage([movement()]));
      const get = vi.spyOn(api, 'get');
      const user = userEvent.setup();

      const { router } = renderPage();
      await screen.findByText('CONDOMINIO EDIFICIO SOLAR');
      await user.type(screen.getByRole('searchbox', { name: 'Buscar' }), 'pizza');

      await waitFor(() => expect(lastMovementsQuery(get)).toMatchObject({ q: 'pizza' }));
      expect(router.state.location.search).toBe('?busca=pizza');
      // Uma chamada só com o texto inteiro, não uma por letra.
      expect(
        get.mock.calls.filter(
          ([path, options]) =>
            path === '/movements' &&
            (options as { searchParams: { q?: string } }).searchParams.q !== undefined,
        ),
      ).toHaveLength(1);
    });

    it('cada filtro ligado vira uma etiqueta que o desliga, e "limpar tudo" tira todos', async () => {
      mockGetRequest('/movements', movementPage([]));
      const user = userEvent.setup();

      const { router } = renderPage(
        `/extrato?conta=${CARD.id}&categoria=none&de=2026-11-01&ate=2026-11-15&busca=pizza`,
      );
      const chips = await screen.findByRole('list', { name: 'filtros ligados' });
      expect(await within(chips).findByText('UNICLASS BLACK •••• 9437')).toBeInTheDocument();
      expect(within(chips).getByText('sem categoria')).toBeInTheDocument();
      expect(within(chips).getByText('de 01/11 a 15/11')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'filtros · 3' })).toBeInTheDocument();
      expect(screen.getByRole('searchbox', { name: 'Buscar' })).toHaveValue('pizza');

      await user.click(screen.getByRole('button', { name: 'tirar o filtro sem categoria' }));
      expect(router.state.location.search).not.toContain('categoria');

      await user.click(screen.getByRole('button', { name: 'limpar tudo' }));
      expect(router.state.location.search).toBe('?busca=pizza');
      await waitFor(() =>
        expect(screen.queryByRole('list', { name: 'filtros ligados' })).not.toBeInTheDocument(),
      );
    });

    it('o painel de filtros fecha no Esc e no clique fora', async () => {
      mockGetRequest('/movements', movementPage([movement()]));
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('button', { name: 'filtros' }));
      expect(screen.getByRole('form', { name: 'Filtros do extrato' })).toBeInTheDocument();
      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('form', { name: 'Filtros do extrato' })).not.toBeInTheDocument(),
      );

      await user.click(screen.getByRole('button', { name: 'filtros' }));
      await user.click(screen.getByText('CONDOMINIO EDIFICIO SOLAR'));
      await waitFor(() =>
        expect(screen.queryByRole('form', { name: 'Filtros do extrato' })).not.toBeInTheDocument(),
      );
    });

    it('a linha diz a direção: entrada, saída ou entre as minhas contas', async () => {
      mockGetRequest(
        '/movements',
        movementPage([
          movement({ description: 'SALARIO', amountCents: 850000 }),
          movement({ description: 'PADARIA', amountCents: -1200, status: 'PENDING' }),
          movement({
            description: 'PAGAMENTO FATURA',
            amountCents: -50000,
            annotation: annotation({ classification: 'CARD_BILL_PAYMENT' }),
          }),
        ]),
      );

      renderPage();
      await screen.findByText('SALARIO');

      const direction = (description: string) =>
        rowOf(description).querySelector('[data-direction]')?.getAttribute('data-direction');
      expect(direction('SALARIO')).toBe('in');
      expect(direction('PADARIA')).toBe('out');
      expect(direction('PAGAMENTO FATURA')).toBe('neutral');
      expect(within(rowOf('PADARIA')).getByText('pendente')).toHaveAttribute(
        'data-status',
        'attention',
      );
    });
  });

  describe('classificação', () => {
    it('mostra a classificação, a categoria e o que pede revisão', async () => {
      mockGetRequest(
        '/movements',
        movementPage([
          movement({
            description: 'PADARIA',
            annotation: annotation({ categoryId: FOOD.id, categorySource: 'RULE' }),
          }),
          movement({
            description: 'PIX RECEBIDO',
            amountCents: 5000,
            annotation: annotation({ classification: 'UNCLASSIFIED', needsReview: true }),
          }),
          movement({
            description: 'TRANSFERENCIA',
            annotation: annotation({
              classification: 'OWN_TRANSFER',
              classificationSource: 'DETECTION',
              needsReview: true,
            }),
          }),
        ]),
      );

      renderPage();

      await screen.findByText('PADARIA');
      expect(within(rowOf('PADARIA')).getByText('gasto')).toBeInTheDocument();
      expect(within(rowOf('PADARIA')).getByText('Alimentação')).toBeInTheDocument();
      expect(within(rowOf('PIX RECEBIDO')).getByText('a classificar')).toBeInTheDocument();
      expect(within(rowOf('PIX RECEBIDO')).getByText('sem categoria')).toBeInTheDocument();
      expect(within(rowOf('TRANSFERENCIA')).getByText('transferência minha')).toBeInTheDocument();
      expect(within(rowOf('TRANSFERENCIA')).getByText('a revisar')).toBeInTheDocument();
    });

    it('corrige a categoria pelo editor', async () => {
      const target = movement({ description: 'MERCADINHO' });
      mockGetRequest('/movements', movementPage([target]));
      mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
      const patch = vi.spyOn(api, 'patch');
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('button', { name: 'Classificar MERCADINHO' }));
      const editor = screen.getByRole('form', { name: 'Classificar MERCADINHO' });
      expect(within(editor).getByLabelText('Classificação')).toHaveValue('AUTO');
      await user.selectOptions(within(editor).getByLabelText('Categoria'), 'Mercado');
      await user.click(within(editor).getByRole('button', { name: 'salvar' }));

      expect(patch).toHaveBeenCalledWith(`/movements/${target.id}/annotation`, {
        classification: 'AUTO',
        categoryId: MARKET.id,
      });
      await waitFor(() =>
        expect(
          screen.queryByRole('form', { name: 'Classificar MERCADINHO' }),
        ).not.toBeInTheDocument(),
      );
    });

    it('cria a regra "sempre que" com o trecho sugerido', async () => {
      const target = movement({ description: 'PADARIA DO ZE 0001' });
      mockGetRequest('/movements', movementPage([target]));
      mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
      const patch = vi.spyOn(api, 'patch');
      const user = userEvent.setup();

      renderPage();
      await user.click(
        await screen.findByRole('button', { name: 'Classificar PADARIA DO ZE 0001' }),
      );
      const editor = screen.getByRole('form', { name: 'Classificar PADARIA DO ZE 0001' });
      await user.selectOptions(within(editor).getByLabelText('Categoria'), 'Alimentação');
      await user.click(within(editor).getByRole('checkbox'));
      expect(within(editor).getByLabelText('Contém')).toHaveValue('PADARIA DO ZE');
      await user.click(within(editor).getByRole('button', { name: 'salvar' }));

      expect(patch).toHaveBeenCalledWith(`/movements/${target.id}/annotation`, {
        classification: 'AUTO',
        categoryId: FOOD.id,
        rule: { field: 'DESCRIPTION', contains: 'PADARIA DO ZE' },
      });
    });

    it('regra sem classificação nem categoria não sai', async () => {
      mockGetRequest('/movements', movementPage([movement({ description: 'PADARIA' })]));
      const patch = vi.spyOn(api, 'patch');
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('button', { name: 'Classificar PADARIA' }));
      await user.click(screen.getByRole('checkbox', { name: /sempre que uma saída/ }));
      await user.click(screen.getByRole('button', { name: 'salvar' }));

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Para criar a regra, escolha a classificação ou a categoria.',
      );
      expect(patch).not.toHaveBeenCalled();
    });

    it('mostra o motivo quando a API recusa', async () => {
      const target = movement({ description: 'PADARIA' });
      mockGetRequest('/movements', movementPage([target]));
      mockPatchRequest(
        `/movements/${target.id}/annotation`,
        {
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos',
          details: [{ field: 'rule.contains', message: 'Use pelo menos 3 letras' }],
        },
        422,
      );
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('button', { name: 'Classificar PADARIA' }));
      const editor = screen.getByRole('form', { name: 'Classificar PADARIA' });
      await user.selectOptions(within(editor).getByLabelText('Categoria'), 'Alimentação');
      await user.click(within(editor).getByRole('button', { name: 'salvar' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Use pelo menos 3 letras');
      expect(screen.getByRole('form', { name: 'Classificar PADARIA' })).toBeInTheDocument();
    });

    it('a entrada a classificar pede uma escolha, e salvar a confirma', async () => {
      const target = movement({
        description: 'PIX RECEBIDO',
        amountCents: 5000,
        annotation: annotation({ classification: 'UNCLASSIFIED', needsReview: true }),
      });
      mockGetRequest('/movements', movementPage([target]));
      mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
      const patch = vi.spyOn(api, 'patch');
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('button', { name: 'Classificar PIX RECEBIDO' }));
      const editor = screen.getByRole('form', { name: 'Classificar PIX RECEBIDO' });
      expect(within(editor).getByLabelText('Classificação')).toHaveValue('');
      await user.selectOptions(within(editor).getByLabelText('Classificação'), 'receita');
      await user.click(within(editor).getByRole('button', { name: 'salvar' }));

      expect(patch).toHaveBeenCalledWith(`/movements/${target.id}/annotation`, {
        classification: 'INCOME',
        categoryId: 'AUTO',
      });
    });

    describe('empréstimo', () => {
      const OTHER = loan({ id: 'loan-bia', personName: 'Bia', personId: 'p-bia' });

      it('confirmar a parcela reconhecida confirma também o empréstimo', async () => {
        const target = movement({
          description: 'PIX ANA',
          amountCents: 13000,
          annotation: annotation({
            classification: 'LOAN_REPAYMENT',
            classificationSource: 'DETECTION',
            loanId: 'loan-ana',
            loanSource: 'DETECTION',
            needsReview: true,
          }),
        });
        mockGetRequest('/movements', movementPage([target]));
        mockGetRequest('/loans', { loans: [loan(), OTHER] });
        mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
        const patch = vi.spyOn(api, 'patch');
        const user = userEvent.setup();

        renderPage();
        await user.click(await screen.findByRole('button', { name: 'Classificar PIX ANA' }));
        const editor = screen.getByRole('form', { name: 'Classificar PIX ANA' });
        const choice = await within(editor).findByLabelText('Qual empréstimo');
        expect(choice).toHaveValue('loan-ana');
        expect(
          within(editor).queryByRole('option', { name: 'empréstimo que fiz' }),
        ).not.toBeInTheDocument();
        await user.click(within(editor).getByRole('button', { name: 'salvar' }));

        expect(patch).toHaveBeenCalledWith(
          `/movements/${target.id}/annotation`,
          expect.objectContaining({ classification: 'LOAN_REPAYMENT', loanId: 'loan-ana' }),
        );
      });

      it('troca o empréstimo, e voltar ao automático desfaz a escolha', async () => {
        const target = movement({
          description: 'PIX ANA',
          amountCents: 13000,
          annotation: annotation({
            classification: 'LOAN_REPAYMENT',
            classificationSource: 'MANUAL',
            loanId: 'loan-bia',
            loanSource: 'MANUAL',
          }),
        });
        mockGetRequest('/movements', movementPage([target]));
        mockGetRequest('/loans', { loans: [loan(), OTHER] });
        mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
        const patch = vi.spyOn(api, 'patch');
        const user = userEvent.setup();

        renderPage();
        await user.click(await screen.findByRole('button', { name: 'Classificar PIX ANA' }));
        const editor = screen.getByRole('form', { name: 'Classificar PIX ANA' });
        const choice = await within(editor).findByLabelText('Qual empréstimo');
        expect(choice).toHaveValue('loan-bia');
        await user.selectOptions(choice, 'automático');
        await user.click(within(editor).getByRole('button', { name: 'salvar' }));

        expect(patch).toHaveBeenCalledWith(
          `/movements/${target.id}/annotation`,
          expect.objectContaining({ loanId: 'AUTO' }),
        );
      });

      it('numa saída, oferece "empréstimo que fiz" e não a parcela', async () => {
        const target = movement({ description: 'PIX PARA ANA', amountCents: -100000 });
        mockGetRequest('/movements', movementPage([target]));
        mockGetRequest('/loans', { loans: [loan()] });
        mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
        const patch = vi.spyOn(api, 'patch');
        const user = userEvent.setup();

        renderPage();
        await user.click(await screen.findByRole('button', { name: 'Classificar PIX PARA ANA' }));
        const editor = screen.getByRole('form', { name: 'Classificar PIX PARA ANA' });
        expect(
          within(editor).queryByRole('option', { name: 'parcela de empréstimo' }),
        ).not.toBeInTheDocument();
        await user.selectOptions(
          within(editor).getByLabelText('Classificação'),
          'empréstimo que fiz',
        );
        await user.selectOptions(
          await within(editor).findByLabelText('Qual empréstimo'),
          'loan-ana',
        );
        await user.click(within(editor).getByRole('button', { name: 'salvar' }));

        expect(patch).toHaveBeenCalledWith(
          `/movements/${target.id}/annotation`,
          expect.objectContaining({ classification: 'LOAN_DISBURSEMENT', loanId: 'loan-ana' }),
        );
      });

      it('esconde o empréstimo quitado da lista', async () => {
        const paidOff = loan({
          id: 'loan-quitado',
          personName: 'Caio',
          progress: { ...loan().progress, situation: 'PAID_OFF' },
        });
        const target = movement({
          description: 'PIX ANA',
          amountCents: 13000,
          annotation: annotation({ classification: 'LOAN_REPAYMENT', needsReview: true }),
        });
        mockGetRequest('/movements', movementPage([target]));
        mockGetRequest('/loans', { loans: [loan(), paidOff] });
        const user = userEvent.setup();

        renderPage();
        await user.click(await screen.findByRole('button', { name: 'Classificar PIX ANA' }));
        const editor = screen.getByRole('form', { name: 'Classificar PIX ANA' });
        const choice = await within(editor).findByLabelText('Qual empréstimo');
        await waitFor(() =>
          expect(
            within(choice)
              .getAllByRole('option')
              .map((o) => o.getAttribute('value')),
          ).toContain('loan-ana'),
        );
        expect(
          within(choice)
            .getAllByRole('option')
            .map((o) => o.getAttribute('value')),
        ).not.toContain('loan-quitado');
      });

      it('divide um Pix entre empréstimos e uma pessoa, e a sobra fica de receita', async () => {
        const BIA_LOAN = loan({ id: 'loan-bia', personName: 'Bia', personId: 'p-bia' });
        const target = movement({
          description: 'PIX JOAO',
          amountCents: 30000,
          annotation: annotation({ classification: 'UNCLASSIFIED', needsReview: true }),
        });
        mockGetRequest('/movements', movementPage([target]));
        mockGetRequest('/loans', { loans: [loan(), BIA_LOAN] });
        mockGetRequest('/people', { people: [ANA, BIA] });
        mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
        const patch = vi.spyOn(api, 'patch');
        const user = userEvent.setup();

        renderPage();
        await user.click(await screen.findByRole('button', { name: 'Classificar PIX JOAO' }));
        const editor = screen.getByRole('form', { name: 'Classificar PIX JOAO' });
        await user.selectOptions(
          within(editor).getByLabelText('Classificação'),
          'dividido entre pessoas',
        );
        expect(within(editor).queryByText(/fazer igual/)).not.toBeInTheDocument();

        // O empréstimo sugere a parcela em aberto.
        const first = await within(editor).findByLabelText('Parte 1');
        await waitFor(() => expect(within(first).getAllByRole('option').length).toBeGreaterThan(2));
        await user.selectOptions(first, 'loan:loan-ana');
        expect(within(editor).getByLabelText('Valor da parte 1')).toHaveValue('130,00');

        await user.click(within(editor).getByRole('button', { name: 'outra parte' }));
        await user.selectOptions(within(editor).getByLabelText('Parte 2'), 'loan:loan-bia');
        await user.clear(within(editor).getByLabelText('Valor da parte 2'));
        await user.type(within(editor).getByLabelText('Valor da parte 2'), '100');

        await user.click(within(editor).getByRole('button', { name: 'outra parte' }));
        await user.selectOptions(within(editor).getByLabelText('Parte 3'), 'person:p-bia');
        await user.clear(within(editor).getByLabelText('Valor da parte 3'));
        await user.type(within(editor).getByLabelText('Valor da parte 3'), '50');
        expect(within(editor).getByRole('status')).toHaveTextContent(/sobram R\$\s20,00/);

        await user.click(within(editor).getByRole('button', { name: 'salvar' }));
        expect(patch).toHaveBeenCalledWith(`/movements/${target.id}/annotation`, {
          allocations: [
            { kind: 'LOAN', loanId: 'loan-ana', amountCents: 13000 },
            { kind: 'LOAN', loanId: 'loan-bia', amountCents: 10000 },
            { kind: 'PERSON', personId: 'p-bia', amountCents: 5000 },
          ],
          categoryId: 'AUTO',
        });
      });

      it('mostra para onde foram as partes de um Pix dividido', async () => {
        const target = movement({
          description: 'PIX JOAO',
          amountCents: 30000,
          annotation: annotation({ classification: 'COLLECTION', classificationSource: 'MANUAL' }),
          allocations: [
            { kind: 'LOAN', loanId: 'loan-ana', amountCents: 13000 },
            { kind: 'LOAN', loanId: 'loan-bia', amountCents: 10000 },
            { kind: 'PERSON', personId: 'p-bia', amountCents: 5000 },
          ],
        });
        mockGetRequest('/movements', movementPage([target]));
        mockGetRequest('/people', { people: [ANA, BIA] });

        renderPage();
        expect(await screen.findByText('para Bia e 2 empréstimos')).toBeInTheDocument();
      });

      it('recusa partes que passam do Pix e põe a sobra na última parte', async () => {
        const target = movement({
          description: 'PIX JOAO',
          amountCents: 10000,
          annotation: annotation({ classification: 'UNCLASSIFIED', needsReview: true }),
        });
        mockGetRequest('/movements', movementPage([target]));
        mockGetRequest('/loans', { loans: [loan()] });
        mockGetRequest('/people', { people: [ANA] });
        mockPatchRequest(`/movements/${target.id}/annotation`, { movement: target, rule: null });
        const patch = vi.spyOn(api, 'patch');
        const user = userEvent.setup();

        renderPage();
        await user.click(await screen.findByRole('button', { name: 'Classificar PIX JOAO' }));
        const editor = screen.getByRole('form', { name: 'Classificar PIX JOAO' });
        await user.selectOptions(
          within(editor).getByLabelText('Classificação'),
          'dividido entre pessoas',
        );
        const first = await within(editor).findByLabelText('Parte 1');
        await waitFor(() => expect(within(first).getAllByRole('option').length).toBeGreaterThan(1));
        await user.selectOptions(first, `person:${ANA.id}`);
        await user.type(within(editor).getByLabelText('Valor da parte 1'), '150');
        await user.click(within(editor).getByRole('button', { name: 'salvar' }));
        expect(await within(editor).findByRole('alert')).toHaveTextContent(
          /passam do valor recebido/,
        );
        expect(patch).not.toHaveBeenCalled();

        await user.clear(within(editor).getByLabelText('Valor da parte 1'));
        await user.type(within(editor).getByLabelText('Valor da parte 1'), '60');
        await user.click(
          within(editor).getByRole('button', { name: 'pôr a sobra na última parte' }),
        );
        expect(within(editor).getByLabelText('Valor da parte 1')).toHaveValue('100,00');
      });

      it('lança em dinheiro a parcela de um empréstimo', async () => {
        mockGetRequest('/accounts', { accounts: [...ACCOUNTS, WALLET] });
        mockGetRequest('/movements', movementPage([movement()]));
        mockGetRequest('/loans', { loans: [loan()] });
        mockGetRequest('/people', { people: [ANA] });
        mockPostRequest('/movements', { movement: movement({ isManual: true }) }, 201);
        const post = vi.spyOn(api, 'post');
        const user = userEvent.setup();

        renderPage();
        await user.click(await screen.findByRole('button', { name: 'novo lançamento' }));
        const form = screen.getByRole('form', { name: 'Novo lançamento manual' });
        await user.selectOptions(within(form).getByLabelText('Tipo'), 'entrada');
        await user.type(within(form).getByLabelText('Valor'), '130,00');
        await user.type(within(form).getByLabelText('Descrição'), 'Parcela da Ana');
        await user.selectOptions(
          await within(form).findByLabelText('Parcela de empréstimo'),
          'loan-ana',
        );
        expect(within(form).queryByLabelText('Quem pagou')).not.toBeInTheDocument();
        await user.click(within(form).getByRole('button', { name: 'lançar' }));

        await waitFor(() =>
          expect(post).toHaveBeenCalledWith(
            '/movements',
            expect.objectContaining({ amountCents: 13000, loanId: 'loan-ana' }),
          ),
        );
        expect(post).not.toHaveBeenCalledWith(
          '/movements',
          expect.objectContaining({ personId: expect.anything() }),
        );
      });
    });

    it('a fila "a revisar" mostra a contagem e filtra', async () => {
      mockGetRequest('/movements', movementPage([movement()], { total: 7 }));
      const get = vi.spyOn(api, 'get');
      const user = userEvent.setup();

      const { router } = renderPage();
      await user.click(await screen.findByRole('button', { name: 'a revisar · 7' }));

      expect(router.state.location.search).toBe('?revisar=1');
      await waitFor(() => expect(lastMovementsQuery(get)).toMatchObject({ review: true }));
      expect(screen.getByRole('button', { name: 'a revisar · 7' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('a fila vazia diz que está tudo em dia', async () => {
      mockGetRequest('/movements', movementPage([]));

      renderPage('/extrato?revisar=1');

      expect(await screen.findByText('nada a revisar. tudo em dia.')).toBeInTheDocument();
    });

    it('classifica em lote', async () => {
      const a = movement({ description: 'UM' });
      const b = movement({ description: 'DOIS' });
      mockGetRequest('/movements', movementPage([a, b, movement({ description: 'TRES' })]));
      mockPatchRequest('/movements/annotations', { updated: 2 });
      const patch = vi.spyOn(api, 'patch');
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('checkbox', { name: 'Selecionar UM' }));
      await user.click(screen.getByRole('checkbox', { name: 'Selecionar DOIS' }));
      const bar = screen.getByRole('region', { name: 'Classificar selecionados' });
      expect(within(bar).getByText('2 selecionados')).toBeInTheDocument();
      expect(within(bar).getByRole('button', { name: 'aplicar' })).toBeDisabled();
      await user.selectOptions(within(bar).getByLabelText('Classificação'), 'ignorado');
      await user.click(within(bar).getByRole('button', { name: 'aplicar' }));

      expect(patch).toHaveBeenCalledWith('/movements/annotations', {
        ids: [a.id, b.id],
        classification: 'IGNORED',
      });
      await waitFor(() =>
        expect(
          screen.queryByRole('region', { name: 'Classificar selecionados' }),
        ).not.toBeInTheDocument(),
      );
    });

    it('devolve ao automático em lote', async () => {
      const a = movement({ description: 'UM' });
      mockGetRequest('/movements', movementPage([a]));
      mockPatchRequest('/movements/annotations', { updated: 1 });
      const patch = vi.spyOn(api, 'patch');
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('checkbox', { name: 'Selecionar UM' }));
      const bar = screen.getByRole('region', { name: 'Classificar selecionados' });
      await user.selectOptions(within(bar).getByLabelText('Classificação'), 'automático');
      await user.selectOptions(within(bar).getByLabelText('Categoria'), 'automático');
      await user.click(within(bar).getByRole('button', { name: 'aplicar' }));

      expect(patch).toHaveBeenCalledWith('/movements/annotations', {
        ids: [a.id],
        classification: 'AUTO',
        categoryId: 'AUTO',
      });
    });

    it('seleciona todos os visíveis de uma vez', async () => {
      mockGetRequest('/movements', movementPage([movement(), movement(), movement()]));
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('checkbox', { name: 'selecionar os 3 visíveis' }));

      expect(screen.getByText('3 selecionados')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'limpar seleção' }));
      expect(screen.queryByText('3 selecionados')).not.toBeInTheDocument();
    });
  });

  describe('lançamento manual', () => {
    it('sem conta manual, aponta onde criar uma', async () => {
      mockGetRequest('/movements', movementPage([movement()]));

      renderPage();

      expect(await screen.findByRole('link', { name: 'crie uma conta manual' })).toHaveAttribute(
        'href',
        '/conexoes',
      );
      expect(screen.queryByRole('button', { name: 'novo lançamento' })).not.toBeInTheDocument();
    });

    it('lança uma saída na conta manual', async () => {
      mockGetRequest('/accounts', { accounts: [...ACCOUNTS, WALLET] });
      mockGetRequest('/movements', movementPage([movement()]));
      mockPostRequest('/movements', { movement: movement({ isManual: true }) }, 201);
      const post = vi.spyOn(api, 'post');
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('button', { name: 'novo lançamento' }));
      const form = screen.getByRole('form', { name: 'Novo lançamento manual' });
      await user.type(within(form).getByLabelText('Valor'), '12,50');
      await user.type(within(form).getByLabelText('Descrição'), 'Pastel na feira');
      await user.selectOptions(within(form).getByLabelText('Categoria'), 'Alimentação');
      await user.click(within(form).getByRole('button', { name: 'lançar' }));

      expect(post).toHaveBeenCalledWith('/movements', {
        accountId: WALLET.id,
        date: toCivilDate(),
        amountCents: -1250,
        description: 'Pastel na feira',
        categoryId: FOOD.id,
      });
      await waitFor(() =>
        expect(
          screen.queryByRole('form', { name: 'Novo lançamento manual' }),
        ).not.toBeInTheDocument(),
      );
    });

    it('lança um recebimento em dinheiro de uma pessoa', async () => {
      mockGetRequest('/accounts', { accounts: [WALLET] });
      mockGetRequest('/people', { people: [ANA] });
      mockGetRequest('/movements', movementPage([]));
      mockPostRequest('/movements', { movement: movement({ isManual: true }) }, 201);
      const post = vi.spyOn(api, 'post');
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('button', { name: 'novo lançamento' }));
      const form = screen.getByRole('form', { name: 'Novo lançamento manual' });
      expect(within(form).queryByLabelText('Quem pagou')).not.toBeInTheDocument();
      await user.selectOptions(within(form).getByLabelText('Tipo'), 'entrada');
      await user.type(within(form).getByLabelText('Valor'), '40,00');
      await user.type(within(form).getByLabelText('Descrição'), 'Ana em dinheiro');
      await user.selectOptions(within(form).getByLabelText('Quem pagou'), 'Ana');
      await user.click(within(form).getByRole('button', { name: 'lançar' }));

      expect(post).toHaveBeenCalledWith('/movements', {
        accountId: WALLET.id,
        date: toCivilDate(),
        amountCents: 4000,
        description: 'Ana em dinheiro',
        personId: ANA.id,
      });
    });

    it('recusa valor que não é valor', async () => {
      mockGetRequest('/accounts', { accounts: [WALLET] });
      mockGetRequest('/movements', movementPage([]));
      const post = vi.spyOn(api, 'post');
      const user = userEvent.setup();

      renderPage();
      await user.click(await screen.findByRole('button', { name: 'novo lançamento' }));
      await user.type(screen.getByLabelText('Valor'), 'doze');
      await user.type(screen.getByLabelText('Descrição'), 'Café');
      await user.click(screen.getByRole('button', { name: 'lançar' }));

      expect(await screen.findByText('Use um valor como 12,50')).toBeInTheDocument();
      expect(post.mock.calls.filter(([path]) => path === '/movements')).toHaveLength(0);
    });

    it('apaga um lançamento manual pelo editor', async () => {
      const typed = movement({ description: 'Pastel', accountId: WALLET.id, isManual: true });
      mockGetRequest('/accounts', { accounts: [WALLET] });
      mockGetRequest('/movements', movementPage([typed]));
      mockDeleteRequest(`/movements/${typed.id}`);
      const remove = vi.spyOn(api, 'delete');
      const user = userEvent.setup();

      renderPage();
      await screen.findByText('Pastel');
      expect(within(rowOf('Pastel')).getByText('manual')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Classificar Pastel' }));
      await user.click(screen.getByRole('button', { name: 'apagar lançamento' }));

      await waitFor(() => expect(remove).toHaveBeenCalledWith(`/movements/${typed.id}`));
    });
  });
});
