// Build-time public presentation flag. Retain Client source for a future approved launch.
// `plans`: accesso, area personale e piani dei Trainer. `plus`: vendita di Plus ai clienti, da accendere solo insieme agli acquisti Apple.
// Spenti finché i pagamenti Stripe non sono attivi. Solo nell'anteprima locale: ALLENAMI_ANTEPRIMA=trainer mostra i piani, ALLENAMI_ANTEPRIMA=1 anche Plus.
const preview = globalThis.process?.env.ALLENAMI_ANTEPRIMA;
export const siteFeatures = Object.freeze({ clientMarketing: true, plans: preview === '1' || preview === 'trainer', plus: preview === '1' });
// Public production domain (Cloudflare). Used for canonical URLs, sitemap and robots.
export const siteOrigin = 'https://allenami.net';
// ID prodotto del Microsoft Store (da Partner Center). Questo ramo si pubblica solo dopo "Pubblica ora" nello Store:
// prima il collegamento porta a una pagina che non esiste. Con null torna l'installer .exe.
export const microsoftStoreId = '9N2CHRTG2VDR';
