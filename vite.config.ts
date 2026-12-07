// `vitest/config` reexporta o defineConfig do Vite com o bloco `test` tipado.
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

const resolvePath = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // Espelha `paths` do tsconfig.app.json — mantenha os dois em sincronia.
    alias: {
      '@app': resolvePath('./src/app'),
      '@features': resolvePath('./src/features'),
      '@shared': resolvePath('./src/shared'),
      '@mocks': resolvePath('./src/__mocks__'),
      '@test': resolvePath('./src/test'),
    },
  },
  server: {
    // Fora da 5173 padrão do Vite, para conviver com outros projetos locais.
    port: 5174,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  test: {
    // happy-dom, não jsdom: o data router do React Router monta um Request na
    // navegação, e o AbortSignal do jsdom não é o que o undici do Node espera.
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
