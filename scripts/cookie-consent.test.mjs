import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages, renderSitePages } from './public-files.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const documents = await renderSitePages(root);
const source = await readFile(join(root, 'assets/js/cookie-consent.js'), 'utf8');

test('no page loads statistics by itself: only the consent script can', () => {
  for (const [path, html] of documents) assert.doesNotMatch(html, /cloudflareinsights|data-cf-beacon/, path);
});
test('every real page has the consent script and a way to change the choice', () => {
  for (const page of pages.filter(path => /class="site-footer"/.test(documents.get(path)))) {
    assert.match(documents.get(page), /assets\/js\/cookie-consent\.js/, page);
    assert.match(documents.get(page), /data-cookie-settings/, page);
  }
});
test('accept and refuse carry the same visual weight, and closing means refusing', () => {
  assert.match(source, /class="button button--secondary" type="button" data-choice="no">Rifiuta/);
  assert.match(source, /class="button button--secondary" type="button" data-choice="si">Accetta/);
  assert.match(source, /cookie-banner__close" type="button" data-choice="no"/);
});
