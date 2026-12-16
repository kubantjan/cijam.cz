/* Načte program.json a vykreslí nejbližší jam a další úterky.
   Program se upravuje jen v program.json, tento soubor není potřeba měnit. */
(function () {
  var MODES = {
    silent: { label: 'Silent jam', desc: 'Bez hudby. Jen dech, kroky a podlaha.' },
    hudebnik: { label: 'Živá hudba', desc: 'V sále hraje hudebník a reaguje na tanec.' },
    playlist: { label: 'Playlist', desc: 'Pouštíme připravenou hudbu, mezi skladbami občas ticho.' },
    zruseno: { label: 'Jam nebude', desc: 'Tento týden se nekoná.' },
    nic: { label: 'Upřesníme', desc: 'Program na tento týden ještě doplníme.' }
  };
  var DAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
  var MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
  var WEEKS = 9;
  var DATA;

  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s || '').trim());
    return m ? new Date(+m[1], m[2] - 1, +m[3], 12) : null;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* Úterky od dneška (dnešní úterý se počítá až do 21:00), nejdřív od data startu. */
  function tuesdays(n) {
    var now = new Date(), d = new Date(now);
    d.setHours(12, 0, 0, 0);
    if (now.getDay() === 2 && now.getHours() >= 21) d.setDate(d.getDate() + 1);
    var st = parse(DATA.info.start);
    if (st && d < st) d = new Date(st);
    while (d.getDay() !== 2) d.setDate(d.getDate() + 1);
    var end = parse(DATA.info.end), out = [];
    for (var i = 0; i < n; i++) {
      if (end && d > end) break;
      out.push(new Date(d)); d.setDate(d.getDate() + 7);
    }
    return out;
  }
  function entry(d) {
    var e = (DATA.program || {})[iso(d)] || {};
    var mode = MODES[e.mode] ? e.mode : 'nic';
    return { mode: mode, who: e.who || '', host: e.host || '', note: e.note || '' };
  }
  function chip(m) {
    var c = el('span', 'chip m-' + m);
    c.appendChild(el('i'));
    c.appendChild(document.createTextNode(MODES[m].label));
    return c;
  }
  function whoText(e) {
    if (!e.who) return '';
    if (e.mode === 'hudebnik') return 'Hraje ' + e.who;
    if (e.mode === 'playlist') return 'Pouští ' + e.who;
    return e.who;
  }

  function season() {
    var st = parse(DATA.info.start), end = parse(DATA.info.end);
    if (!st || !end) return '';
    return 'od ' + st.getDate() + '. ' + MONTHS[st.getMonth()] + (st.getFullYear() !== end.getFullYear() ? ' ' + st.getFullYear() : '') +
      ' do ' + end.getDate() + '. ' + MONTHS[end.getMonth()] + ' ' + end.getFullYear();
  }

  function renderInfo() {
    DATA.info.season = season();
    document.querySelectorAll('[data-f]').forEach(function (n) {
      var k = n.getAttribute('data-f'), v = (DATA.info[k] || '').trim();
      if (!v) {
        if (k === 'name') return; // nechá výchozí nadpis
        var w = n.closest('[data-wrap]');
        if (w) w.hidden = true; else n.textContent = '';
        return;
      }
      if (k === 'contact' && /^[^@\s]+@[^@\s]+$/.test(v)) {
        n.textContent = '';
        var a = el('a', null, v); a.href = 'mailto:' + v; n.appendChild(a);
      } else {
        n.textContent = v;
      }
    });
  }

  function renderProgram() {
    var list = tuesdays(WEEKS), now = new Date();
    var box = document.getElementById('next-jam');
    box.textContent = '';
    if (!list.length) {
      box.appendChild(el('div', 'date', 'Sezóna skončila'));
      box.appendChild(el('p', 'desc', 'Další termíny tu oznámíme, jakmile je budeme znát.'));
      document.getElementById('weeks').textContent = '';
      return;
    }
    var first = list[0], e = entry(first);
    box.appendChild(el('div', 'floor m-' + e.mode));
    var st = parse(DATA.info.start);
    if (st && iso(first) === iso(st) && now < st) box.appendChild(el('span', 'eyebrow', 'Začínáme'));
    var label = (iso(now) === iso(first) ? 'Dnes, ' : 'Úterý ') + first.getDate() + '. ' + MONTHS[first.getMonth()] +
      (first.getFullYear() !== now.getFullYear() ? ' ' + first.getFullYear() : '');
    box.appendChild(el('div', 'date', label));
    var ml = el('div', 'mode-line');
    ml.appendChild(chip(e.mode));
    if (whoText(e)) ml.appendChild(el('span', 'who', whoText(e)));
    box.appendChild(ml);
    if (e.host && e.mode !== 'zruseno') box.appendChild(el('p', 'host', 'Hostuje ' + e.host));
    box.appendChild(el('p', 'desc', MODES[e.mode].desc));
    if (e.note) box.appendChild(el('p', 'note', e.note));

    var ul = document.getElementById('weeks');
    ul.textContent = '';
    list.slice(1).forEach(function (d) {
      var e = entry(d), li = el('li', e.mode === 'zruseno' ? 'cancel' : '');
      var dd = el('div', 'd', d.getDate() + '. ' + (d.getMonth() + 1) + '.');
      dd.appendChild(el('small', null, DAYS[d.getDay()]));
      var r = el('div', 'r');
      r.appendChild(chip(e.mode));
      if (whoText(e)) r.appendChild(el('span', 't', whoText(e)));
      if (e.host && e.mode !== 'zruseno') r.appendChild(el('span', 'h', 'hostuje ' + e.host));
      if (e.note) r.appendChild(el('span', 'n', e.note));
      li.appendChild(dd); li.appendChild(r); ul.appendChild(li);
    });
  }

  fetch('program.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      DATA = d; DATA.info = DATA.info || {}; DATA.program = DATA.program || {};
      renderInfo(); renderProgram();
    })
    .catch(function () {
      document.getElementById('next-jam').innerHTML = '<p class="desc">Program se teď nepodařilo načíst. Zkus stránku obnovit.</p>';
    });
})();
