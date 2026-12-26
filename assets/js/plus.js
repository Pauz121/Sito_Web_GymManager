(function () {
  'use strict';

  var api = window.AllenamiAccount, charts = window.AllenamiCharts, euro = charts.euro;
  var find = function (name) { return document.querySelector('[data-plus-' + name + ']'); };
  var page = find('page'), message = find('message');
  var cancelled = new URLSearchParams(window.location.search).get('esito') === 'annullato';
  if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  find('login').href += '?vai=plus';

  // Area, funzione, compresa nel gratuito. Il grafico conta queste righe: cambiando l'elenco si aggiorna da solo.
  var features = [
    ['Allenamento', 'Schede create da te', true], ['Allenamento', 'Allenamento guidato con serie e recupero', true], ['Allenamento', 'Scheda su misura dal questionario', false],
    ['Nutrizione', 'Diete create da te', true], ['Nutrizione', 'Dieta su misura con i cibi che ti piacciono', false],
    ['Corsa', 'Corse con il GPS e percorso', true], ['Corsa', 'Record personali da 500 m a 20 km', false],
    ['Progressi', 'Peso, misure e foto', true], ['Progressi', 'Statistiche di allenamento fino a 12 settimane', false], ['Progressi', 'Andamento dei carichi per esercizio', false]
  ];
  var areas = features.reduce(function (list, item) { return list.includes(item[0]) ? list : list.concat(item[0]); }, []);
  // Esempi inventati, dichiarati come tali nella pagina.
  var weeks = { count: [2, 2, 3, 2, 3, 3, 4, 3], volume: [4200, 4600, 6900, 5100, 7300, 7700, 9800, 8100] };
  var loads = [40, 40, 42.5, 42.5, 45, 45, 47.5, 50];
  var records = [['24 novembre', '27:42'], ['3 novembre', '28:15'], ['12 ottobre', '29:05']];
  var number = function (value) { return new Intl.NumberFormat('it-IT').format(value); };

  function areaChart() {
    var most = Math.max.apply(null, areas.map(function (area) { return features.filter(function (item) { return item[0] === area; }).length; }));
    return areas.map(function (area) {
      var all = features.filter(function (item) { return item[0] === area; }), free = all.filter(function (item) { return item[2]; }).length;
      return charts.row(area, charts.part(free / most * 100, 'is-free') + charts.part((all.length - free) / most * 100, 'is-both'), 'da ' + free + ' a ' + all.length);
    }).join('');
  }
  /** Colonne con base a zero; il valore della colonna indicata si legge sotto il titolo. */
  function columns(values) {
    var top = Math.max.apply(null, values), step = 320 / values.length;
    return '<svg viewBox="0 0 320 150" role="img" aria-label="Esempio: ultime 8 settimane, da ' + number(values[0]) + ' a ' + number(values[values.length - 1]) + '"><line x1="0" x2="320" y1="149.5" y2="149.5"></line>' + values.map(function (value, index) {
      var height = value / top * 138, x = index * step + (step - 22) / 2, y = 149 - height;
      return '<g data-point="' + index + '"><rect class="hit" x="' + index * step + '" y="0" width="' + step + '" height="150"></rect><path d="M' + x + ' 149V' + (y + 4) + 'q0-4 4-4h14q4 0 4 4V149z"></path></g>';
    }).join('') + '</svg>';
  }
  function line(values) {
    var low = 37, high = 52, step = 256 / (values.length - 1), at = function (value, index) { return [52 + index * step, 140 - (value - low) / (high - low) * 128]; };
    return '<svg viewBox="0 0 320 150" role="img" aria-label="Esempio: carico in panca da ' + number(values[0]) + ' a ' + number(values[values.length - 1]) + ' chili">' + [40, 50].map(function (tick) { var y = at(tick, 0)[1]; return '<line x1="44" x2="320" y1="' + y + '" y2="' + y + '"></line><text x="0" y="' + (y + 4) + '">' + tick + ' kg</text>'; }).join('') +
      '<polyline points="' + values.map(function (value, index) { return at(value, index).join(','); }).join(' ') + '"></polyline>' + values.map(function (value, index) { var p = at(value, index); return '<g data-point="' + index + '"><rect class="hit" x="' + (p[0] - step / 2) + '" y="0" width="' + step + '" height="150"></rect><circle cx="' + p[0] + '" cy="' + p[1] + '" r="5"></circle></g>'; }).join('') + '</svg>';
  }
  /** Passando sopra (o toccando) un punto si legge il suo valore; uscendo torna l'ultimo. */
  function readable(box, values, describe) {
    var out = box.parentNode.querySelector('[data-readout]'), last = values.length - 1;
    var show = function (index) { out.textContent = describe(values[index], index); box.querySelectorAll('[data-point]').forEach(function (node) { node.classList.toggle('is-on', Number(node.dataset.point) === index); }); };
    box.onpointerover = function (event) { var node = event.target.closest('[data-point]'); if (node) show(Number(node.dataset.point)); };
    box.onpointerleave = function () { show(last); };
    show(last);
  }

  function card(plan, title, lead, wide, data) {
    var amount = data.prices[plan], yearly = plan === 'plus_yearly', month = data.prices.plus_monthly;
    return '<article class="plan-card' + (wide ? ' plan-card--full' : '') + '"><h2>' + title + '</h2><p>' + lead + '</p><p class="plan-prices"><strong>' + euro(amount) + '</strong> <span>' + (yearly ? 'all’anno' : 'al mese') + '</span><small>' +
      (yearly ? 'Pari a ' + euro(amount / 12) + ' al mese: risparmi il ' + Math.round((1 - amount / (month * 12)) * 100) + '%' : 'Pari a ' + euro(amount * 12) + ' in un anno') + '</small></p>' +
      '<button class="button ' + (wide ? 'button--primary' : 'button--secondary') + '" type="button" data-buy="' + plan + '">' + (data.trialDays ? 'Prova gratis ' + data.trialDays + ' giorni' : 'Attiva Plus') + '</button>' +
      '<p class="plan-small">' + (data.trialDays ? 'Oggi non paghi nulla. Dopo ' + data.trialDays + ' giorni ' + euro(amount) + (yearly ? ' all’anno' : ' al mese') + ', se non disdici prima.' : 'Hai già usato la prova gratuita: il pagamento parte subito.') + '</p></article>';
  }

  function render(data) {
    var added = features.filter(function (item) { return !item[2]; }).length;
    page.innerHTML = '<header class="section-heading"><h1 tabindex="-1">Un piano fatto per te, anche senza Trainer.</h1><p>Plus aggiunge ad Allenami scheda e dieta su misura, statistiche complete e record di corsa.</p></header>' +
      '<section class="plan-finder" aria-labelledby="aggiunge"><div><h2 id="aggiunge">Cosa aggiunge Plus</h2><p>' + added + ' funzioni in più, in ogni parte dell’app. Quelle gratuite restano tutte.</p><ul class="plan-features">' + features.filter(function (item) { return !item[2]; }).map(function (item) { return '<li>' + item[1] + '</li>'; }).join('') + '</ul></div>' +
      '<div><h3>Funzioni per area</h3><ul class="chart" data-chart="areas"></ul><p class="chart-legend"><span><i class="is-free"></i>Gratis</span><span><i></i>In più con Plus</span></p></div></section>' +
      '<div class="plan-grid plan-grid--two">' + card('plus_yearly', 'Plus, ogni anno', 'Per chi vuole allenarsi con costanza.', true, data) + card('plus_monthly', 'Plus, ogni mese', 'Per provarlo senza impegno lungo.', false, data) + '</div>' +
      '<h2 class="plan-table-title">Vedi se stai migliorando</h2><p class="plan-lead">Con il gratuito registri gli allenamenti. Con Plus vedi l’andamento. <strong>Grafici di esempio, con dati inventati.</strong></p><div class="plan-charts plan-charts--three">' +
      '<figure class="chart-card"><figcaption><strong>Le tue settimane</strong><span data-readout></span></figcaption><div class="plan-segment plan-segment--small"><label><input type="radio" name="metric" value="count" checked><span>Allenamenti</span></label><label><input type="radio" name="metric" value="volume"><span>Volume</span></label></div><div class="chart-plot" data-chart="weeks"></div></figure>' +
      '<figure class="chart-card"><figcaption><strong>Carico in panca</strong><span data-readout></span></figcaption><div class="chart-plot" data-chart="loads"></div></figure>' +
      '<figure class="chart-card"><figcaption><strong>Record sui 5 km</strong><span>I tuoi 3 tempi migliori</span></figcaption><ol class="chart-records">' + records.map(function (item) { return '<li><strong>' + item[1] + '</strong><span>' + item[0] + '</span></li>'; }).join('') + '</ol></figure></div>' +
      '<section class="plan-finder plan-finder--cost" aria-labelledby="quanto"><div><h2 id="quanto">Quanto spendi nel tempo</h2><p>Sposta il cursore sui mesi in cui pensi di usarlo.</p><label class="plan-range"><span class="sr-only">Numero di mesi</span><input type="range" min="1" max="24" value="12" data-months></label><p class="plan-count"><strong data-months-text></strong> <span data-months-word></span></p></div>' +
      '<div><h3>Spesa totale</h3><ul class="chart" data-chart="cost"></ul><p class="plan-advice" data-advice role="status"></p></div></section>' +
      '<h2 class="plan-table-title">Gratuito e Plus a confronto</h2><div class="plan-table plan-table--two" tabindex="0" role="region" aria-label="Confronto tra gratuito e Plus"><table><thead><tr><th scope="col">Funzione</th><th scope="col">Gratuito</th><th scope="col">Plus</th></tr></thead><tbody>' +
      features.map(function (item) { return '<tr><th scope="row">' + item[1] + '</th><td>' + (item[2] ? '<span class="plan-yes">Sì</span>' : '<span class="plan-no">No</span>') + '</td><td><span class="plan-yes">Sì</span></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="plan-lead plan-lead--note">Schede e diete su misura sono indicazioni generali, non un parere medico. Se un Trainer con un piano attivo ti segue su Allenami, non devi pagare nulla.</p>';
    var part = function (name) { return page.querySelector('[data-chart=' + name + ']'); };
    charts.draw(part('areas'), areaChart());
    var showWeeks = function () {
      var metric = page.querySelector('input[name=metric]:checked').value;
      part('weeks').innerHTML = columns(weeks[metric]);
      readable(part('weeks'), weeks[metric], function (value, index) { return 'Settimana ' + (index + 1) + ': ' + number(value) + (metric === 'count' ? ' allenamenti' : ' kg'); });
    };
    page.querySelectorAll('input[name=metric]').forEach(function (input) { input.addEventListener('change', showWeeks); });
    showWeeks();
    part('loads').innerHTML = line(loads);
    readable(part('loads'), loads, function (value, index) { return 'Settimana ' + (index + 1) + ': ' + number(value) + ' kg'; });
    var months = page.querySelector('[data-months]');
    var showCost = function () {
      var count = Number(months.value), monthly = data.prices.plus_monthly * count, yearly = data.prices.plus_yearly * Math.ceil(count / 12), most = Math.max(monthly, yearly);
      page.querySelector('[data-months-text]').textContent = count;
      page.querySelector('[data-months-word]').textContent = count === 1 ? 'mese' : 'mesi';
      charts.draw(part('cost'), charts.row('Ogni mese', charts.part(monthly / most * 100), euro(monthly), monthly < yearly) + charts.row('Ogni anno', charts.part(yearly / most * 100), euro(yearly), yearly <= monthly));
      page.querySelector('[data-advice]').textContent = yearly < monthly ? 'Con il pagamento annuale spendi ' + euro(monthly - yearly) + ' in meno.' : 'Per questo periodo conviene il pagamento mensile: spendi ' + euro(yearly - monthly) + ' in meno.';
    };
    months.addEventListener('input', showCost);
    showCost();
    page.querySelectorAll('[data-buy]').forEach(function (button) { button.addEventListener('click', function () { buy(button.dataset.buy); }); });
    find('locked').hidden = true; page.hidden = false; find('notes').hidden = false;
  }

  async function buy(plan) {
    var buttons = page.querySelectorAll('[data-buy]');
    buttons.forEach(function (item) { item.disabled = true; });
    message.textContent = 'Apro la pagina di pagamento…';
    try { api.goToStripe((await api.call('billing-checkout', { planCode: plan })).url); } catch (error) {
      message.textContent = error.message;
      if (error.status === 401) lock('Accedi di nuovo.', error.message, true);
      else buttons.forEach(function (item) { item.disabled = false; });
    }
  }
  function lock(title, reason, login) {
    page.hidden = true; page.replaceChildren(); find('notes').hidden = true; message.textContent = '';
    find('title').textContent = title; find('reason').textContent = reason;
    if (!login) { find('login').textContent = 'Vai alla tua area'; find('login').href = find('login').href.replace('?vai=plus', ''); }
    find('locked').hidden = false;
  }

  if (api.signedIn()) {
    message.textContent = 'Carico Plus…';
    api.call('billing-plans', { plus: true }).then(function (data) {
      if (data.hasTrainer) lock('Sei già seguito da un Trainer.', 'Le funzioni di Allenami sono comprese: non devi pagare nulla.');
      else if (data.subscribed) lock('Hai già Plus.', 'Trovi scadenza e disdetta nella tua area personale.');
      else { message.textContent = cancelled ? 'Pagamento annullato: non ti è stato addebitato nulla.' : ''; render(data); }
    }).catch(function (error) { lock(error.status === 401 ? 'Accedi di nuovo.' : 'Non posso mostrarti Plus.', error.message, error.status === 401); });
  }
}());
