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
    return env.ASSETS.fetch(request);
  }
};
