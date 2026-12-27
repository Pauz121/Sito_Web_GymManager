import { posix } from 'node:path';
import { escapeHtml as e } from './desktop-render.mjs';
import { siteFeatures, siteOrigin } from './site-config.mjs';

// One tree, one build and one shared layout. Native documents, not a second SPA.
export const allRoutes = [
  { key: 'home', path: 'index.html', label: 'Home', title: 'Allenami — Gestionale per Personal Trainer', description: 'Il gestionale Allenami Desktop per Personal Trainer e l’app Allenami per Trainer e Clienti, in un unico ecosistema.', styles: ['desktop', 'home-story'], scripts: ['app-showcase', 'home-story', 'download'] },
  { key: 'desktop', path: 'desktop/index.html', label: 'Desktop', title: 'Allenami Desktop — Gestionale per Windows e Mac', description: 'Scopri le aree del gestionale Allenami Desktop per Windows e Mac, con schermate reali e flussi di lavoro concreti.', styles: ['desktop'] },
  { key: 'trainer', path: 'app-trainer/index.html', label: 'App Trainer', title: 'Allenami per il Trainer', description: 'Clienti, calendario, schede e agenda nell’app Allenami per il Trainer.', scripts: ['app-showcase'] },
  { key: 'client', path: 'app-client/index.html', label: 'App Cliente', title: 'Allenami per il Cliente', description: 'Allenamento del giorno, dieta, progressi e collegamento al Trainer nell’area Cliente dell’app Allenami.', scripts: ['app-showcase'] },
  { key: 'plans', path: 'piani/index.html', label: 'Piani', title: 'I tuoi piani — Allenami', description: 'Pagina riservata ai Trainer con un account Allenami.', styles: ['account'], scripts: ['account-api', 'charts', 'plans'], flag: 'plans', private: true, unlisted: true },
  { key: 'plus', path: 'plus/index.html', label: 'Plus', title: 'Allenami Plus', description: 'Pagina riservata a chi ha un account Allenami.', styles: ['account'], scripts: ['account-api', 'charts', 'plus'], flag: 'plus', private: true, unlisted: true },
  { key: 'account', path: 'account/index.html', label: 'Accedi', title: 'Area personale — Allenami', description: 'Accedi con il tuo account Allenami per vedere e gestire il tuo abbonamento.', styles: ['account'], scripts: ['account-api', 'account'], flag: 'plans', private: true },
  { key: 'download', path: 'download/index.html', label: 'Scarica', title: 'Scarica Allenami Desktop', description: 'Allenami Desktop per Windows dal Microsoft Store e per Mac con l’installer, con guida di installazione.', scripts: ['download'] },
  { key: 'privacy', path: 'privacy/index.html', label: 'Privacy', title: 'Privacy Policy — Allenami', description: 'Informativa privacy di Allenami: quali dati usano l’app Allenami per Trainer e Clienti e il gestionale Allenami Desktop, perché, per quanto tempo e come esercitare i tuoi diritti.', styles: ['legal'], legal: true },
  { key: 'support', path: 'support/index.html', label: 'Supporto', title: 'Supporto — Allenami', description: 'Assistenza per l’app Allenami e il gestionale Allenami Desktop: accesso, collegamento Trainer–Cliente, corse GPS, account e privacy.', styles: ['legal'], legal: true },
  { key: 'terms', path: 'termini/index.html', label: 'Termini', title: 'Termini di utilizzo — Allenami', description: 'Termini e condizioni d’uso dell’app Allenami e del gestionale Allenami Desktop.', styles: ['legal'], legal: true },
  { key: 'cookie', path: 'cookie/index.html', label: 'Cookie', title: 'Cookie Policy — Allenami', description: 'Quali cookie usa il sito Allenami: solo cookie tecnici, nessuna pubblicità o profilazione e statistiche sulle visite solo con il tuo consenso.', styles: ['legal'], legal: true },
  { key: 'delete', path: 'elimina-account/index.html', label: 'Elimina account', title: 'Elimina account — Allenami', description: 'Come eliminare l’account Allenami e i dati collegati, dall’app o via email senza reinstallarla.', styles: ['legal'], legal: true }
];
export const routes = allRoutes.filter(route => (route.key !== 'client' || siteFeatures.clientMarketing) && (!route.flag || siteFeatures[route.flag]));
export const absoluteUrl = path => siteOrigin + '/' + (path === 'index.html' ? '' : path.replace(/index\.html$/, ''));
export function relativeUrl(page, target) {
  const [path, hash] = target.split('#');
  const directory = path === 'index.html' ? '.' : path.endsWith('/index.html') ? posix.dirname(path) : null;
  let href = posix.relative(posix.dirname(page), directory ?? path) || '.';
  if (directory !== null) href += '/';
  return href + (hash ? '#' + hash : '');
}
const brand = page => `<a class="brand" href="${relativeUrl(page, 'index.html')}" aria-label="Allenami, Home"><img class="brand-logo" src="${relativeUrl(page, 'assets/brand/allenami-logo.webp')}" alt="Logo Allenami" width="48" height="48"><span>ALLENAMI</span></a>`;
export function renderHeader(route) {
  return `<header class="site-header"><nav class="nav container" aria-label="Navigazione principale">${brand(route.path)}<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-links" aria-label="Apri il menu"><span></span></button><div class="nav-links" id="nav-links">${routes.filter(item => !item.legal && !item.unlisted).map(item => `<a${item.key === 'download' ? ' class="button button--primary"' : ''} href="${relativeUrl(route.path,item.path)}"${item.key === route.key ? ' aria-current="page"' : ''}>${e(item.label)}</a>`).join('')}</div></nav></header>`;
}
export function renderFooter(route) {
  return `<footer class="site-footer"><div class="footer-grid container"><div class="footer-brand">${brand(route.path)}<p>Allenami: gestionale Desktop e app per Personal Trainer e i loro Clienti.</p><p class="footer-contact">Contatti: <a href="mailto:Paolinob2@libero.it">Paolinob2@libero.it</a> · PEC <a href="mailto:bottiglierip24@pec.it">bottiglierip24@pec.it</a></p></div><nav class="footer-links" aria-label="Navigazione footer">${routes.filter(item => !item.unlisted).map(item => `<a href="${relativeUrl(route.path,item.path)}"${item.key === route.key ? ' aria-current="page"' : ''}>${e(item.label)}</a>`).join('')}</nav></div><div class="footer-bottom container"><span>© <span data-year></span> Allenami · Paolino Bottiglieri</span>${route.private ? '' : '<button class="cookie-settings" type="button" data-cookie-settings hidden>Preferenze cookie</button>'}<span>Nessuna pubblicità. Statistiche solo con il tuo consenso.</span></div></footer>`;
}
export function renderLayout(route, main) {
  const asset = target => relativeUrl(route.path, 'assets/' + target);
  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(route.title)}</title>
  <meta name="description" content="${e(route.description)}">
  <meta property="og:title" content="${e(route.title)}">
  <meta property="og:description" content="${e(route.description)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Allenami">
  <meta property="og:url" content="${absoluteUrl(route.path)}">
  <link rel="canonical" href="${absoluteUrl(route.path)}">
  ${route.private ? '<meta name="robots" content="noindex">\n  ' : ''}<meta name="theme-color" content="#ecedf8">
  <link rel="icon" href="${asset('brand/favicon.png')}" type="image/png">
  <link rel="apple-touch-icon" href="${asset('brand/apple-touch-icon.png')}">
  <link rel="preload" href="${asset('fonts/figtree-latin.woff2')}" as="font" type="font/woff2" crossorigin>
  ${['styles', ...(route.styles || [])].map(name => `<link rel="stylesheet" href="${asset('css/' + name + '.css')}">`).join('\n  ')}
  ${['site', ...(route.private ? [] : ['cookie-consent']), ...(route.scripts || [])].map(name => `<script defer src="${asset('js/' + name + '.js')}"></script>`).join('\n  ')}
</head>
<body class="${route.legal ? 'legal-page' : 'route-' + route.key}" id="top">
  <a class="skip-link" href="#contenuto">Vai al contenuto</a>
  ${renderHeader(route)}
  <main id="contenuto">${main}</main>
  ${renderFooter(route)}
</body>
</html>
`;
}
