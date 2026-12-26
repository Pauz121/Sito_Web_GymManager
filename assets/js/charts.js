(function (global) {
  'use strict';

  var euro = function (cents) { return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100); };
  /** Un pezzo di barra: larghezza in percentuale e tinta facoltativa. */
  var part = function (width, tone) { return width ? '<i data-size="' + Math.max(width, .8).toFixed(1) + '"' + (tone ? ' class="' + tone + '"' : '') + '></i>' : ''; };
  var row = function (label, bars, value, on) { return '<li' + (on ? ' class="is-on"' : '') + '><span class="chart-label">' + label + '</span><span class="chart-track">' + bars + '</span><strong>' + value + '</strong></li>'; };
  /** Le misure si applicano da qui: le regole di sicurezza della pagina vietano gli stili scritti nell'HTML. */
  function draw(list, html) {
    list.innerHTML = html;
    list.querySelectorAll('[data-size]').forEach(function (node) { node.style.width = node.dataset.size + '%'; });
  }
  global.AllenamiCharts = { euro: euro, part: part, row: row, draw: draw };
}(window));
