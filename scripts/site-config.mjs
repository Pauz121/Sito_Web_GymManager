// Build-time public presentation flag. Retain Client source for a future approved launch.
export const siteFeatures = Object.freeze({ clientMarketing: true });
// Public production domain (Cloudflare). Used for canonical URLs, sitemap and robots.
export const siteOrigin = 'https://allenami.net';
// ID prodotto del Microsoft Store (da Partner Center). Questo ramo si pubblica solo dopo "Pubblica ora" nello Store:
// prima il collegamento porta a una pagina che non esiste. Con null torna l'installer .exe.
export const microsoftStoreId = '9N2CHRTG2VDR';
