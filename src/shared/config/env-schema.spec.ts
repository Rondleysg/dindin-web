import { parseEnv } from './env-schema';

describe('parseEnv', () => {
  it('usa a API local como padrão', () => {
    expect(parseEnv({}).VITE_API_URL).toBe('http://localhost:3334/api');
  });

  it('remove a barra do fim', () => {
    expect(parseEnv({ VITE_API_URL: 'https://api.dindin.dev/api/' }).VITE_API_URL).toBe(
      'https://api.dindin.dev/api',
    );
  });

  it('recusa um valor que não é URL', () => {
    expect(() => parseEnv({ VITE_API_URL: 'api' })).toThrow(/VITE_API_URL/);
  });
});
