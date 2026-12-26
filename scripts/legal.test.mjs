import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localTarget, publicFiles, isPublicAsset, renderSitePages } from './public-files.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const documents = await renderSitePages(root);
const home = documents.get('index.html');
const text = html => html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const section = key => documents.get(key + '/index.html');
test('public legal pages retain approved identity/contact without draft presentation', () => {
  for (const key of ['privacy','support','termini','cookie','elimina-account']) {
    const html = section(key);
    assert.doesNotMatch(html,/bozza|draft|placeholder|versione definitiva|pubblicazione definitiva/i);
    assert.match(html,/Paolino Bottiglieri/);
    assert.match(html,/mailto:Paolinob2@libero.it/);
    assert.doesNotMatch(html,/name="robots" content="noindex, nofollow"/);
    assert.doesNotMatch(html,/<form|<input|<iframe|100% sicur|GDPR certified|military grade/i);
    assert.doesNotMatch(html,/http-equiv="refresh"/);
    assert.match(html,new RegExp('<link rel="canonical" href="https://allenami.net/' + key + '/">'));
  }
  assert.doesNotMatch(home,/legal-copy|name="robots" content="noindex, nofollow"/);
});
test('no legal paragraphs, lists or definitions lost from source documents', async () => {
  for (const key of ['privacy','support','termini','cookie','elimina-account']) {
    const source = await readFile(join(root,key,'index.html'),'utf8');
    const main = source.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    const target = text(section(key));
    for (const [, , content] of main.matchAll(/<(p|li|dt|dd)\b[^>]*>([\s\S]*?)<\/\1>/g)) assert.ok(target.includes(text(content)),key + ':' + text(content));
  }
});
test('privacy covers controller, PEC, roles, legal bases, processors, confirmed retention, rights and deletion', () => {
  const html = section('privacy');
  for (const term of ['Paolino Bottiglieri','bottiglierip24@pec.it','art. 28','Base giuridica','art. 9.2.a','Supabase','eu-west-1','Posizione','Clausole Contrattuali Standard','30 giorni','Garante','Minori','Profilo › Elimina account']) assert.ok(html.includes(term),term);
  assert.match(html,/href="..\/elimina-account\/"/);
});
test('support covers login, linking, sync, GPS, account and reporting with legal cross-links', () => {
  for (const key of ['accesso','collegamento','dati','corsa','account','segnala']) assert.ok(section('support').includes('id="' + key + '"'), key);
  assert.match(section('support'),/Non inviare mai password o codici/);
  for (const link of ['privacy','termini','elimina-account']) assert.match(section('support'),new RegExp('href="../' + link + '/"'));
});
test('account deletion page meets Google Play web-link requirements', () => {
  const html = section('elimina-account');
  assert.match(html,/mailto:Paolinob2@libero.it\?subject=Richiesta%20cancellazione/);
  for (const id of ['app','web','cosa','conservati']) assert.ok(html.includes('id="' + id + '"'), id);
  assert.match(html,/Non inviare mai la password/);
});
test('shared footer exposes separate legal routes, not primary product menu', () => {
  const footer = home.match(/<footer[\s\S]*?<\/footer>/)[0];
  for (const link of ['privacy','support','termini','cookie','elimina-account']) assert.match(footer,new RegExp('href="' + link + '/"'));
  const header=home.match(/<header class="site-header">[\s\S]*?<\/header>/)[0];
  assert.doesNotMatch(header,/privacy\/|support\//);
});
test('public URL resolution rejects traversal and private content', () => {
  for (const path of ['../../.env','/CODEX_HANDOFF.md','..\\..\\secret','%2e%2e/%2e%2e/secret']) assert.throws(() => localTarget('privacy/index.html',path),path);
  for (const path of ['assets/screenshots/README.md','assets/js/config.json','img/logo.png','scripts/public-files.mjs','.env']) assert.equal(isPublicAsset(path),false,path);
});
test('public build matches allowlist exactly and legal documents are populated', async () => {
  const expected = await publicFiles(root);
  async function walk(dir,prefix='') {
    const paths=[];
    for(const entry of await readdir(dir,{withFileTypes:true})) {
      assert.equal(entry.isSymbolicLink(),false);
      const name=prefix+entry.name;
      if(entry.isDirectory()) paths.push(...await walk(join(dir,entry.name),name+'/')); else paths.push(name);
    }
    return paths;
  }
  assert.deepEqual((await walk(join(root,'dist'))).sort(),[...expected].sort());
  for(const key of ['privacy','support']) {
    const html=await readFile(join(root,'dist',key,'index.html'),'utf8');
    assert.doesNotMatch(html,/http-equiv="refresh"/);
    assert.match(html,/legal-copy/); assert.doesNotMatch(html,/bozza|draft/i);
  }
});
test('Render remains a single static service with no auto deployment or catch-all SPA rewrite', async () => {
  const config=await readFile(join(root,'render.yaml'),'utf8');
  assert.equal((config.match(/runtime: static/g)||[]).length,1);
  assert.match(config,/staticPublishPath: \.\/dist/); assert.match(config,/autoDeployTrigger: off/);
  assert.doesNotMatch(config,/startCommand|desktop-v|supabase|source: \/\*/);
});
test('legal text retains existing readable layout without scripts', async () => {
  const css=await readFile(join(root,'assets/css/legal.css'),'utf8');
  assert.match(css,/min-height: 44px/);
  assert.doesNotMatch(css,/opacity: 0\b|display: none/);
});

test('deletion disclosures preserve autonomous Clients and truthful completion state', () => {
  const html = section('elimina-account');
  for (const term of ['Cliente autonomi','risorse condivise','registro amministrativo','verifica del server','non risulta cancellato']) assert.ok(html.includes(term), term);
  assert.doesNotMatch(html, /eliminazione garantita|cancellazione istantanea garantita/);
});

test('every public page shows only the Allenami brand, never GymManager', async () => {
  for (const [path, html] of documents) {
    const visible = html.replace(/<script[\s\S]*?<\/script>/g,'').replace(/https:\/\/[^"\s<]+/g,'');
    assert.doesNotMatch(visible,/gym\s?manager|GYMMANAGER|FitManager/i,path);
  }
  const brand = home.match(/<a class="brand"[\s\S]*?<\/a>/)[0];
  assert.match(brand,/allenami-logo\.webp/); assert.match(brand,/<span>ALLENAMI<\/span>/);
});
test('cookie policy lists the technical cookie and consent-only statistics', () => {
  const html = section('cookie');
  for (const term of ['profilazione','Google Analytics','Linee guida del Garante','10 giugno 2021','Cloudflare','api.github.com','localStorage','allenami_cookie','Cloudflare Web Analytics','Preferenze cookie']) assert.ok(html.includes(term),term);
  assert.match(section('privacy'),/href="..\/cookie\/"/);
});
test('allenami.net domain: canonical, og:url, sitemap and robots', () => {
  assert.match(home,/<link rel="canonical" href="https:\/\/allenami\.net\/">/);
  assert.match(home,/<meta property="og:url" content="https:\/\/allenami\.net\/">/);
  const sitemap = documents.get('sitemap.xml');
  for (const path of ['', 'privacy/', 'cookie/', 'elimina-account/', 'support/', 'termini/']) assert.ok(sitemap.includes('<loc>https://allenami.net/' + path + '</loc>'), path);
  assert.doesNotMatch(sitemap,/funzionalita|download\.html/);
  assert.match(documents.get('robots.txt'),/Sitemap: https:\/\/allenami\.net\/sitemap\.xml/);
});
