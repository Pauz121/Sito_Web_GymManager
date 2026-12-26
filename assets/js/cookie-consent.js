(function () {
  'use strict';

  // Le statistiche (Cloudflare Web Analytics, senza cookie propri) partono solo dopo "Accetta".
  // L'unico cookie del sito ricorda questa scelta per sei mesi: "si" oppure "no".
  var COOKIE = 'allenami_cookie';
  var SIX_MONTHS = 60 * 60 * 24 * 182;
  var BEACON = 'https://static.cloudflareinsights.com/beacon.min.js';
  var TOKEN = '49c8494e1b5140e88fc20ab4381f6cc9'; // Identificativo pubblico del sito, non un segreto.
  var LIVE_HOST = 'allenami.net';
  var banner = null;
  var opener = null;

  function readChoice() {
    var match = document.cookie.match(new RegExp('(?:^|; )' + COOKIE + '=(si|no)(?:;|$)'));
    return match ? match[1] : null;
  }

  function saveChoice(value) {
    document.cookie = COOKIE + '=' + value + '; Max-Age=' + SIX_MONTHS + '; Path=/; SameSite=Lax' + (window.location.protocol === 'https:' ? '; Secure' : '');
  }

  function startStatistics() {
    if (window.location.hostname !== LIVE_HOST || document.querySelector('script[data-cf-beacon]')) return;
    var script = document.createElement('script');
    script.type = 'module';
    script.src = BEACON;
    script.setAttribute('data-cf-beacon', JSON.stringify({ token: TOKEN }));
    document.head.appendChild(script);
  }

  function closeBanner() {
    if (!banner) return;
    banner.remove();
    banner = null;
    if (opener) opener.focus({ preventScroll: true });
    opener = null;
  }

  function choose(value) {
    var before = readChoice();
    saveChoice(value);
    closeBanner();
    if (value === 'si') startStatistics();
    // Lo script già caricato si ferma solo ricaricando la pagina.
    else if (before === 'si') window.location.reload();
  }

  function policyUrl() {
    // Nella Cookie Policy il link del footer punta alla pagina stessa ("./").
    var link = document.querySelector('.footer-links a[href$="cookie/"]');
    return link ? link.href : './';
  }

  function openBanner(trigger) {
    if (banner) return;
    opener = trigger || null;
    banner = document.createElement('section');
    banner.className = 'cookie-banner';
    banner.setAttribute('aria-label', 'Preferenze cookie');
    banner.innerHTML =
      '<button class="cookie-banner__close" type="button" data-choice="no" aria-label="Chiudi e rifiuta le statistiche"><span aria-hidden="true">×</span></button>' +
      '<h2 tabindex="-1">Possiamo contare le visite?</h2>' +
      '<p>Con il tuo consenso usiamo statistiche di Cloudflare per capire quali pagine sono utili. Niente pubblicità né profilazione. Un cookie tecnico ricorda la tua scelta per sei mesi. <a>Cookie Policy</a></p>' +
      '<div class="cookie-banner__actions"><button class="button button--secondary" type="button" data-choice="no">Rifiuta</button><button class="button button--secondary" type="button" data-choice="si">Accetta</button></div>';
    banner.querySelector('a').href = policyUrl();
    banner.addEventListener('click', function (event) {
      var button = event.target.closest('[data-choice]');
      if (button) choose(button.getAttribute('data-choice'));
    });
    document.body.insertBefore(banner, document.body.firstChild.nextSibling);
    if (opener) banner.querySelector('h2').focus({ preventScroll: true });
  }

  document.querySelectorAll('[data-cookie-settings]').forEach(function (button) {
    button.hidden = false;
    button.addEventListener('click', function () { openBanner(button); });
  });

  var choice = readChoice();
  if (choice === 'si') startStatistics();
  else if (choice === null) openBanner();
}());
