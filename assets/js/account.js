(function () {
  'use strict';

  var api = window.AllenamiAccount;
  var find = function (name) { return document.querySelector('[data-' + name + ']'); };
  var query = new URLSearchParams(window.location.search);
  var plan = /^v3_[a-z_]{5,60}$/.test(query.get('piano') || '') ? query.get('piano') : null;
  var plusOnline = find('account-home').hasAttribute('data-plus-online');
  var toPlus = plusOnline && query.get('vai') === 'plus';
  var paid = query.get('esito') === 'ok';
  if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  var scopes = { WORKOUT: 'Allenamento', NUTRITION: 'Nutrizione', BOTH: 'Allenamento + Nutrizione' };
  var date = function (value) { return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value)); };

  function view(name) {
    find('account-login').hidden = name !== 'login';
    find('account-home').hidden = name !== 'home';
    find('account-loading').hidden = name !== 'loading';
  }
  function action(label, primary, run) {
    var button = document.createElement(typeof run === 'string' ? 'a' : 'button');
    button.className = 'button button--' + (primary ? 'primary' : 'secondary');
    button.textContent = label;
    if (typeof run === 'string') button.href = run;
    else {
      button.type = 'button';
      button.addEventListener('click', async function () {
        button.disabled = true; find('account-error').textContent = '';
        try { await run(); } catch (error) { find('account-error').textContent = error.message; if (error.status === 401) view('login'); }
        button.disabled = false;
      });
    }
    find('account-actions').appendChild(button);
  }
  function detail(term, value) {
    var row = document.createElement('div'), name = document.createElement('dt'), text = document.createElement('dd');
    name.textContent = term; text.textContent = value; row.append(name, text); find('account-details').appendChild(row);
  }
  /** Stesse regole e stesse parole del gestionale. */
  function warning(data) {
    var current = data.subscription, status = data.status || {}, until = status.until ? date(status.until) : '';
    if (current && current.paymentFailed) return data.role === 'client'
      ? 'Il rinnovo di Plus non è riuscito. Aggiorna la carta entro il ' + date(current.endsAt) + ' per non perdere le funzioni Plus.'
      : 'Il pagamento del piano non è riuscito. Aggiorna la carta entro il ' + date(current.endsAt) + ': dopo potrai solo consultare i clienti oltre il primo.';
    if (status.state === 'GRACE') return 'Il tuo piano è scaduto. Fino al ' + until + ' lavori ancora con tutti i clienti, poi potrai solo consultarli.';
    if (status.state === 'READ_ONLY') return 'Il tuo piano è scaduto: i clienti oltre il primo sono in sola consultazione. I dati restano salvati.';
    return '';
  }
  async function manage() { api.goToStripe((await api.call('billing-portal')).url); }

  function render(data) {
    var trainer = data.role === 'trainer', current = data.subscription;
    find('account-name').textContent = 'Ciao, ' + data.name;
    find('account-email').textContent = [data.email, trainer ? 'Trainer' : 'Cliente'].filter(Boolean).join(' · ');
    find('account-details').replaceChildren(); find('account-actions').replaceChildren(); find('account-error').textContent = '';
    var notice = warning(data);
    find('account-notice').hidden = !notice; find('account-notice').textContent = notice; find('account-notice').classList.toggle('is-warning', Boolean(notice));
    find('account-plan').textContent = !current ? (data.dedicated ? 'Condizioni dedicate' : 'Gratuito') : trainer ? scopes[current.scope] : current.plan;
    if (current) {
      if (current.paid && current.billing) detail('Pagamento', current.billing === 'YEARLY' ? 'Ogni anno' : 'Ogni mese');
      if (!current.paid) detail('Origine', 'Offerto da Allenami');
      detail(current.paymentFailed ? 'Attivo fino al' : current.trial ? 'Prova gratuita fino al' : current.renews === false ? 'Scade il' : current.paid ? 'Pagato fino al' : 'Valido fino al', current.endsAt ? date(current.endsAt) : 'Senza scadenza');
    }
    if (trainer) detail('Clienti', data.clientLimit === null ? data.clients + ', senza limite' : data.clients + ' su ' + data.clientLimit);
    if (current && current.provider === 'APPLE') detail('Per cambiare o disdire', 'iPhone: Impostazioni, il tuo nome, Abbonamenti');
    else if (current && current.paid) action(current.paymentFailed ? 'Aggiorna la carta' : 'Gestisci o disdici', true, manage);
    else if (trainer && !data.dedicated) action(current ? 'Vedi i piani' : 'Scegli un piano', true, '../piani/#clienti=' + data.clients);
    if (!trainer && data.hasTrainer) detail('Il tuo Trainer', 'Sei già seguito: non devi pagare nulla');
    else if (!trainer && !current && plusOnline) action('Scopri Plus', true, '../plus/');
    view('home');
  }

  async function open(focus) {
    view('loading');
    try {
      var data = await api.call('account-overview');
      if (plan && data.role === 'trainer' && !data.dedicated && !(data.subscription && data.subscription.paid)) { window.location.assign('../piani/#clienti=' + data.clients + '&piano=' + plan); return; }
      if (toPlus && data.role === 'client') { window.location.assign('../plus/'); return; }
      render(data);
      if (focus) find('account-name').focus();
      if (paid) {
        var active = data.subscription && data.subscription.paid;
        find('account-notice').hidden = false; find('account-notice').classList.remove('is-warning');
        find('account-notice').textContent = active ? (data.role === 'client' ? 'Fatto: il tuo Plus è attivo. Riapri l’app per usarlo.' : 'Pagamento riuscito: il tuo piano è attivo. Riapri il gestionale per usarlo.') : 'Richiesta ricevuta. Attiviamo il piano tra pochi secondi…';
        // Stripe conferma al server in qualche secondo: si ricontrolla per un minuto.
        if (!active && (open.tries = (open.tries || 0) + 1) < 15) window.setTimeout(open, 4000);
        else if (!active) find('account-notice').textContent = 'Il pagamento è in verifica. Ricarica la pagina tra qualche minuto o scrivici dal Supporto.';
      }
    } catch (error) { view('login'); find('login-error').textContent = error.message; }
  }

  find('login-form').addEventListener('submit', async function (event) {
    event.preventDefault();
    var form = event.currentTarget, button = form.querySelector('button');
    find('login-error').textContent = '';
    if (!form.identifier.value.trim() || !form.password.value) { find('login-error').textContent = 'Scrivi email o nome utente e password.'; return; }
    button.disabled = true;
    try { await api.login(form.identifier.value, form.password.value); form.reset(); await open(true); } catch (error) { find('login-error').textContent = error.message; }
    button.disabled = false;
  });
  find('logout').addEventListener('click', function () { api.logout(); find('account-notice').hidden = true; view('login'); document.querySelector('[name=identifier]').focus(); });
  if (api.signedIn()) open();
}());
