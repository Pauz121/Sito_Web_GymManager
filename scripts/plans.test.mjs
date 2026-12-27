import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSitePages } from './site-pages.mjs';
import worker from '../worker/index.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
test('plans and account stay unpublished until the flag is on', async () => {
  const documents = await renderSitePages(root);
  assert.ok(!documents.has('piani/index.html') && !documents.has('plus/index.html') && !documents.has('account/index.html'));
  assert.doesNotMatch(documents.get('index.html'), /href="(?:piani|plus|account)\//);
});
test('preview: plans are unlisted, noindex and carry no price anywhere a visitor can read', async () => {
  const script = "const {renderSitePages:r}=await import('./scripts/site-pages.mjs');const d=await r('.');console.log(JSON.stringify(['piani/index.html','plus/index.html','account/index.html','index.html','sitemap.xml'].map(p=>d.get(p))))";
  const [plans, plus, account, home, sitemap] = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { cwd: root, encoding: 'utf8', env: { ...process.env, ALLENAMI_ANTEPRIMA: '1' }, maxBuffer: 1e8 }));
  assert.doesNotMatch(home, /href="(?:piani|plus)\//); assert.match(home, /href="account\//); assert.doesNotMatch(sitemap, /piani|\/plus\/|\/account\//);
  for (const html of [plans, plus, account]) { assert.match(html, /noindex/); assert.doesNotMatch(html, /cookie-consent|cloudflareinsights/); }
  const scripts = await Promise.all(['plans', 'plus', 'charts'].map(name => readFile(join(root, `assets/js/${name}.js`), 'utf8')));
  for (const text of [plans, plus, ...scripts]) assert.doesNotMatch(text, /\d+,\d{2}|1829|3049|7929|\b399\b|2999|Fino a 50 clienti/);
  // La regola di sicurezza della pagina blocca gli stili in linea: i grafici li applicano da codice.
  for (const text of scripts) assert.doesNotMatch(text, /style="/);
});
test('trainer plans can go online without selling Plus', async () => {
  const script = "const {renderSitePages:r}=await import('./scripts/site-pages.mjs');const d=await r('.');console.log(JSON.stringify([d.has('piani/index.html'),d.has('plus/index.html'),d.get('account/index.html')]))";
  const render = (preview) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { cwd: root, encoding: 'utf8', env: { ...process.env, ALLENAMI_ANTEPRIMA: preview }, maxBuffer: 1e8 }));
  const [plans, plus, account] = render('trainer');
  assert.ok(plans && !plus); assert.doesNotMatch(account, /data-plus-online/);
  assert.match(render('1')[2], /data-plus-online/);
});
test('browser code holds only a publishable key and leaves the site only for Stripe', async () => {
  const api = await readFile(join(root, 'assets/js/account-api.js'), 'utf8');
  assert.match(api, /sb_publishable_/); assert.doesNotMatch(api, /service_role|sb_secret_|sk_(live|test)_|localStorage/);
});
test('login and plans pages get strict headers, other pages stay as they are', async () => {
  const env = { ASSETS: { fetch: async () => new Response('ok') } };
  const account = await worker.fetch(new Request('https://allenami.net/account/'), env);
  assert.ok((await worker.fetch(new Request('https://allenami.net/plus/'), env)).headers.get('Content-Security-Policy'));
  assert.match(account.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/); assert.equal(account.headers.get('Cache-Control'), 'no-store');
  assert.equal((await worker.fetch(new Request('https://allenami.net/desktop/'), env)).headers.get('Content-Security-Policy'), null);
});
