import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'dig-and-dash',
    compatibilityDate: '2026-04-01',
    entrypoint: 'worker/index.ts',
    observability: {
      enabled: true,
    },
    assets: {
      notFoundHandling: 'single-page-application',
    },
    env: {
      GROQ_API_KEY: bindings.secret(),
      GROQ_MODEL: bindings.text('qwen/qwen3.8-27b'),
      GROQ_BACKUP_MODEL: bindings.text('openai/gpt-oss-20b'),
      ASSETS: bindings.assets(),
    },
  },
});
