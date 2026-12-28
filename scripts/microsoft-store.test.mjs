import test from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSitePages } from './site-pages.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const page = async id => (await renderSitePages(root, id)).get('download/index.html');

test('without a Store id the Windows installer stays as it is', async () => {
  const html = await page(null);
  assert.match(html, /data-download-link/); assert.doesNotMatch(html, /apps\.microsoft\.com/);
});
test('with a Store id Windows opens the Microsoft Store and Mac keeps its DMG', async () => {
  const html = await page('9NABCDEFGH12');
  assert.match(html, /href="https:\/\/apps\.microsoft\.com\/detail\/9NABCDEFGH12\?hl=it-it&amp;gl=IT"/);
  assert.doesNotMatch(html, /data-download-link|Authenticode|file setup/); assert.match(html, /data-mac-download-link/);
});
test('home names the Store instead of one version number', async () => {
  const home = async id => (await renderSitePages(root, id)).get('index.html');
  assert.match(await home(null), /data-release-version/);
  const store = await home('9NABCDEFGH12');
  assert.doesNotMatch(store, /data-release-version/); assert.match(store, /Su Windows dal Microsoft Store/);
});
test('a malformed Store id stops the build', async () => { await assert.rejects(page('javascript:x'), /non valido/); });
