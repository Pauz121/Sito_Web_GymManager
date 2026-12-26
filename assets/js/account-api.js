(function (global) {
  'use strict';

  // Indirizzo e chiave pubblica, gli stessi del gestionale: da soli non danno accesso a nessun dato.
  var BASE = 'https://uslkraelkdjrwqjisczz.supabase.co';
  var KEY = 'sb_publishable_3YeufBjUbFT3u3brnMfC_A_5O-0mu1V';
  // Resta solo in questa scheda del browser e sparisce quando la chiudi.
  var STORE = 'allenami_accesso';
  var LOGIN_ERROR = 'Email, nome utente o password non corretti.';

  function read() { try { return JSON.parse(sessionStorage.getItem(STORE)); } catch (error) { return null; } }
  function write(session) {
    if (!session || !session.access_token) sessionStorage.removeItem(STORE);
    else sessionStorage.setItem(STORE, JSON.stringify({ access_token: session.access_token, refresh_token: session.refresh_token, expires_at: session.expires_at || Math.floor(Date.now() / 1000) + (session.expires_in || 3600) }));
  }

  async function post(path, body, token) {
    var response;
    try {
      response = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + (token || KEY) }, body: JSON.stringify(body || {}) });
    } catch (error) { throw new Error('Connessione assente. Controlla la rete e riprova.'); }
    var data = await response.json().catch(function () { return null; });
    if (!response.ok) { var failure = new Error((data && typeof data.error === 'string' && data.error) || 'Operazione non riuscita. Riprova tra poco.'); failure.status = response.status; failure.code = data && (data.code || data.error_code); throw failure; }
    return data;
  }

  async function login(identifier, password) {
    var name = identifier.trim();
    try {
      if (name.includes('@')) write(await post('/auth/v1/token?grant_type=password', { email: name.toLowerCase(), password: password }));
      else write((await post('/functions/v1/trainer-login', { username: name, password: password })).session);
    } catch (error) {
      if (error.code === 'EMAIL_VERIFICATION_REQUIRED' || error.code === 'email_not_confirmed') throw new Error('Prima conferma la tua email dal gestionale o dall’app.');
      if (error.status === 400) throw new Error(LOGIN_ERROR);
      if (error.status === 429) throw new Error('Troppi tentativi. Aspetta qualche minuto.');
      throw error;
    }
    if (!read()) throw new Error(LOGIN_ERROR);
  }

  async function token() {
    var session = read();
    if (!session) return null;
    if (session.expires_at - 60 > Date.now() / 1000) return session.access_token;
    try { write(await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh_token })); } catch (error) { if (error.status) write(null); else throw error; }
    return read() && read().access_token;
  }

  /** Funzione del server con l'accesso di chi usa la pagina. */
  async function call(name, body) {
    var access = await token();
    if (!access) { var expired = new Error('Accesso scaduto. Accedi di nuovo.'); expired.status = 401; throw expired; }
    try { return await post('/functions/v1/' + name, body, access); } catch (error) { if (error.status === 401) write(null); throw error; }
  }

  async function logout() {
    var session = read();
    write(null);
    if (session) await post('/auth/v1/logout?scope=local', {}, session.access_token).catch(function () {});
  }

  /** Si esce dal sito solo verso le pagine di pagamento di Stripe. */
  function goToStripe(address) {
    var url = new URL(address);
    if (url.protocol !== 'https:' || !/^(checkout|billing)\.stripe\.com$/.test(url.hostname)) throw new Error('Indirizzo di pagamento non valido.');
    global.location.assign(url.href);
  }

  global.AllenamiAccount = { login: login, logout: logout, call: call, publicCall: function (name, body) { return post('/functions/v1/' + name, body); }, signedIn: function () { return !!read(); }, goToStripe: goToStripe };
}(window));
