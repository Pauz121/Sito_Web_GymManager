// Minimal edge entry: www.allenami.net → allenami.net (301), everything else is the static dist.
// workers.dev keeps serving the site unchanged, so old links still work.
const CANONICAL_HOST = 'allenami.net';
const REDIRECT_HOSTS = ['www.allenami.net'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (REDIRECT_HOSTS.includes(url.hostname)) {
      url.hostname = CANONICAL_HOST;
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    const response = await env.ASSETS.fetch(request);
    if (!/^\/(?:account|piani|plus)(?:\/|$)/.test(url.pathname)) return response;
    // Accesso e pagamenti: solo codice nostro, mai dentro un altro sito, mai in cache.
    const secured = new Response(response.body, response);
    secured.headers.set('Content-Security-Policy', "default-src 'self'; connect-src 'self' https://uslkraelkdjrwqjisczz.supabase.co; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    secured.headers.set('Referrer-Policy', 'no-referrer');
    secured.headers.set('X-Content-Type-Options', 'nosniff');
    secured.headers.set('Cache-Control', 'no-store');
    return secured;
  }
};
