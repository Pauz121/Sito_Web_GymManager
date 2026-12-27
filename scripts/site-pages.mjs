import { readFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { desktopFeatures } from '../content/desktop-features.mjs';
import { escapeHtml, renderDesktopOverview } from './desktop-render.mjs';
import { routes, relativeUrl, renderLayout, absoluteUrl } from './site-layout.mjs';
import { renderHomeDesktopStory, renderHomeAllenami, renderHomeTrainer, renderHomeClient, renderHomeEcosystem } from './home-render.mjs';
import { siteFeatures, microsoftStoreId } from './site-config.mjs';

export { routes };
if (desktopFeatures.some(feature => !/^[a-z0-9-]+$/.test(feature.slug)) || new Set(desktopFeatures.map(feature => feature.slug)).size !== desktopFeatures.length) throw new Error('Unsafe or duplicate Desktop slug');
export const sourcePages = ['index.html', 'funzionalita.html', 'download.html', 'piani.html', 'plus.html', 'account.html', 'privacy/index.html', 'support/index.html', 'termini/index.html', 'cookie/index.html', 'elimina-account/index.html'];
export const canonicalPages = routes.map(route => route.path);
export const legacyTargets = new Map([
  ['funzionalita.html', 'desktop/index.html'], ['download.html', 'download/index.html'],
  ...desktopFeatures.map(feature => [`desktop/${feature.slug}/index.html`, `desktop/index.html#desktop-${feature.slug}`])
]);
const accountPages = new Map([['piani.html', 'piani/index.html'], ['plus.html', 'plus/index.html'], ['account.html', 'account/index.html']]);
export const pages = [...canonicalPages, ...legacyTargets.keys()];
export const mainOf = source => {
  const main = source.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  if (!main) throw new Error('Source document main content missing');
  return main;
};
// Rebase media and route links once. Inner fragment links retain their page-local IDs.
function rebase(html, sourcePage, outputPage) {
  return html.replace(/(href|src|poster)="([^"]+)"/g, (attribute, name, value) => {
    if (/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(value)) return attribute;
    const [path, hash] = value.split('#');
    const resolved = posix.normalize(posix.join(posix.dirname(sourcePage), path)) + (path.endsWith('/') ? 'index.html' : '');
    let target = legacyTargets.get(resolved) || accountPages.get(resolved) || resolved;
    if (resolved === 'index.html' && hash === 'desktop') target = 'desktop/index.html';
    else if (resolved === 'funzionalita.html' && hash) target += '#feature-' + hash;
    else if (hash) target += '#' + hash;
    return `${name}="${relativeUrl(outputPage,target)}"`;
  });
}
function namespace(html, prefix, headingOffset) {
  return html.replace(/\bid="([^"]+)"/g, (_, id) => `id="${prefix}-${id}"`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="#${prefix}-${id}"`)
    .replace(/aria-labelledby="([^"]+)"/g, (_, ids) => `aria-labelledby="${ids.split(' ').map(id => prefix + '-' + id).join(' ')}"`)
    .replace(/<(\/?)(h[1-6])\b/g, (_, close, tag) => `<${close}h${Math.min(6, Number(tag.slice(1)) + headingOffset)}`);
}
function featureExtras(source) {
  const groups = { clienti: ['clienti', 'questionari'], agenda: ['organizzazione'], 'schede-allenamento': ['allenamento', 'body-focus', 'modelli', 'progressioni'], alimentazione: ['nutrizione'], progressi: ['progressi'], pagamenti: ['pagamenti'] };
  const sections = new Map([...mainOf(source).matchAll(/<section\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)].map(match => [match[1], match[2]]));
  return Object.fromEntries(Object.entries(groups).map(([slug, keys]) => {
    const feature = desktopFeatures.find(item => item.slug === slug);
    const seen = new Set([feature.heroImage?.src, ...feature.screenshots.map(image => image.src)]);
    return [slug, keys.map(key => {
      let html = sections.get(key);
      if (!html) throw new Error('Feature source section missing: ' + key);
      html = html.replace(/<a\b[^>]*href="desktop\/[^\"]+"[^>]*>[\s\S]*?<\/a>/g, '');
      const figures = [];
      html = html.replace(/<figure\b[\s\S]*?<\/figure>/g, figure => {
        const src = figure.match(/src="([^"]+)"/)?.[1];
        if (!seen.has(src)) { figures.push(figure); seen.add(src); }
        return '';
      });
      html = html.replace(/class="[^"]*\bsplit(?:--reverse)?\b[^"]*"/g, 'class="desktop-extra-copy"');
      return `<section class="desktop-extra" id="feature-${key}">${namespace(html, `extra-${key}`, 3)}${figures.join('')}</section>`;
    }).join('')];
  }));
}

function redirectPage(path, target) {
  const href = relativeUrl(path,target);
  return `<!doctype html>\n<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pagina spostata — Allenami</title><meta name="description" content="Continua nella pagina Allenami richiesta."><meta name="robots" content="noindex, follow"><meta http-equiv="refresh" content="0;url=${escapeHtml(href)}"></head><body><main id="contenuto"><h1>La pagina è stata riordinata</h1><p><a href="${escapeHtml(href)}">Continua nella pagina richiesta</a></p></main></body></html>\n`;
}
function appPage(title, lead, section) {
  return `<section class="section section--compact"><div class="container section-heading"><h1>${title}</h1><p>${lead}</p></div></section>${section.replace(/href="#ecosistema"/g, 'href="index.html#ecosistema"')}`;
}
const trainerPage = section => appPage('Allenami per il Trainer.', 'L’area Trainer dell’app Allenami: il contesto del gestionale Allenami Desktop anche quando non sei davanti al computer.', section);
const clientPage = section => appPage('Allenami per il Cliente.', 'L’area Cliente dell’app Allenami: allenamento, dieta, progressi e appuntamenti, da solo o collegato al proprio Trainer.', section);
// Con l'ID dello Store il pulsante Windows apre il Microsoft Store e spariscono le istruzioni dell'installer.
export function applyMicrosoftStore(html, id) {
  if (!id) return html;
  if (!/^[A-Z0-9]{12}$/i.test(id)) throw new Error('ID Microsoft Store non valido: ' + id);
  const swap = (from, to) => { if (html.split(from).length !== 2) throw new Error('Testo da sostituire non trovato: ' + from.slice(0, 60)); html = html.replace(from, () => to); };
  swap('<a class="button button--primary" data-download-link data-loading aria-disabled="true" aria-describedby="windows-release-status">Scarica per Windows</a>', `<a class="button button--primary" data-store-link href="https://apps.microsoft.com/detail/${id}?hl=it-it&amp;gl=IT" aria-describedby="windows-release-status">Scarica dal Microsoft Store</a>`);
  swap('<p class="download-status" id="windows-release-status" data-release-status role="status">Verifica installer Windows…</p>', '<p class="download-status" id="windows-release-status">Windows 10 e 11 · verificato e firmato da Microsoft</p>');
  swap("<p>L'installer viene selezionato automaticamente dall'ultima release stabile pubblicata. Non devi cercare tra i file tecnici.</p>", '<p>Su Windows lo installi dal Microsoft Store. Per Mac trovi qui l’ultima versione stabile.</p>');
  swap('<h3>Scarica Allenami Desktop</h3><p>Usa il pulsante: riceverai il file setup della release stabile più recente.</p>', '<h3>Apri il Microsoft Store</h3><p>Usa il pulsante: si apre la pagina di Allenami nello Store del tuo computer.</p>');
  swap(`<h3>Apri l'installer</h3><p>Avvia <span data-release-asset>il file installer appena scaricato</span> dalla cartella Download.</p>`, '<h3>Premi Installa</h3><p>Windows scarica e installa Allenami da solo, senza file da aprire.</p>');
  swap("<h3>Completa l'installazione</h3><p>Segui i passaggi mostrati da Windows e attendi la conclusione.</p>", '<h3>Hai già la versione scaricata dal sito?</h3><p>Installa quella dello Store, accedi, poi disinstalla la vecchia. Clienti, schede e diete restano nel tuo account.</p>');
  swap("<h2>La versione nuova arriva senza cambiare questo sito.</h2><p>La pagina legge la release stabile più recente e propone separatamente l'installer Windows e il DMG universale Mac, quando presenti. Draft, prerelease, file di firma e metadati updater non sono installer.</p>", '<h2>Le nuove versioni arrivano da sole.</h2><p>Su Windows gli aggiornamenti li installa il Microsoft Store. Su Mac Allenami ti avvisa quando c’è una nuova versione.</p>');
  swap("<h3>Aggiornamenti dall'app</h3><p>Una volta installato, Allenami può verificare la presenza di nuove versioni attraverso il sistema di aggiornamento configurato nel client Desktop.</p>", '<h3>Aggiornamenti su Windows</h3><p>Se il Microsoft Store ha gli aggiornamenti automatici attivi, non devi fare nulla.</p>');
  swap('<small>Versione</small>', '<small>Versione Mac</small>');
  const note = html.match(/<section class="section section--compact">\s*<div class="container">\s*<div class="section-heading reveal"><span class="eyebrow">Nota Windows<\/span>[\s\S]*?<\/section>/)?.[0];
  if (!note) throw new Error('Nota Windows non trovata');
  return html.replace(note, '');
}
export async function renderSitePages(root, storeId = microsoftStoreId) {
  const sources = new Map(await Promise.all(sourcePages.map(async path => [path, await readFile(join(root,path),'utf8')])));
  let home = mainOf(sources.get('index.html'));
  if (home.split('<!-- DESKTOP_PREVIEW -->').length !== 2) throw new Error('One Desktop preview marker required');
  home = home.replace('<!-- DESKTOP_PREVIEW -->', renderHomeDesktopStory());
  for (const marker of ['<!-- ALLENAMI_INTRO -->', '<!-- TRAINER_SHOWCASE -->']) if (home.split(marker).length !== 2) throw new Error('One marker required: ' + marker);
  home = home.replace('<!-- ALLENAMI_INTRO -->', siteFeatures.clientMarketing ? renderHomeAllenami() : '');
  home = home.replace('<!-- TRAINER_SHOWCASE -->', renderHomeTrainer());
  home = home.replace('<!-- CLIENT_PREVIEW -->', siteFeatures.clientMarketing ? renderHomeClient() : '');
  home = home.replace('<!-- ECOSYSTEM_STORY -->', renderHomeEcosystem());
  // Windows (Store) e Mac hanno numeri di versione diversi: in Home si dice da dove si installa, non un numero solo.
  if (storeId) {
    const version = '<span>Versione <b data-release-version>—</b></span>';
    if (home.split(version).length !== 2) throw new Error('Versione in Home non trovata');
    home = home.replace(version, '<span>Su Windows dal Microsoft Store</span>');
  }
  const trainer = home.match(/<section[^>]+id="ios-trainer"[\s\S]*?<\/section>/)?.[0];
  if (!trainer) throw new Error('Existing Trainer section missing');
  const content = new Map([
    ['home', home],
    ['desktop', `<header class="section section--compact"><div class="container section-heading"><h1>Allenami Desktop, nel lavoro di ogni giorno.</h1><p>Esplora il gestionale per Windows e Mac, area per area. Schermate reali con dati inventati e spiegazioni pratiche, senza un manuale tecnico.</p></div></header>${renderDesktopOverview(featureExtras(sources.get('funzionalita.html')))}`],
    ['trainer', trainerPage(trainer)],
    ['client', clientPage(renderHomeClient())],
    ['plans', mainOf(sources.get('piani.html'))],
    ['plus', mainOf(sources.get('plus.html'))],
    ['account', mainOf(sources.get('account.html')).replace('data-account-home', siteFeatures.plus ? 'data-account-home data-plus-online' : 'data-account-home')],
    ['download', applyMicrosoftStore(mainOf(sources.get('download.html')).replace(/\r\n/g, '\n'), storeId)],
    ['privacy', mainOf(sources.get('privacy/index.html'))],
    ['support', mainOf(sources.get('support/index.html'))],
    ['terms', mainOf(sources.get('termini/index.html'))],
    ['cookie', mainOf(sources.get('cookie/index.html'))],
    ['delete', mainOf(sources.get('elimina-account/index.html'))]
  ]);
  const original = { home: 'index.html', desktop: 'index.html', trainer: 'index.html', client: 'index.html', plans: 'piani.html', plus: 'plus.html', account: 'account.html', download: 'download.html', privacy: 'privacy/index.html', support: 'support/index.html', terms: 'termini/index.html', cookie: 'cookie/index.html', delete: 'elimina-account/index.html' };
  const documents = new Map(routes.map(route => [route.path,renderLayout(route,rebase(content.get(route.key),original[route.key],route.path))]));
  for (const [path,target] of legacyTargets) documents.set(path,redirectPage(path,target));
  documents.set('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl('sitemap.xml')}\n`);
  documents.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.filter(route => !route.private).map(route => `  <url><loc>${absoluteUrl(route.path)}</loc></url>`).join('\n')}\n</urlset>\n`);
  return documents;
}
