// Weight Wingman — minimum wrestling weight calculator
// All math runs in the page. Inputs are never sent anywhere.
(function (root) {
  'use strict';

  var FLOORS = { boys: 0.07, girls: 0.19 };
  var WEEKLY_RATE = 0.015; // of the starting weight, pro-rated by day
  var EPS = 1e-9;

  // One decimal, halves up. Guards against 128.05 being stored as 128.04999….
  function round1(x) {
    return Math.floor(x * 10 + 0.5 + EPS) / 10;
  }
  function fmt(x) {
    return round1(x).toFixed(1);
  }

  // weight in lb, bodyFat in percent, sex 'boys' | 'girls'
  function calculate(weight, bodyFat, sex) {
    var floor = FLOORS[sex];
    var lean = weight * (1 - bodyFat / 100);
    var atOrUnder = bodyFat / 100 <= floor + EPS;
    var minimum = atOrUnder ? weight : lean / (1 - floor);
    var perDay = weight * WEEKLY_RATE / 7;
    var days = atOrUnder ? 0 : Math.max(0, Math.ceil((weight - minimum) / perDay - EPS));

    // One row per full week above the minimum, then the day the minimum is first allowed.
    var rows = [];
    for (var n = 1; n * 7 < days; n++) {
      rows.push({ week: n, day: n * 7, weight: weight - perDay * n * 7 });
    }
    if (days > 0) rows.push({ week: Math.ceil(days / 7), day: days, weight: minimum });

    return { lean: lean, minimum: minimum, atOrUnder: atOrUnder, days: days, rows: rows };
  }

  var api = { calculate: calculate, round1: round1, fmt: fmt, FLOORS: FLOORS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.MWW = api;

  // ── Page wiring ──────────────────────────────────────────────────
  var form = document.getElementById('mww-form');
  if (!form) return;

  var $ = function (id) { return document.getElementById(id); };
  var weightEl = $('mww-weight'), fatEl = $('mww-fat'), dateEl = $('mww-date');
  var errEl = $('mww-error'), resultEl = $('mww-result');
  var minEl = $('mww-min'), noteEl = $('mww-note'), planEl = $('mww-plan');
  var tableWrap = $('mww-table-wrap'), tbody = $('mww-rows');

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function isoLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseLocal(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function longDate(d) {
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }
  function shortDate(d) {
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function num(el) { return parseFloat(String(el.value).replace(',', '.')); }

  dateEl.value = isoLocal(new Date());

  function fail(msg, el) {
    errEl.textContent = msg;
    el.setAttribute('aria-invalid', 'true');
    el.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errEl.textContent = '';
    [weightEl, fatEl, dateEl].forEach(function (el) { el.removeAttribute('aria-invalid'); });

    var weight = num(weightEl), fat = num(fatEl);
    var sex = form.querySelector('input[name="sex"]:checked').value;
    var start = parseLocal(dateEl.value);

    if (!(weight >= 50 && weight <= 500)) return fail('Enter a weight between 50 and 500 pounds.', weightEl);
    if (!(fat >= 1 && fat <= 60)) return fail('Enter a body fat percent between 1 and 60.', fatEl);
    if (!start) return fail('Pick a start date.', dateEl);

    var r = calculate(weight, fat, sex);
    minEl.textContent = fmt(r.minimum);

    if (r.atOrUnder) {
      noteEl.textContent = 'You are at or under the minimum body fat. Your state has a process for this. Ask your assessor.';
      noteEl.hidden = false;
      planEl.textContent = 'No descent: your minimum is your current weight.';
      tableWrap.hidden = true;
      tbody.innerHTML = '';
    } else {
      noteEl.hidden = true;
      var weeks = Math.floor(r.days / 7), extra = r.days % 7;
      var span = r.days + (r.days === 1 ? ' day' : ' days');
      if (weeks > 0) {
        span += ' (' + weeks + (weeks === 1 ? ' week' : ' weeks') +
          (extra ? ' and ' + extra + (extra === 1 ? ' day' : ' days') : '') + ')';
      }
      planEl.textContent = 'The descent takes ' + span + '. The first day you can be at ' +
        fmt(r.minimum) + ' lb is ' + longDate(addDays(start, r.days)) + '.';

      tbody.innerHTML = '';
      r.rows.forEach(function (row) {
        var tr = document.createElement('tr');
        [String(row.week), shortDate(addDays(start, row.day)), fmt(row.weight) + ' lb'].forEach(function (text, i) {
          var cell = document.createElement(i === 0 ? 'th' : 'td');
          if (i === 0) cell.scope = 'row';
          cell.textContent = text;
          tr.appendChild(cell);
        });
        tbody.appendChild(tr);
      });
      tableWrap.hidden = false;
    }

    resultEl.classList.add('has-result');
    if (typeof root.gtag === 'function') root.gtag('event', 'mww_calculate', { page: 'mww-calc' });
  });
})(typeof window !== 'undefined' ? window : this);
