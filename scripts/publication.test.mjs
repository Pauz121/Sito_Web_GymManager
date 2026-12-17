import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { allRoutes, routes } from './site-layout.mjs';
import { siteFeatures } from './site-config.mjs';
import { renderSitePages, publicFiles } from './public-files.mjs';
import { renderHomeClient, renderHomeEcosystem } from './home-render.mjs';
const root = resolve(import.meta.dirname, '..');
const documents = await renderSitePages(root);

test('Allenami Cliente is published with real screens and never the old FitManager logo', async () => {
  assert.equal(siteFeatures.clientMarketing, true);
  assert.ok(allRoutes.some(route => route.key === 'client'));
  assert.ok(routes.some(route => route.key === 'client'));
  assert.ok(documents.has('app-client/index.html'));
  assert.match(documents.get('app-client/index.html'), /id="ios-client"/);
  const files = await publicFiles(root, documents);
  assert.ok(!files.has('assets/brand/client-logo.webp'));
  assert.ok(files.has('assets/brand/allenami-icon.webp'));
  for (const [path, html] of documents) {
    assert.doesNotMatch(html, /client-logo\.webp|FitManager|screenshots\/ios-trainer-/, path);
    const header = html.match(/<header class="site-header">[\s\S]*?<\/header>/)?.[0];
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
    for (const chrome of [header, footer].filter(Boolean)) assert.doesNotMatch(chrome, /bozza|draft/i);
  }
});

test('Client presentation still depends on the single presentation flag', () => {
  assert.match(renderHomeClient(), /id="ios-client"/);
  assert.match(renderHomeEcosystem({ includeClient: true }), /Allenami Cliente/);
  assert.doesNotMatch(renderHomeEcosystem({ includeClient: false }), /Allenami Cliente|client-logo/);
});

test('public legal metadata, body and cross-links have no provisional presentation', () => {
  for (const key of ['privacy','support','termini','elimina-account']) {
    const html = documents.get(key + '/index.html');
    assert.doesNotMatch(html, /bozza|draft|placeholder|pagina temporanea|ambiente temporaneo|dominio ufficiale|versione definitiva/i);
    assert.match(html, /class="legal-page"/);
    assert.match(html, /Paolino Bottiglieri/);
    assert.match(html, /mailto:Paolinob2@libero.it/);
    assert.match(html, /Ultimo aggiornamento: <time datetime="\d{4}-\d{2}-\d{2}"/);
  }
});

test('Cloudflare uses the existing Worker and established build with a dist-only asset boundary', async () => {
  const config = JSON.parse(await readFile(resolve(root, 'wrangler.jsonc'), 'utf8'));
  assert.equal(config.name, 'gym-manager');
  assert.equal(config.assets.directory, './dist');
  assert.equal(config.assets.html_handling, 'auto-trailing-slash');
  assert.equal(config.assets.not_found_handling, 'none');
  assert.equal(config.build.command, 'node scripts/validate-site.mjs && node scripts/prepare-public.mjs');
  for (const key of ['account_id','vars','secrets','d1_databases','r2_buckets']) assert.equal(config[key], undefined);
  assert.equal(config.main, 'worker/index.mjs');
  assert.equal(config.assets.binding, 'ASSETS');
  assert.deepEqual(config.routes, [{ pattern: 'allenami.net', custom_domain: true }, { pattern: 'www.allenami.net', custom_domain: true }]);
});

test('worker redirects www to the main domain and serves everything else from dist', async () => {
  const { default: worker } = await import('../worker/index.mjs');
  const env = { ASSETS: { fetch: async request => new Response('asset:' + new URL(request.url).pathname) } };
  const www = await worker.fetch(new Request('https://www.allenami.net/privacy/?x=1'), env);
  assert.equal(www.status, 301);
  assert.equal(www.headers.get('location'), 'https://allenami.net/privacy/?x=1');
  for (const host of ['allenami.net', 'gym-manager.paolinob2.workers.dev']) {
    const response = await worker.fetch(new Request(`https://${host}/support/`), env);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'asset:/support/');
  }
});
