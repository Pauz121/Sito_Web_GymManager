(function () {
  'use strict';

  var api = window.AllenamiAccount;
  var message = document.querySelector('[data-plan-message]');
  // Dal gestionale: /piani/#accesso=…&piano=… Il codice resta in memoria e sparisce subito dall'indirizzo.
  var arrival = new URLSearchParams(window.location.hash.slice(1));
  var link = /^[a-f0-9]{64}$/.test(arrival.get('accesso') || '') ? arrival.get('accesso') : null;
  var wanted = /^v3_(monthly|yearly)_(workout|nutrition|both)_(fifty|one_fifty|unlimited)$/.exec(arrival.get('piano') || '');
  var cancelled = new URLSearchParams(window.location.search).get('esito') === 'annullato';
  if (window.location.hash || window.location.search) window.history.replaceState(null, '', window.location.pathname);

  // Nuovo collegamento dal gestionale con questa pagina già aperta.
  window.addEventListener('hashchange', function () { if (window.location.hash.indexOf('accesso=') > 0) window.location.reload(); });

  var scopes = [
    { key: 'workout', name: 'Allenamento', lead: 'Per chi prepara schede e segue le lezioni.', features: ['Schede illimitate con progressioni settimanali', 'Analisi di volume e muscoli allenati', 'Calendario delle lezioni'] },
    { key: 'both', name: 'Allenamento + Nutrizione', lead: 'Tutto Allenami in un solo piano.', features: ['Tutto il piano Allenamento', 'Tutto il piano Nutrizione', 'Schede e diete dello stesso cliente insieme'] },
    { key: 'nutrition', name: 'Nutrizione', lead: 'Per chi segue l’alimentazione.', features: ['Piani alimentari illimitati', 'Calorie, macronutrienti e sostituzioni', 'Controlli in studio'] }
  ];
  var capacities = [['fifty', 'Fino a 50'], ['one_fifty', 'Fino a 150'], ['unlimited', 'Illimitati']];
  // Gratuito, Allenamento, Allenamento + Nutrizione, Nutrizione
  var rows = [
    ['Numero di clienti', '1', 'Da 50 in su', 'Da 50 in su', 'Da 50 in su'], ['Clienti, progressi, foto e documenti', 1, 1, 1, 1], ['Agenda personale e registro dei pagamenti', 1, 1, 1, 1],
    ['App per i tuoi clienti', 1, 1, 1, 1], ['Schede di allenamento', '1 modello', 1, 1, 0], ['Calendario delle lezioni', 1, 1, 1, 0], ['Piani alimentari', '1 modello', 0, 1, 1],
    ['Controlli in studio', 1, 0, 1, 1], ['Questionari personalizzati', 0, 1, 1, 1]
  ];
  var euro = function (cents) { return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100); };
  var radio = function (name, value, label, on) { return '<label><input type="radio" name="' + name + '" value="' + value + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>'; };
  var list = document.querySelector('[data-plan-list]');
  function chosen(name) { return list.querySelector('input[name=' + name + ']:checked').value; }
  function code(scope) { return 'v3_' + chosen('billing') + '_' + scope + '_' + chosen('capacity'); }

  /** I testi sono qui, i prezzi no: li manda il server solo a chi può vederli. */
  function render(prices) {
    var pick = wanted || [null, 'monthly', null, 'fifty'];
    list.innerHTML = '<header class="section-heading"><h1 tabindex="-1">Scegli il piano per il tuo lavoro.</h1><p>Prezzi IVA inclusa. I tuoi clienti usano l’app senza pagare nulla.</p></header><p class="plan-ready">' + (link ? 'Ti abbiamo riconosciuto dal gestionale.' : 'Hai fatto l’accesso.') + ' Scegli il piano e vai al pagamento.</p>' +
      '<div class="plan-switches"><fieldset><legend>Quanti clienti segui?</legend><div class="plan-segment">' + capacities.map(function (item) { return radio('capacity', item[0], item[1], item[0] === pick[3]); }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Come vuoi pagare?</legend><div class="plan-segment">' + radio('billing', 'monthly', 'Ogni mese', pick[1] === 'monthly') + radio('billing', 'yearly', 'Ogni anno', pick[1] === 'yearly') + '</div></fieldset></div>' +
      '<div class="plan-grid">' + scopes.map(function (scope) { return '<article class="plan-card' + (scope.key === 'both' ? ' plan-card--full' : '') + (scope.key === pick[2] ? ' is-wanted' : '') + '" data-plan="' + scope.key + '"><h2>' + scope.name + '</h2><p>' + scope.lead + '</p><p class="plan-prices"><strong data-amount></strong> <span data-period></span><small data-hint></small></p><button class="button ' + (scope.key === 'both' ? 'button--primary' : 'button--secondary') + '" type="button" data-buy>Scegli ' + scope.name + '</button><ul class="plan-features">' + scope.features.map(function (text) { return '<li>' + text + '</li>'; }).join('') + '</ul></article>'; }).join('') + '</div>' +
      '<h2 class="plan-table-title">Cosa comprende ogni piano</h2><div class="plan-table" tabindex="0" role="region" aria-label="Confronto dei piani"><table><thead><tr><th scope="col">Funzione</th><th scope="col">Gratuito</th><th scope="col">Allenamento</th><th scope="col">Allenamento + Nutrizione</th><th scope="col">Nutrizione</th></tr></thead><tbody>' +
      rows.map(function (row) { return '<tr><th scope="row">' + row[0] + '</th>' + row.slice(1).map(function (cell) { return '<td>' + (cell === 1 ? '<span class="plan-yes">Sì</span>' : cell === 0 ? '<span class="plan-no">No</span>' : cell) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    function show() {
      scopes.forEach(function (scope) {
        var card = list.querySelector('[data-plan=' + scope.key + ']'), amount = prices[code(scope.key)], yearly = chosen('billing') === 'yearly';
        var month = prices[code(scope.key).replace('_yearly_', '_monthly_')];
        card.querySelector('[data-buy]').disabled = !amount;
        card.querySelector('[data-amount]').textContent = amount ? euro(amount) : 'Non disponibile';
        card.querySelector('[data-period]').textContent = amount ? (yearly ? 'all’anno' : 'al mese') : '';
        card.querySelector('[data-hint]').textContent = amount && yearly && month ? 'Pari a ' + euro(amount / 12) + ' al mese: risparmi il ' + Math.round((1 - amount / (month * 12)) * 100) + '%' : '';
      });
    }
    list.querySelector('.plan-switches').addEventListener('change', show);
    show();
    document.querySelector('[data-plan-locked]').hidden = true;
    list.hidden = false;
    document.querySelector('[data-plan-notes]').hidden = false;
    list.querySelectorAll('[data-buy]').forEach(function (button) { button.addEventListener('click', function () { buy(code(button.closest('[data-plan]').dataset.plan)); }); });
  }

  async function buy(plan) {
    var buttons = list.querySelectorAll('[data-buy]');
    buttons.forEach(function (item) { item.disabled = true; });
    message.textContent = 'Apro la pagina di pagamento…';
    try {
      api.goToStripe((link ? await api.publicCall('billing-checkout', { link: link, planCode: plan }) : await api.call('billing-checkout', { planCode: plan })).url);
    } catch (error) {
      message.textContent = error.message;
      if (error.status === 410 || error.status === 401) lock('Riapri i piani dal gestionale.', error.message);
      else buttons.forEach(function (item) { item.disabled = false; });
    }
  }

  function lock(title, reason) {
    list.hidden = true; list.replaceChildren(); document.querySelector('[data-plan-notes]').hidden = true; message.textContent = '';
    document.querySelector('[data-plan-title]').textContent = title;
    document.querySelector('[data-plan-reason]').textContent = reason;
    document.querySelector('[data-plan-locked]').hidden = false;
  }

  if (link || api.signedIn()) {
    message.textContent = 'Carico i piani…';
    (link ? api.publicCall('billing-plans', { link: link }) : api.call('billing-plans')).then(function (data) {
      message.textContent = cancelled ? 'Pagamento annullato: non ti è stato addebitato nulla.' : '';
      render(data.prices);
    }).catch(function (error) { lock(error.status === 410 ? 'Riapri i piani dal gestionale.' : 'Non posso mostrarti i piani.', error.message); });
  }
}());
