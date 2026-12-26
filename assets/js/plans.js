(function () {
  'use strict';

  var api = window.AllenamiAccount;
  var message = document.querySelector('[data-plan-message]');
  // Dal gestionale: /piani/#accesso=…&piano=… Il codice resta in memoria e sparisce subito dall'indirizzo.
  var arrival = new URLSearchParams(window.location.hash.slice(1));
  var link = /^[a-f0-9]{64}$/.test(arrival.get('accesso') || '') ? arrival.get('accesso') : null;
  var wanted = /^v3_(monthly|yearly)_(workout|nutrition|both)_(fifty|one_fifty|unlimited)$/.exec(arrival.get('piano') || '');
  var known = /^\d{1,5}$/.test(arrival.get('clienti') || '') ? Number(arrival.get('clienti')) : null;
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

  var LIMITS = { fifty: 50, one_fifty: 150, unlimited: Infinity }, MOST = 300;
  var bestFor = function (count) { return count <= 50 ? 'fifty' : count <= 150 ? 'one_fifty' : 'unlimited'; };
  var chartRow = function (label, width, value, on) { return '<li' + (on ? ' class="is-on"' : '') + '><span class="chart-label">' + label + '</span><span class="chart-track">' + (width ? '<i style="width:' + Math.max(width, .8).toFixed(1) + '%"></i>' : '') + '</span><strong>' + value + '</strong></li>'; };

  function finder() {
    var count = Math.min(Math.max(known === null ? 30 : known, 1), MOST);
    return '<section class="plan-finder" aria-labelledby="trova"><div><h2 id="trova">Quanti clienti vuoi seguire?</h2><p>' + (known ? 'Oggi ne segui ' + known + '. Sposta il cursore su quelli che vuoi raggiungere.' : 'Sposta il cursore: ti mostriamo quanto spazio ti resta.') + '</p>' +
      '<label class="plan-range"><span class="sr-only">Numero di clienti</span><input type="range" min="1" max="' + MOST + '" value="' + count + '" data-count></label><p class="plan-count"><strong data-count-text></strong> clienti</p></div>' +
      '<div><h3>Quanto riempi ogni piano</h3><ul class="chart" data-chart="space"></ul><p class="plan-advice" data-advice role="status"></p></div></section>';
  }
  function reasons() {
    return '<section class="plan-reasons" aria-labelledby="crescere"><h2 id="crescere" class="plan-table-title">Più clienti segui, meno costa ognuno</h2><div class="plan-charts">' +
      '<figure class="chart-card"><figcaption><strong>Costo al mese per cliente, a piano pieno</strong><span>Piano Allenamento + Nutrizione</span></figcaption><ul class="chart" data-chart="cost"></ul><p data-step></p></figure>' +
      '<figure class="chart-card"><figcaption><strong>Due piani o uno solo</strong><span data-pair-caption></span></figcaption><ul class="chart chart--pair" data-chart="pair"></ul><p class="chart-legend"><span><i class="is-workout"></i>Allenamento</span><span><i class="is-nutrition"></i>Nutrizione</span><span><i class="is-both"></i>Insieme</span></p><p data-pair></p></figure></div></section>';
  }
  /** Tutto si calcola dai prezzi ricevuti e dal numero scelto: nessun dato inventato. */
  function draw(prices) {
    var yearly = chosen('billing') === 'yearly', capacity = chosen('capacity');
    var monthly = function (scope, size) { return prices['v3_' + chosen('billing') + '_' + scope + '_' + size] / (yearly ? 12 : 1); };
    var count = Number(list.querySelector('[data-count]').value), best = bestFor(count), part = function (name) { return list.querySelector('[data-chart=' + name + ']'); };
    list.querySelector('[data-count-text]').textContent = count === MOST ? 'Più di ' + (MOST - 1) : count;
    part('space').innerHTML = capacities.map(function (item) {
      var limit = LIMITS[item[0]], full = count > limit;
      return chartRow(item[1], limit === Infinity ? 0 : Math.min(100, count / limit * 100), full ? 'Non basta' : limit === Infinity ? 'Sempre spazio' : Math.round(count / limit * 100) + '%', item[0] === best);
    }).join('');
    var left = LIMITS[best] - count, next = best === 'fifty' ? 'one_fifty' : best === 'one_fifty' ? 'unlimited' : null, tight = next && left <= LIMITS[best] * .2;
    list.querySelector('[data-advice]').textContent = best === 'unlimited' ? 'Oltre 150 clienti serve il piano Illimitati: non dovrai più pensare al limite.' :
      'Ti basta il piano ' + (best === 'fifty' ? 'Fino a 50' : 'Fino a 150') + (left ? ': ti ' + (left === 1 ? 'resta 1 posto.' : 'restano ' + left + ' posti.') : ', ma è già pieno.') +
      (tight ? ' Se pensi di crescere, ' + (next === 'one_fifty' ? 'con Fino a 150 ne avresti ' + (150 - count) : 'con Illimitati non avresti limiti') + ' per ' + euro(monthly('both', next) - monthly('both', best)) + ' in più al mese.' : '');
    var sizes = [['fifty', 50, '50 clienti'], ['one_fifty', 150, '150 clienti'], ['unlimited', 300, '300 clienti (Illimitati)']], each = sizes.map(function (size) { return monthly('both', size[0]) / size[1]; });
    part('cost').innerHTML = sizes.map(function (size, index) { return chartRow(size[2], each[index] / each[0] * 100, euro(each[index]), size[0] === capacity); }).join('');
    var extra = monthly('both', 'one_fifty') - monthly('both', 'fifty');
    list.querySelector('[data-step]').textContent = 'Passare da 50 a 150 clienti costa ' + euro(extra) + ' in più al mese: ' + euro(extra / 100) + ' per ogni nuovo posto.';
    var a = monthly('workout', capacity), b = monthly('nutrition', capacity), both = monthly('both', capacity), sum = a + b;
    list.querySelector('[data-pair-caption]').textContent = capacities.find(function (item) { return item[0] === capacity; })[1] + (capacity === 'unlimited' ? '' : ' clienti') + ', costo al mese';
    part('pair').innerHTML = '<li><span class="chart-label">Sommati</span><span class="chart-track"><i class="is-workout" style="width:' + (a / sum * 100).toFixed(1) + '%"></i><i class="is-nutrition" style="width:' + (b / sum * 100).toFixed(1) + '%"></i></span><strong>' + euro(sum) + '</strong></li>' +
      '<li><span class="chart-label">Insieme</span><span class="chart-track"><i class="is-both" style="width:' + (both / sum * 100).toFixed(1) + '%"></i></span><strong>' + euro(both) + '</strong></li>';
    list.querySelector('[data-pair]').textContent = 'Con Allenamento + Nutrizione risparmi ' + euro(sum - both) + ' al mese rispetto alla somma dei due.';
    scopes.forEach(function (scope) { var card = list.querySelector('[data-plan=' + scope.key + ']'); card.querySelector('[data-each]').textContent = LIMITS[capacity] === Infinity ? 'Nessun limite di clienti' : euro(monthly(scope.key, capacity) / LIMITS[capacity]) + ' al mese per cliente, a piano pieno'; });
  }

  /** I testi sono qui, i prezzi no: li manda il server solo a chi può vederli. */
  function render(prices) {
    var pick = wanted || [null, 'monthly', null, bestFor(known === null ? 30 : known)];
    list.innerHTML = '<header class="section-heading"><h1 tabindex="-1">Scegli il piano per il tuo lavoro.</h1><p>Prezzi IVA inclusa. I tuoi clienti usano l’app senza pagare nulla.</p></header><p class="plan-ready">' + (link ? 'Ti abbiamo riconosciuto dal gestionale.' : 'Hai fatto l’accesso.') + ' Scegli il piano e vai al pagamento.</p>' +
      finder() + '<div class="plan-switches"><fieldset><legend>Dimensione del piano</legend><div class="plan-segment">' + capacities.map(function (item) { return radio('capacity', item[0], item[1], item[0] === pick[3]); }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Come vuoi pagare?</legend><div class="plan-segment">' + radio('billing', 'monthly', 'Ogni mese', pick[1] === 'monthly') + radio('billing', 'yearly', 'Ogni anno', pick[1] === 'yearly') + '</div></fieldset></div>' +
      '<div class="plan-grid">' + scopes.map(function (scope) { return '<article class="plan-card' + (scope.key === 'both' ? ' plan-card--full' : '') + (scope.key === pick[2] ? ' is-wanted' : '') + '" data-plan="' + scope.key + '"><h2>' + scope.name + '</h2><p>' + scope.lead + '</p><p class="plan-prices"><strong data-amount></strong> <span data-period></span><small data-hint></small><small data-each></small></p><button class="button ' + (scope.key === 'both' ? 'button--primary' : 'button--secondary') + '" type="button" data-buy>Scegli ' + scope.name + '</button><ul class="plan-features">' + scope.features.map(function (text) { return '<li>' + text + '</li>'; }).join('') + '</ul></article>'; }).join('') + '</div>' +
      reasons() + '<h2 class="plan-table-title">Cosa comprende ogni piano</h2><div class="plan-table" tabindex="0" role="region" aria-label="Confronto dei piani"><table><thead><tr><th scope="col">Funzione</th><th scope="col">Gratuito</th><th scope="col">Allenamento</th><th scope="col">Allenamento + Nutrizione</th><th scope="col">Nutrizione</th></tr></thead><tbody>' +
      rows.map(function (row) { return '<tr><th scope="row">' + row[0] + '</th>' + row.slice(1).map(function (cell) { return '<td>' + (cell === 1 ? '<span class="plan-yes">Sì</span>' : cell === 0 ? '<span class="plan-no">No</span>' : cell) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    var show = function () {
      scopes.forEach(function (scope) {
        var card = list.querySelector('[data-plan=' + scope.key + ']'), amount = prices[code(scope.key)], yearly = chosen('billing') === 'yearly';
        var month = prices[code(scope.key).replace('_yearly_', '_monthly_')];
        card.querySelector('[data-buy]').disabled = !amount;
        card.querySelector('[data-amount]').textContent = amount ? euro(amount) : 'Non disponibile';
        card.querySelector('[data-period]').textContent = amount ? (yearly ? 'all’anno' : 'al mese') : '';
        card.querySelector('[data-hint]').textContent = amount && yearly && month ? 'Pari a ' + euro(amount / 12) + ' al mese: risparmi il ' + Math.round((1 - amount / (month * 12)) * 100) + '%' : '';
      });
    };
    if (Object.keys(prices).length < 18) list.querySelectorAll('.plan-finder, .plan-reasons').forEach(function (node) { node.remove(); });
    else {
      list.querySelector('[data-count]').addEventListener('input', function (event) {
        list.querySelector('input[value=' + bestFor(Number(event.target.value)) + ']').checked = true;
        show();
      });
    }
    var complete = !!list.querySelector('.plan-finder'), showPrices = show;
    show = function () { showPrices(); if (complete) draw(prices); };
    list.querySelector('.plan-switches').addEventListener('change', function () { show(); });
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
