import { parseEnv, type IEnv } from './env-schema';

/** Única leitura de `import.meta.env` do app. Configuração inválida quebra no carregamento. */
export const env: IEnv = parseEnv(import.meta.env);
