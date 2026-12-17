/* Načte program.json a vykreslí příští jam (hero) a další úterky.
   Program se upravuje v Google Kalendáři (synchronizace do _data/program.json), tento soubor není potřeba měnit. */
(function () {
  var LANG = document.documentElement.lang === 'en' ? 'en' : 'cs';
  var T = {
    cs: {
      modes: {
        silent: { label: 'Silent jam', desc: 'Bez hudby. Jen dech, kroky a podlaha.' },
        hudebnik: { label: 'Živá hudba', desc: 'V sále hraje hudebník a reaguje na tanec.' },
        playlist: { label: 'Playlist', desc: 'Pouštíme připravenou hudbu, mezi skladbami občas ticho.' },
        zruseno: { label: 'Nekoná se', desc: 'Tento týden jam nebude.' },
        nic: { label: 'Hudbu upřesníme', desc: 'Jestli bude ticho, živá hudba nebo playlist, doplníme.' }
      },
      days: ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'],
      months: ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'],
      next: 'Příští jam', today: 'Dnes', tuesday: 'Úterý',
      on: 'Koná se', off: 'Nekoná se', tbd: 'Upřesníme',
      now: 'Právě probíhá', tonight: 'Dnes večer', tomorrow: 'Zítra',
      inDays: function (n) { return 'Za ' + n + ' ' + (n < 5 ? 'dny' : 'dní'); },
      plays: 'Hraje ', djs: 'Pouští ', hosts: 'Hostuje ',
      addCal: 'Přidat do kalendáře', map: 'Jak se tam dostat',
      over: 'Sezóna skončila', overDesc: 'Další termíny tu oznámíme, jakmile je budeme znát.',
      updated: 'Program aktualizován ',
      fail: 'Program se teď nepodařilo načíst. Zkus stránku obnovit.',
      calTitle: 'Úterní jam kontaktní improvizace', mapShort: 'Mapa',
      more: function (n, end) { return 'Všechny termíny do ' + this.date(end) + ' (' + n + ')'; },
      date: function (d, y) { return d.getDate() + '. ' + this.months[d.getMonth()] + (y ? ' ' + d.getFullYear() : ''); },
      short: function (d) { return d.getDate() + '. ' + (d.getMonth() + 1) + '.'; },
      stamp: function (d) { return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear(); },
      season: function (st, end) { return 'od ' + this.date(st, st.getFullYear() !== end.getFullYear()) + ' do ' + this.date(end, true); }
    },
    en: {
      modes: {
        silent: { label: 'Silent jam', desc: 'No music. Just breath, steps and the floor.' },
        hudebnik: { label: 'Live music', desc: 'A musician plays in the room and responds to the dance.' },
        playlist: { label: 'Playlist', desc: 'Prepared music, with occasional moments of silence.' },
        zruseno: { label: 'Cancelled', desc: 'There is no jam this week.' },
        nic: { label: 'Music to be announced', desc: 'Silent, live music or playlist: we will add it soon.' }
      },
      days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      next: 'Next jam', today: 'Today', tuesday: 'Tuesday',
      on: 'Happening', off: 'Cancelled', tbd: 'To be confirmed',
      now: 'Happening now', tonight: 'Tonight', tomorrow: 'Tomorrow',
      inDays: function (n) { return 'In ' + n + ' days'; },
      plays: 'Played by ', djs: 'Music by ', hosts: 'Hosted by ',
      addCal: 'Add to calendar', map: 'How to get there',
      over: 'The season is over', overDesc: 'We will announce new dates here as soon as we know them.',
      updated: 'Program updated ',
      fail: 'The program could not be loaded. Please refresh the page.',
      calTitle: 'Tuesday Contact Improvisation Jam', mapShort: 'Map',
      more: function (n, end) { return 'All dates until ' + this.date(end) + ' (' + n + ')'; },
      date: function (d, y) { return d.getDate() + ' ' + this.months[d.getMonth()] + (y ? ' ' + d.getFullYear() : ''); },
      short: function (d) { return d.getDate() + ' ' + this.months[d.getMonth()].slice(0, 3); },
      stamp: function (d) { return d.getDate() + ' ' + this.months[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); },
      season: function (st, end) { return 'from ' + this.date(st, st.getFullYear() !== end.getFullYear()) + ' to ' + this.date(end, true); }
    }
  }[LANG];
  var MODES = T.modes;
  var SHOWN = 6; /* kolik dalších úterků je vidět hned, zbytek je pod rozklikem */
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
  function info(k) { return ((LANG === 'en' && DATA.info_en && DATA.info_en[k]) || DATA.info[k] || '').trim(); }
  function times() {
    var m = /(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/.exec(DATA.info.time || '');
    return m ? [+m[1], +m[2], +m[3], +m[4]] : [18, 30, 20, 30];
  }
  function at(d, h, min) { var x = new Date(d); x.setHours(h, min, 0, 0); return x; }

  /* Úterky od dneška (dnešní se počítá do konce jamu), nejdřív od startu, do konce sezóny
     (bez konce sezóny nejvýš 26 týdnů). */
  function tuesdays() {
    var n = 26;
    var now = new Date(), t = times(), d = new Date(now);
    d.setHours(12, 0, 0, 0);
    if (now.getDay() === 2 && now >= at(now, t[2], t[3])) d.setDate(d.getDate() + 1);
    var st = parse(DATA.info.start), end = parse(DATA.info.end), out = [];
    if (st && d < st) d = new Date(st);
    while (d.getDay() !== 2) d.setDate(d.getDate() + 1);
    for (var i = 0; end ? d <= end : i < n; i++) {
      out.push(new Date(d)); d.setDate(d.getDate() + 7);
    }
    return out;
  }
  function entry(d) {
    var e = DATA.program[iso(d)];
    var host = (e && e.host) || '';
    if (LANG === 'en') host = host.replace(/ a /g, ' & ');
    return {
      exists: !!e,
      mode: e && MODES[e.mode] ? e.mode : 'nic',
      who: (e && e.who) || '', host: host, note: (e && e.note) || ''
    };
  }
  function status(e) { return e.mode === 'zruseno' ? 'off' : e.exists ? 'on' : 'tbd'; }
  function chip(m) {
    var c = el('span', 'chip m-' + m);
    c.appendChild(el('i'));
    c.appendChild(document.createTextNode(MODES[m].label));
    return c;
  }
  function badge(s) {
    var b = el('span', 'badge b-' + s);
    b.appendChild(el('i'));
    b.appendChild(document.createTextNode(T[s]));
    return b;
  }
  function whoText(e) {
    if (!e.who) return '';
    if (e.mode === 'hudebnik') return T.plays + e.who;
    if (e.mode === 'playlist') return T.djs + e.who;
    return e.who;
  }
  function when(d) {
    var now = new Date(), t = times(), s = at(d, t[0], t[1]), e = at(d, t[2], t[3]);
    if (now >= s && now < e) return T.now;
    if (iso(now) === iso(d)) return T.tonight;
    var days = Math.round((at(d, 12, 0) - at(now, 12, 0)) / 864e5);
    return days === 1 ? T.tomorrow : T.inDays(days);
  }
  function gcal(d) {
    var t = times();
    function stamp(h, m) { return iso(d).replace(/-/g, '') + 'T' + pad(h) + pad(m) + '00'; }
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(T.calTitle) +
      '&dates=' + stamp(t[0], t[1]) + '/' + stamp(t[2], t[3]) + '&ctz=Europe/Prague' +
      '&location=' + encodeURIComponent(DATA.info.place || '') +
      '&details=' + encodeURIComponent(location.origin + location.pathname);
  }
  function mapUrl() { return 'https://mapy.cz/zakladni?q=' + encodeURIComponent(DATA.info.place || ''); }

  function renderInfo() {
    var st = parse(DATA.info.start), end = parse(DATA.info.end);
    DATA.info.season = st && end ? T.season(st, end) : '';
    if (DATA.info_en) DATA.info_en.season = DATA.info.season;
    document.querySelectorAll('[data-f]').forEach(function (n) {
      var k = n.getAttribute('data-f'), v = info(k);
      if (!v) { var w = n.closest('[data-wrap]'); if (w) w.hidden = true; return; }
      if (k === 'contact' && /^[^@\s]+@[^@\s]+$/.test(v)) {
        n.textContent = '';
        var a = el('a', null, v); a.href = 'mailto:' + v; n.appendChild(a);
      } else n.textContent = v;
    });
    document.querySelectorAll('[data-map]').forEach(function (a) { a.href = mapUrl(); });
    var up = document.getElementById('updated');
    var ud = DATA.updated && new Date(DATA.updated);
    if (up && ud && !isNaN(ud)) { up.textContent = T.updated + T.stamp(ud); up.hidden = false; }
  }

  function renderNext(list) {
    var box = document.getElementById('next');
    box.textContent = '';
    if (!list.length) {
      box.appendChild(el('span', 'kicker', T.next));
      box.appendChild(el('div', 'big', T.over));
      box.appendChild(el('p', 'sub', T.overDesc));
      return;
    }
    var d = list[0], e = entry(d), s = status(e), now = new Date();
    box.className = 'next s-' + s;
    var top = el('div', 'next-top');
    top.appendChild(el('span', 'kicker', T.next));
    top.appendChild(badge(s));
    box.appendChild(top);
    var big = el('div', 'big');
    big.appendChild(el('span', 'day', iso(now) === iso(d) ? T.today : T.tuesday));
    big.appendChild(document.createTextNode(T.date(d, d.getFullYear() !== now.getFullYear())));
    box.appendChild(big);
    var line = el('p', 'sub');
    line.appendChild(el('b', 'count', when(d)));
    line.appendChild(document.createTextNode(' · ' + (DATA.info.time || '') + ' · ' + (DATA.info.place || '')));
    box.appendChild(line);
    if (s !== 'off') {
      var ml = el('div', 'mode-line');
      ml.appendChild(chip(e.mode));
      if (whoText(e)) ml.appendChild(el('span', 'who', whoText(e)));
      if (e.host) ml.appendChild(el('span', 'who', T.hosts + e.host));
      box.appendChild(ml);
    }
    if (e.note) box.appendChild(el('p', 'note', e.note));
    if (s !== 'off') {
      var act = el('div', 'actions');
      var a1 = el('a', 'btn primary', T.addCal); a1.href = gcal(d); a1.target = '_blank'; a1.rel = 'noopener';
      var a2 = el('a', 'btn ghost', T.map); a2.href = mapUrl(); a2.target = '_blank'; a2.rel = 'noopener';
      act.appendChild(a1); act.appendChild(a2);
      box.appendChild(act);
    }
  }

  /* Jeden úterek jako rozklikávací řádek: nahoře souhrn, po rozkliknutí detail a tlačítka. */
  function weekItem(d) {
    var e = entry(d), s = status(e), now = new Date();
    var li = el('li', 'wk s-' + s), det = el('details'), sum = el('summary');
    sum.appendChild(el('span', 'wk-date', T.short(d)));
    sum.appendChild(badge(s));
    var line = el('span', 'wk-sum');
    if (s !== 'off') {
      if (e.mode !== 'nic') line.appendChild(chip(e.mode));
      if (e.host) line.appendChild(el('span', 'wk-t', T.hosts + e.host));
    }
    sum.appendChild(line);
    det.appendChild(sum);

    var body = el('div', 'wk-body');
    body.appendChild(el('p', 'wk-full', T.days[d.getDay()] + ' ' + T.date(d, d.getFullYear() !== now.getFullYear()) +
      ' · ' + (DATA.info.time || '') + ' · ' + (DATA.info.place || '')));
    var ml = el('p', 'mode-line');
    ml.appendChild(chip(e.mode));
    ml.appendChild(el('span', 'wk-t', MODES[e.mode].desc));
    body.appendChild(ml);
    if (s !== 'off') {
      if (whoText(e)) body.appendChild(el('p', 'wk-t', whoText(e)));
      if (e.host) body.appendChild(el('p', 'wk-t', T.hosts + e.host));
    }
    if (e.note) body.appendChild(el('p', 'wk-n', e.note));
    if (s !== 'off') {
      var act = el('div', 'actions');
      var a1 = el('a', 'btn primary', T.addCal); a1.href = gcal(d); a1.target = '_blank'; a1.rel = 'noopener';
      var a2 = el('a', 'btn', T.mapShort); a2.href = mapUrl(); a2.target = '_blank'; a2.rel = 'noopener';
      act.appendChild(a1); act.appendChild(a2);
      body.appendChild(act);
    }
    det.appendChild(body);
    li.appendChild(det);
    return li;
  }

  /* Zbytek sezóny pod rozklikem, rozdělený po měsících. */
  function renderMore(rest) {
    var more = document.getElementById('more'), box = document.getElementById('more-list');
    box.textContent = '';
    more.hidden = !rest.length;
    if (!rest.length) return;
    more.querySelector('summary').textContent = T.more(rest.length, rest[rest.length - 1]);
    var ul = null, month = -1;
    rest.forEach(function (d) {
      if (d.getMonth() !== month) {
        month = d.getMonth();
        var name = T.months[month];
        if (LANG === 'cs') name = MONTHS_CS[month];
        box.appendChild(el('h3', 'month', name));
        ul = el('ul', 'weeks');
        box.appendChild(ul);
      }
      ul.appendChild(weekItem(d));
    });
  }
  var MONTHS_CS = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];

  function renderWeeks(list) {
    var ul = document.getElementById('weeks');
    ul.textContent = '';
    var rest = list.slice(1);
    rest.slice(0, SHOWN).forEach(function (d) { ul.appendChild(weekItem(d)); });
    renderMore(rest.slice(SHOWN));
    document.getElementById('program').hidden = list.length < 2;
  }

  fetch('/program.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      DATA = d; DATA.info = DATA.info || {}; DATA.program = DATA.program || {};
      renderInfo();
      var list = tuesdays();
      renderNext(list); renderWeeks(list);
    })
    .catch(function () {
      document.getElementById('next').innerHTML = '<p class="sub">' + T.fail + '</p>';
    });
})();
