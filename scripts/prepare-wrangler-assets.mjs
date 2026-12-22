import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const cfAssets = resolve('.cloudflare/output/v1/workers/default/assets');
const distClient = resolve('dist/client');
const cfOutput = resolve('.cloudflare/output');

if (existsSync(cfAssets)) {
  rmSync(distClient, { recursive: true, force: true });
  mkdirSync(distClient, { recursive: true });
  cpSync(cfAssets, distClient, { recursive: true });
  // Remove .cloudflare/output so `npx wrangler deploy` deploys using wrangler.jsonc cleanly
  rmSync(cfOutput, { recursive: true, force: true });
  console.log('Synced static assets to dist/client for Wrangler deployment.');
}
