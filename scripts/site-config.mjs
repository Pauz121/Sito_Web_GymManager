// Build-time public presentation flag. Retain Client source for a future approved launch.
// `plans`: pagina Piani, accesso e area personale. Spenti finché i pagamenti Stripe non sono attivi;
// ALLENAMI_ANTEPRIMA=1 li mostra solo nell'anteprima locale.
export const siteFeatures = Object.freeze({ clientMarketing: true, plans: globalThis.process?.env.ALLENAMI_ANTEPRIMA === '1' });
// Public production domain (Cloudflare). Used for canonical URLs, sitemap and robots.
export const siteOrigin = 'https://allenami.net';
