import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockDeleteRequest, mockGetRequest, mockPostRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';
import { type IApiToken } from './settings-api';

const RAW = 'ddn_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ';

function apiToken(overrides: Partial<IApiToken> = {}): IApiToken {
  return {
    id: 'tok-1',
    name: 'Claude no notebook',
    prefix: 'ddn_abcdef',
    scopes: ['read'],
    createdAt: '2026-12-08T13:00:00.000Z',
    lastUsedAt: null,
    revokedAt: null,
    ...overrides,
  };
}

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/configuracoes' });
}

describe('assistentes (MCP)', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/audit', { events: [] });
    mockGetRequest('/tokens', { tokens: [] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cria uma chave de ler e anotar e mostra o valor uma vez, com o comando do Claude Code', async () => {
    const post = vi.spyOn(api, 'post');
    mockPostRequest(
      '/tokens',
      { token: RAW, apiToken: apiToken({ scopes: ['read', 'annotate'] }) },
      201,
    );
    const user = userEvent.setup();
    renderPage();

    const form = await screen.findByRole('form', { name: 'Nova chave' });
    await user.type(within(form).getByLabelText('Nome da chave'), '  Claude no notebook ');
    await user.click(within(form).getByLabelText(/ler e anotar/));
    mockGetRequest('/tokens', { tokens: [apiToken({ scopes: ['read', 'annotate'] })] });
    await user.click(within(form).getByRole('button', { name: 'criar chave' }));

    expect(post).toHaveBeenCalledWith('/tokens', {
      name: 'Claude no notebook',
      scopes: ['read', 'annotate'],
    });
    const created = await screen.findByRole('status');
    expect(within(created).getByText(RAW)).toBeInTheDocument();
    expect(
      within(created).getByText(
        `claude mcp add --transport http dindin http://localhost:3334/mcp --header "Authorization: Bearer ${RAW}"`,
      ),
    ).toBeInTheDocument();

    await user.click(within(created).getByRole('button', { name: 'pronto' }));
    expect(screen.queryByText(RAW)).not.toBeInTheDocument();
    const list = await screen.findByRole('list', { name: 'Chaves' });
    expect(within(list).getByText('ler e anotar')).toBeInTheDocument();
  });

  it('não cria chave sem nome', async () => {
    renderPage();
    const form = await screen.findByRole('form', { name: 'Nova chave' });
    expect(within(form).getByRole('button', { name: 'criar chave' })).toBeDisabled();
  });

  it('lista as chaves com o último uso e revoga pedindo confirmação', async () => {
    mockGetRequest('/tokens', {
      tokens: [
        apiToken({ lastUsedAt: '2026-12-08T14:30:00.000Z' }),
        apiToken({ id: 'tok-2', name: 'antiga', revokedAt: '2026-12-01T10:00:00.000Z' }),
      ],
    });
    const remove = vi.spyOn(api, 'delete');
    mockDeleteRequest('/tokens/tok-1', {
      apiToken: apiToken({ revokedAt: '2026-12-08T15:00:00.000Z' }),
    });
    const user = userEvent.setup();
    renderPage();

    const list = await screen.findByRole('list', { name: 'Chaves' });
    const [active, old] = within(list).getAllByRole('listitem') as [HTMLElement, HTMLElement];
    expect(active).toHaveTextContent('último uso em');
    expect(within(old).getByText('revogada')).toBeInTheDocument();
    expect(within(old).queryByRole('button')).not.toBeInTheDocument();

    await user.click(within(active).getByRole('button', { name: 'revogar Claude no notebook' }));
    expect(remove).not.toHaveBeenCalled();
    await user.click(
      within(active).getByRole('button', { name: 'confirmar: revogar Claude no notebook' }),
    );
    await act(async () => {
      await vi.waitFor(() => expect(remove).toHaveBeenCalledWith('/tokens/tok-1'));
    });
  });

  it('nos acessos, mostra o que o assistente anotou e com qual chave', async () => {
    mockGetRequest('/audit', {
      events: [
        {
          id: 'e-1',
          type: 'MCP_ANNOTATION',
          at: '2026-12-08T13:00:00.000Z',
          ip: '::1',
          userAgent: null,
          detail: 'Claude: classify_movement 0123',
        },
      ],
    });
    renderPage();

    const list = await screen.findByRole('list', { name: 'Acessos' });
    expect(within(list).getByRole('listitem')).toHaveTextContent(
      'um assistente anotou · Claude: classify_movement 0123',
    );
  });
});
