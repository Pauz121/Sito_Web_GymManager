// Build-time public presentation flag. Retain Client source for a future approved launch.
export const siteFeatures = Object.freeze({ clientMarketing: true });
// Public production domain (Cloudflare). Used for canonical URLs, sitemap and robots.
export const siteOrigin = 'https://allenami.net';
// ID prodotto del Microsoft Store (12 caratteri, da Partner Center). Va scritto solo dopo l'approvazione:
// finché è null la pagina Scarica continua a offrire l'installer .exe.
export const microsoftStoreId = null;
