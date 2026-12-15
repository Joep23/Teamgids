// Teamgids: de wedstrijdanalyse van de livestream, in de kleuren van de app.
// De cijfers maakt scripts\teamgids_export.py in korfbal-analyse, met dezelfde berekening als de
// wedstrijdposter: de app en de poster zeggen dus hetzelfde. Ze komen uit de gedeelde opslag
// (tabblad Wedstrijden van het Sheet; app.js haalt ze op en geeft ze hier door met zet) en, als
// daar voor dit team niets staat, uit wedstrijden.js.
// Dit bestand tekent alleen. De teksten staan in inhoud.js onder 'wedstrijd'.

(function () {
  'use strict';

  var VAST = (window.WEDSTRIJDEN || []).filter(bruikbaar);   // uit wedstrijden.js
  var LIJST = VAST;
  var T = (window.INHOUD && window.INHOUD.wedstrijd) || {};
  var doc = document;
  var NS = 'http://www.w3.org/2000/svg';
  var SLEUTEL = 'teamgids.wedstrijd.v1';
  var DELEN = ['overzicht', 'schoten', 'volhouden'];

  function $(kiezer) { return doc.querySelector(kiezer); }

  // Maakt een element; tekst gaat er altijd als platte tekst in (de namen komen uit een bestand).
  function maak(tag, eig) {
    var e = doc.createElement(tag);
    Object.keys(eig || {}).forEach(function (k) {
      var v = eig[k];
      if (k === 'class') { if (v) e.className = v; }
      else if (k === 'tekst') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) if (arguments[i] != null) e.append(arguments[i]);
    return e;
  }

  function svg(tag, eig, tekst) {
    var e = doc.createElementNS(NS, tag);
    Object.keys(eig || {}).forEach(function (k) { if (eig[k] != null) e.setAttribute(k, eig[k]); });
    if (tekst != null) e.textContent = tekst;
    return e;
  }

  // Of een wedstrijd alles heeft wat hier getekend wordt. Een uitslag uit de opslag kan van een
  // oudere versie van de analyse zijn; die mag de pagina niet laten vastlopen.
  function bruikbaar(x) {
    function lijst(v) { return Array.isArray(v); }
    try {
      return !!x && typeof x.id === 'string' && lijst(x.teams) && x.teams.length === 2 && x.teams.indexOf(x.focus) >= 0 &&
        lijst(x.tegels) && lijst(x.doelpunten) && lijst(x.beginEind) && !!x.veld && lijst(x.veld.ringen) &&
        !!x.soorten && lijst(x.soorten.rijen) && !!x.soorten.stip &&
        x.teams.every(function (t) { var s = x.schoten && x.schoten[t]; return !!s && lijst(s.stippen) && lijst(s.afstand); });
    } catch (e) { return false; }
  }

  function lees() {
    try { return JSON.parse(localStorage.getItem(SLEUTEL)) || {}; } catch (e) { return {}; }
  }
  function bewaar(w) {
    try { localStorage.setItem(SLEUTEL, JSON.stringify(w)); } catch (e) { /* dan onthoudt hij het niet */ }
  }

  // Getallen zoals op de poster: komma als decimaalteken, een echt minteken.
  function getal(x, dec) {
    if (x == null || isNaN(x)) return '–';
    return (Math.round(x * Math.pow(10, dec || 0)) / Math.pow(10, dec || 0)).toFixed(dec || 0).replace('.', ',').replace('-', '−');
  }

  var MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  function kortDatum(s) {
    var p = String(s || '').split('-').map(Number);
    return p.length === 3 && p[2] ? p[2] + ' ' + MAANDEN[p[1] - 1] : '';
  }

  var staat = lees();
  var w = null;             // de gekozen wedstrijd
  var deel = DELEN.indexOf(staat.deel) >= 0 ? staat.deel : 'overzicht';
  var schotTeam = null;     // het team waarvan het vak met schoten in beeld is
  var gebouwd = false;

  function team(i) { return w.teams[i]; }
  function naam(t) { return (w.namen && w.namen[t]) || t; }
  function kant(t) { return t === w.focus ? 'wij' : 'zij'; }
  function tegenstander() { return w.teams.filter(function (t) { return t !== w.focus; })[0]; }

  // Een stip in de kleur van het team, voor naast een naam (tekst krijgt nooit de teamkleur).
  function stip(t) { return maak('i', { class: 'wd-stip ' + kant(t), 'aria-hidden': 'true' }); }

  // De breedte waarin getekend wordt: zo blijven letters en stippen op elk scherm even groot.
  function breedteVan(vak) { return Math.max(260, Math.round(vak.clientWidth || 300)); }

  // ---------- Kop: keuze van de wedstrijd en de stand ----------

  function tekenKeus() {
    var vak = $('#wd-keus');
    vak.textContent = '';
    vak.hidden = LIJST.length < 2;
    // Een begeleider van beide teams ziet de wedstrijden van beide: dan staat het team erbij.
    var gemengd = LIJST.some(function (x) { return x.team !== LIJST[0].team; });
    LIJST.forEach(function (x) {
      var tegen = x.teams.filter(function (t) { return t !== x.focus; })[0];
      var datum = [kortDatum(x.datum), gemengd && x.team ? 'team ' + x.team : ''].filter(Boolean).join(' · ');
      vak.append(maak('button', {
        type: 'button', class: 'wd-chip', 'aria-pressed': String(x === w),
        onclick: function () { kies(x.id); }
      }, maak('span', { tekst: 'tegen ' + ((x.namen && x.namen[tegen]) || tegen) }), datum ? maak('small', { tekst: datum }) : null,
        x.concept ? maak('small', { class: 'wd-concept-merk', tekst: 'nog niet zichtbaar' }) : null));
    });
  }

  // Een concept (nieuw uit de analyse) zien alleen begeleiders, tot een van hen het aan het team
  // laat zien. Wat de knop doet, zet app.js met concept().
  var conceptActie = null;
  function tekenConcept() {
    var vak = $('#wd-concept');
    if (!vak) return;
    vak.textContent = '';
    vak.hidden = !w.concept;
    if (!w.concept) return;
    vak.append(maak('p', { tekst: T.concept || 'Alleen begeleiders zien deze wedstrijd. Kijk hem na en laat hem dan aan het team zien.' }));
    if (conceptActie) {
      vak.append(maak('button', { type: 'button', class: 'knop smal', tekst: T.conceptKnop || 'Laat het team zien',
        onclick: function () { conceptActie(w); } }));
    }
  }

  function tekenScore() {
    var vak = $('#wd-score');
    vak.textContent = '';
    if (w.ondertitel) vak.append(maak('p', { class: 'wd-sub', tekst: w.ondertitel }));
    var eind = w.eind || [null, null];
    vak.append(maak('div', { class: 'wd-stand', role: 'group', 'aria-label': naam(team(0)) + ' ' + eind[0] + ', ' + naam(team(1)) + ' ' + eind[1] },
      maak('span', { class: 'wd-ploeg' }, stip(team(0)), maak('span', { tekst: naam(team(0)) })),
      maak('b', { class: 'wd-getal', tekst: eind[0] == null ? '–' : String(eind[0]) }),
      maak('span', { class: 'wd-streep', 'aria-hidden': 'true', tekst: '–' }),
      maak('b', { class: 'wd-getal', tekst: eind[1] == null ? '–' : String(eind[1]) }),
      maak('span', { class: 'wd-ploeg rechts' }, maak('span', { tekst: naam(team(1)) }), stip(team(1)))));
    if (w.rust) vak.append(maak('p', { class: 'wd-rust', tekst: 'rust ' + w.rust[0] + '–' + w.rust[1] }));
  }

  // ---------- Overzicht: de statistieken ----------

  function legenda() {
    return maak('p', { class: 'wd-legenda' },
      maak('span', null, stip(team(0)), naam(team(0))), maak('span', null, stip(team(1)), naam(team(1))));
  }

  // De kerncijfers als rijen zoals op tv: links het thuisteam, rechts de tegenstander, de betere vet,
  // eronder een dunne balk verdeeld naar hun aandeel (bij 'lager is beter' omgekeerd, zoals op de poster).
  function tegels() {
    var lijst = maak('div', { class: 'wd-vs' });
    w.tegels.forEach(function (tg) {
      var balk = maak('div', { class: 'wd-balk', 'aria-hidden': 'true' });
      if (tg.aandeel != null) {
        var a = maak('i', { class: kant(team(0)) }), b = maak('i', { class: kant(team(1)) });
        a.style.flexGrow = tg.aandeel;
        b.style.flexGrow = 1 - tg.aandeel;
        balk.append(a, b);
      } else balk.classList.add('leeg');
      var beter = tg.beter == null ? 'gelijk' : naam(team(tg.beter)) + ' beter';
      lijst.append(maak('div', {
        class: 'wd-vsrij', role: 'group',
        'aria-label': tg.kop + (tg.noot ? ' (' + tg.noot + ')' : '') + ': ' + naam(team(0)) + ' ' + tg.tekst[0] + ', ' +
          naam(team(1)) + ' ' + tg.tekst[1] + ', ' + beter
      },
        maak('b', { class: 'wd-vswaarde' + (tg.beter === 0 ? ' beter' : '') , tekst: tg.tekst[0] }),
        maak('p', { class: 'wd-vskop' }, maak('b', { tekst: tg.kop }), tg.noot ? maak('small', { tekst: tg.noot }) : null),
        maak('b', { class: 'wd-vswaarde rechts' + (tg.beter === 1 ? ' beter' : ''), tekst: tg.tekst[1] }),
        balk));
    });
    return lijst;
  }

  // De langste reeks doelpunten van één team (uit de export, zoals op de poster).
  function voorsprong(vak, uit) {
    var goals = w.doelpunten || [];
    if (!goals.length) { uit.textContent = 'Geen scoreverloop voor deze wedstrijd.'; return; }
    var half = w.helftMinuten || 25, einde = 2 * half;
    var marges = goals.map(function (g) { return g.stand[0] - g.stand[1]; });
    var laag = Math.min(Math.min.apply(null, marges), -1), hoog = Math.max(Math.max.apply(null, marges), 1);
    // De langste reeks (bijvoorbeeld 'HKC: 4 op rij') staat er sinds 15 december 2026 niet meer bij: JP wilde hem weg.
    var reeks = null;
    var ruimte = [1.3, 1.3];                       // boven (eerste team) en onder (tweede team)
    if (reeks) ruimte[reeks.team === team(0) ? 0 : 1] = 2.4;
    var boven = hoog + ruimte[0], onder = laag - ruimte[1];

    var W = breedteVan(vak), H = 216;
    var L = 22, R = 48, Tp = 22, O = 22;
    function x(m) { return L + m / einde * (W - L - R); }
    function y(v) { return Tp + (boven - v) / (boven - onder) * (H - Tp - O); }

    var rust = null;
    goals.forEach(function (g) { if (g.helft === 1) rust = g.stand; });
    rust = rust || [0, 0];
    var eind = goals[goals.length - 1].stand;

    var tek = svg('svg', {
      width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'wd-svg', role: 'img', tabindex: '0',
      'aria-label': 'Voorsprong door de wedstrijd: rust ' + rust[0] + '–' + rust[1] + ', eind ' + eind[0] + '–' + eind[1] +
        (reeks ? ', ' + naam(reeks.team) + ' scoorde ' + (reeks.tot - reeks.van + 1) + ' keer op rij' : '') +
        '. Pijltjestoetsen tonen een ander doelpunt.'
    });

    // raster: elke stap van 1 (of 2 bij een groot verschil), de getallen zonder min: het is een voorsprong
    var stap = hoog - laag <= 8 ? 1 : 2;
    for (var v = Math.ceil(onder); v <= Math.floor(boven); v++) {
      if (v % stap) continue;
      tek.append(svg('line', { x1: L, x2: x(einde), y1: y(v), y2: y(v), class: v === 0 ? 'wd-nul' : 'wd-raster' }));
      tek.append(svg('text', { x: L - 7, y: y(v) + 4, 'text-anchor': 'end', class: 'wd-as' }, String(Math.abs(v))));
    }
    for (var m = 0; m <= einde; m += 10) {
      tek.append(svg('text', { x: x(m), y: H - 5, 'text-anchor': 'middle', class: 'wd-as' }, String(m)));
    }

    // het vlak in de kleur van wie voorstaat, per stuk tussen twee doelpunten
    var tijden = [0].concat(goals.map(function (g) { return g.minuut; })).concat([einde]);
    var niveaus = [0].concat(marges);
    ['wij', 'zij'].forEach(function (k, i) {
      var t = team(i), d = 'M' + x(0) + ' ' + y(0);
      for (var j = 0; j < niveaus.length; j++) {
        var n = i === 0 ? Math.max(niveaus[j], 0) : Math.min(niveaus[j], 0);
        d += 'L' + x(tijden[j]) + ' ' + y(n) + 'L' + x(tijden[j + 1]) + ' ' + y(n);
      }
      d += 'L' + x(einde) + ' ' + y(0) + 'Z';
      tek.append(svg('path', { d: d, class: 'wd-vlak ' + kant(t) }));
    });
    tek.append(svg('line', { x1: x(half), x2: x(half), y1: Tp - 2, y2: H - O, class: 'wd-rustlijn' }));
    tek.append(svg('text', { x: x(half), y: Tp - 8, 'text-anchor': 'middle', class: 'wd-label' }, 'rust ' + rust[0] + '–' + rust[1]));

    var lijn = 'M' + x(0) + ' ' + y(0);
    for (var j = 0; j < niveaus.length; j++) lijn += 'L' + x(tijden[j]) + ' ' + y(niveaus[j]) + 'L' + x(tijden[j + 1]) + ' ' + y(niveaus[j]);
    tek.append(svg('path', { d: lijn, class: 'wd-trap' }));

    // wie staat voor: linksboven en linksonder, in het vlak
    tek.append(svg('text', { x: L + 4, y: Tp + 9, class: 'wd-hoek' }, naam(team(0)) + ' voor'));
    tek.append(svg('text', { x: L + 4, y: H - O - 5, class: 'wd-hoek' }, naam(team(1)) + ' voor'));

    if (reeks) {
      var xa = x(goals[reeks.van].minuut), xb = x(goals[reeks.tot].minuut);
      var stuk = marges.slice(Math.max(reeks.van - 1, 0), reeks.tot + 1);
      var thuis = reeks.team === team(0);
      var yr = thuis ? y(Math.max.apply(null, stuk) + 0.8) : y(Math.min.apply(null, stuk) - 0.8);
      tek.append(svg('path', { d: 'M' + xa + ' ' + (yr - 4) + 'V' + (yr + 4) + 'M' + xa + ' ' + yr + 'H' + xb + 'M' + xb + ' ' + (yr - 4) + 'V' + (yr + 4), class: 'wd-haak' }));
      tek.append(svg('text', { x: xb, y: thuis ? yr - 7 : yr + 15, 'text-anchor': 'end', class: 'wd-label' },
        naam(reeks.team) + ': ' + (reeks.tot - reeks.van + 1) + ' op rij'));
    }

    var richel = svg('line', { y1: Tp - 2, y2: H - O, class: 'wd-richel', visibility: 'hidden' });
    tek.append(richel);
    var stippen = goals.map(function (g, i) {
      var c = svg('circle', { cx: x(g.minuut), cy: y(marges[i]), r: 4, class: 'wd-punt ' + kant(g.team) });
      tek.append(c);
      return c;
    });
    var laatst = goals.length - 1;
    var eindTekst = svg('text', { x: x(einde) + 6, y: y(marges[laatst]) - 3, class: 'wd-label' });
    eindTekst.append(svg('tspan', { x: x(einde) + 6 }, 'eind'), svg('tspan', { x: x(einde) + 6, dy: 13 }, eind[0] + '–' + eind[1]));
    tek.append(eindTekst);

    var gekozen = laatst;
    function toon(i) {
      gekozen = i;
      stippen.forEach(function (c, j) { c.setAttribute('r', j === i ? 6.5 : 4); });
      richel.setAttribute('x1', x(goals[i].minuut));
      richel.setAttribute('x2', x(goals[i].minuut));
      richel.setAttribute('visibility', 'visible');
      var g = goals[i];
      uit.textContent = 'Minuut ' + Math.max(1, Math.ceil(g.minuut)) + ': ' + g.stand[0] + '–' + g.stand[1] + ', doelpunt ' + naam(g.team);
    }
    function dichtstbij(ev) {
      var vlak = tek.getBoundingClientRect();
      var px = (ev.clientX - vlak.left) * W / vlak.width, beste = 0;
      goals.forEach(function (g, i) { if (Math.abs(x(g.minuut) - px) < Math.abs(x(goals[beste].minuut) - px)) beste = i; });
      return beste;
    }
    tek.addEventListener('pointerdown', function (ev) { toon(dichtstbij(ev)); });
    tek.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse' || ev.buttons) toon(dichtstbij(ev)); });
    tek.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft' && gekozen > 0) { ev.preventDefault(); toon(gekozen - 1); }
      if (ev.key === 'ArrowRight' && gekozen < laatst) { ev.preventDefault(); toon(gekozen + 1); }
    });
    vak.append(tek);
    toon(laatst);
  }

  // '1 op 3,2  ·  raak 20%' als twee korte regels onder elkaar.
  function regels(tekst) {
    var vak = maak('small');
    String(tekst || '').split('·').forEach(function (deel_, i) {
      if (i) vak.append(maak('br'));
      vak.append(deel_.trim());
    });
    return vak;
  }

  function duels() {
    if (!w.duels || w.duels.length !== 2) return null;
    var lijst = maak('div', { class: 'wd-duels' });
    w.duels.forEach(function (d) {
      var a = d[team(0)], b = d[team(1)];
      var winst = a.doelpunten > b.doelpunten ? 0 : b.doelpunten > a.doelpunten ? 1 : -1;
      lijst.append(maak('div', { class: 'wd-duel' },
        maak('div', { class: 'wd-kant' }, maak('b', null, stip(team(0)), team(0) + ' ' + a.vak), regels(a.regel)),
        maak('div', { class: 'wd-uitslag' },
          maak('b', { class: winst === 0 ? 'beter' : '', tekst: a.doelpunten == null ? '–' : String(a.doelpunten) }),
          maak('span', { 'aria-hidden': 'true', tekst: '–' }),
          maak('b', { class: winst === 1 ? 'beter' : '', tekst: b.doelpunten == null ? '–' : String(b.doelpunten) })),
        maak('div', { class: 'wd-kant rechts' }, maak('b', null, team(1) + ' ' + b.vak, stip(team(1))), regels(b.regel))));
    });
    return lijst;
  }

  function watValtOp() {
    var p = w.watValtOp || { punten: [] };
    var lijst = maak('ol', { class: 'wd-punten' });
    p.punten.forEach(function (punt) {
      lijst.append(maak('li', null, maak('p', { tekst: punt.tekst }),
        punt.aanleiding ? maak('p', { class: 'wd-aanleiding', tekst: (T.aanleiding || 'Mogelijke aanleiding: ') + punt.aanleiding }) : null));
    });
    return maak('section', { class: 'paneel', 'aria-labelledby': 'wd-k-op' },
      maak('h2', { id: 'wd-k-op', tekst: 'Wat valt op' }),
      lijst);
  }

  function tekenOverzicht(vak) {
    var grafiek = maak('div', { class: 'wd-grafiek' });
    var uit = maak('p', { class: 'wd-uit', 'aria-live': 'polite' });
    var duel = duels();
    vak.append(
      maak('section', { class: 'paneel', 'aria-labelledby': 'wd-k-stat' },
        maak('h2', { id: 'wd-k-stat', tekst: 'Statistieken' }),
        legenda(),
        tegels(),
        maak('h3', { class: 'dagkop', tekst: 'De voorsprong door de wedstrijd' }),
        grafiek, uit,
        duel ? maak('h3', { class: 'dagkop', tekst: 'Per vak van vier' }) : null,
        duel ? maak('p', { class: 'wd-noot', tekst: 'Wie tegenover elkaar stond. 1 op … = een doelpunt uit zoveel aanvallen.' }) : null,
        duel));
    // 'Wat valt op' staat sinds 15 december 2026 niet meer in het overzicht (JP); watValtOp() bestaat nog.
    voorsprong(grafiek, uit);
  }

  // ---------- Schoten: waar wordt er geschoten? ----------

  function vak20(vak, t) {
    var v = w.veld, s = w.schoten[t];
    var W = breedteVan(vak);
    var B = v.halveBreedte, A = v.achterlijn, M = v.middellijn;
    var schaal = (W - 8) / (2 * B);
    var Tp = 18, O = 18;
    var H = Math.round(Tp + (A + M) * schaal + O);
    function x(m) { return W / 2 + m * schaal; }
    function y(m) { return Tp + (A - m) * schaal; }

    var doel = s.stippen.filter(function (p) { return p[2]; }).length;
    var tek = svg('svg', {
      width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'wd-svg wd-veld', role: 'img',
      'aria-label': 'Het vak van ' + naam(t) + ': ' + s.stippen.length + ' kansen met een plek, waarvan ' + doel + ' doelpunten.'
    });
    var id = 'wd-veldrand-' + t.replace(/[^\w-]/g, '');
    var clip = svg('clipPath', { id: id });
    clip.append(svg('rect', { x: x(-B), y: y(A), width: 2 * B * schaal, height: (A + M) * schaal }));
    var defs = svg('defs');
    defs.append(clip);
    tek.append(defs);
    tek.append(svg('rect', { x: x(-B), y: y(A), width: 2 * B * schaal, height: (A + M) * schaal, class: 'wd-veldvlak' }));
    v.ringen.forEach(function (r) {
      tek.append(svg('circle', { cx: x(0), cy: y(0), r: r * schaal, class: 'wd-ring', 'clip-path': 'url(#' + id + ')' }));
    });
    [0, -v.cirkel].forEach(function (c) {
      tek.append(svg('circle', { cx: x(0), cy: y(c), r: v.cirkel * schaal, class: 'wd-cirkel' }));
    });
    tek.append(svg('text', { x: W / 2, y: Tp - 6, 'text-anchor': 'middle', class: 'wd-hoek' }, 'achterlijn'));
    tek.append(svg('text', { x: W / 2, y: H - 4, 'text-anchor': 'middle', class: 'wd-hoek' }, 'middellijn'));

    // eerst de missers, de doelpunten erbovenop
    s.stippen.filter(function (p) { return !p[2]; }).forEach(function (p) {
      tek.append(svg('circle', { cx: x(p[0]), cy: y(p[1]), r: 4, class: 'wd-mis ' + kant(t) }));
    });
    s.stippen.filter(function (p) { return p[2]; }).forEach(function (p) {
      tek.append(svg('circle', { cx: x(p[0]), cy: y(p[1]), r: 5, class: 'wd-raak ' + kant(t) }));
    });
    tek.append(svg('circle', { cx: x(0), cy: y(0), r: 3.5, class: 'wd-paal' }));
    tek.append(svg('text', { x: x(0) + 7, y: y(0) - 5, class: 'wd-veldtekst' }, 'korf'));
    [v.cirkel].concat(v.ringen).forEach(function (r) {
      tek.append(svg('text', { x: x(0) + 3, y: y(-r) + 12, class: 'wd-veldtekst' }, getal(r, r % 1 ? 1 : 0) + ' m'));
    });
    vak.append(tek);
  }

  function afstandTabel() {
    var kop = w.schoten[team(0)].afstand.map(function (b) { return b.naam; });
    var tabel = maak('table', { class: 'wd-afstand' });
    var rij = maak('tr', null, maak('th', { scope: 'col' }, maak('span', { class: 'onzichtbaar', tekst: 'Team' })));
    kop.forEach(function (k) { rij.append(maak('th', { scope: 'col', tekst: k })); });
    tabel.append(maak('thead', null, rij));
    var body = maak('tbody');
    w.teams.forEach(function (t) {
      var r = maak('tr', null, maak('th', { scope: 'row' }, stip(t), t));
      w.schoten[t].afstand.forEach(function (b) {
        r.append(maak('td', null, maak('b', { tekst: b.tekst }), maak('small', { tekst: b.doelpunten + ' van ' + b.kansen })));
      });
      body.append(r);
    });
    tabel.append(body);
    return tabel;
  }

  function schotsoorten() {
    var so = w.soorten;
    var hoogste = 0;
    so.rijen.forEach(function (r) {
      w.teams.forEach(function (t) { var c = r.teams[t]; if (c.kansen) hoogste = Math.max(hoogste, 100 * c.doelpunten / c.kansen); });
    });
    var top = Math.max(60, Math.ceil(hoogste / 20) * 20);
    var lijst = maak('div', { class: 'wd-soorten' });
    so.rijen.forEach(function (r) {
      var groep = maak('div', { class: 'wd-soort' }, maak('p', { class: 'wd-soortnaam', tekst: r.naam }));
      var banen = maak('div', { class: 'wd-banen' });
      w.teams.forEach(function (t) {
        var c = r.teams[t];
        var baan = maak('span', { class: 'wd-baan' });
        if (c.kansen) {
          var staaf = maak('i', { class: kant(t) });
          staaf.style.width = Math.max(1, 100 * c.doelpunten / c.kansen / top * 100) + '%';
          baan.append(staaf);
        }
        banen.append(maak('div', { class: 'wd-soortrij' }, maak('span', { class: 'wd-wie', tekst: t }), baan,
          maak('span', { class: 'wd-hoeveel' }, c.kansen ? maak('b', { tekst: c.tekst }) : null,
            maak('small', { tekst: c.kansen ? c.doelpunten + ' van ' + c.kansen : 'geen kansen' }))));
      });
      var streep = maak('span', { class: 'wd-league', title: 'Korfbal League ' + getal(r.league, 1) + '%' });
      streep.style.setProperty('--plek', String(r.league / top));
      banen.append(streep);
      groep.append(banen);
      lijst.append(groep);
    });
    var stip_ = w.teams.filter(function (t) { return so.stip[t]; }).map(function (t) { return t + ' ' + so.stip[t]; });
    return maak('section', { class: 'paneel', 'aria-labelledby': 'wd-k-soort' },
      maak('h2', { id: 'wd-k-soort', tekst: 'Raak per schotsoort' }),
      maak('p', { class: 'wd-noot' }, maak('span', { class: 'wd-leaguesleutel', 'aria-hidden': 'true' }),
        'streepje = Korfbal League' + (stip_.length ? ' · van de stip: ' + stip_.join(', ') + ' raak' : '')),
      lijst);
  }

  function tekenSchoten(vak) {
    if (!schotTeam || w.teams.indexOf(schotTeam) < 0) schotTeam = w.focus;
    var keus = maak('div', { class: 'dagkeus', role: 'group', 'aria-label': 'Van welk team' });
    var veld = maak('div', { class: 'wd-grafiek' });
    var tal = maak('p', { class: 'wd-noot' });
    function zet(t) {
      schotTeam = t;
      keus.querySelectorAll('button').forEach(function (k) { k.setAttribute('aria-pressed', String(k.dataset.team === t)); });
      veld.textContent = '';
      vak20(veld, t);
      var s = w.schoten[t];
      tal.textContent = s.stippen.length === s.kansen ? 'Alle ' + s.kansen + ' kansen staan op het vak.'
        : s.stippen.length + ' van de ' + s.kansen + ' kansen staan op het vak; van de rest is de plek niet bekend.';
    }
    w.teams.forEach(function (t) {
      keus.append(maak('button', { type: 'button', 'data-team': t, onclick: function () { zet(t); } }, stip(t), naam(t)));
    });
    vak.append(
      maak('section', { class: 'paneel', 'aria-labelledby': 'wd-k-waar' },
        maak('h2', { id: 'wd-k-waar', tekst: 'Waar wordt er geschoten?' }),
        keus,
        sleutels([
          [maak('span', { class: 'wd-sleutel' }), 'raak (doelpunt)'],
          [maak('span', { class: 'wd-sleutel licht' }), 'mis']
        ], true),
        veld, tal,
        maak('h3', { class: 'dagkop', tekst: 'Raak per afstand tot de paal' }),
        afstandTabel()),
      schotsoorten());
    zet(schotTeam);
  }

  // ---------- Volhouden: de laatste 10 minuten van de helften tegen de eerste 10 ----------

  function snelheid(vak, uit) {
    var s = w.snelheid;
    var blok = s.blokMinuten, half = s.helftMinuten, perHelft = Math.round(half / blok), einde = 2 * half;
    var hoogste = 0, laagste = Infinity;
    w.teams.forEach(function (t) { Object.keys(s.teams[t] || {}).forEach(function (k) { hoogste = Math.max(hoogste, s.teams[t][k]); laagste = Math.min(laagste, s.teams[t][k]); }); });
    // Ingezoomd: de as loopt rond de waarden en begint niet bij nul, anders is een verschil van een paar
    // procent niet te zien. De ruimte is minstens 12% van de hoogste waarde, zodat gelijk er gelijk uit blijft zien.
    var ruimte = Math.max(hoogste - laagste, 0.12 * hoogste, 0.5), midden = (hoogste + laagste) / 2;
    var stapY = ruimte * 2.2 > 4 ? 1 : 0.5;
    var bodemY = Math.max(0, Math.floor((midden - ruimte * 1.1) / stapY) * stapY);
    var topY = Math.ceil((midden + ruimte * 1.1) / stapY) * stapY;

    var W = breedteVan(vak), H = 176;
    var L = 30, R = 10, Tp = 10, O = 22;
    function x(m) { return L + m / einde * (W - L - R); }
    function y(v) { return Tp + (topY - v) / (topY - bodemY) * (H - Tp - O); }

    var tek = svg('svg', {
      width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'wd-svg', role: 'img', tabindex: '0',
      'aria-label': 'Loopsnelheid per 5 minuten in km/u. ' + w.teams.map(function (t) { return naam(t) + ' ' + (s.tekst[t] || ''); }).join(', ') +
        '. Pijltjestoetsen tonen een ander blok.'
    });
    for (var h = 1; h <= 2; h++) {
      tek.append(svg('rect', { x: x(h * half - 10), y: Tp, width: x(h * half) - x(h * half - 10), height: H - Tp - O, class: 'wd-laatste' }));
      tek.append(svg('text', { x: (x(h * half - 10) + x(h * half)) / 2, y: H - O - 6, 'text-anchor': 'middle', class: 'wd-veldtekst' }, 'laatste 10'));
    }
    for (var v = bodemY; v <= topY + 1e-9; v += stapY) {
      tek.append(svg('line', { x1: L, x2: x(einde), y1: y(v), y2: y(v), class: v === 0 ? 'wd-nul' : 'wd-raster' }));
      tek.append(svg('text', { x: L - 7, y: y(v) + 4, 'text-anchor': 'end', class: 'wd-as' }, getal(v, stapY < 1 ? 1 : 0)));
    }
    for (var m = 0; m <= einde; m += 10) tek.append(svg('text', { x: x(m), y: H - 5, 'text-anchor': 'middle', class: 'wd-as' }, String(m)));
    tek.append(svg('line', { x1: x(half), x2: x(half), y1: Tp, y2: H - O, class: 'wd-rustlijn' }));

    var richel = svg('line', { y1: Tp, y2: H - O, class: 'wd-richel', visibility: 'hidden' });
    tek.append(richel);
    var punten = [];       // per blok de stippen, om op te lichten
    var einden = [];
    w.teams.forEach(function (t) {
      var reeks = s.teams[t] || {};
      for (var hf = 0; hf < 2; hf++) {
        var pts = [];
        for (var b = hf * perHelft; b < (hf + 1) * perHelft; b++) if (reeks[b] != null) pts.push([b, reeks[b]]);
        if (!pts.length) continue;
        tek.append(svg('polyline', { points: pts.map(function (p) { return x(p[0] * blok + blok / 2) + ',' + y(p[1]); }).join(' '), class: 'wd-lijn ' + kant(t) }));
        pts.forEach(function (p) {
          var c = svg('circle', { cx: x(p[0] * blok + blok / 2), cy: y(p[1]), r: 3.5, class: 'wd-punt ' + kant(t) });
          tek.append(c);
          (punten[p[0]] = punten[p[0]] || []).push(c);
        });
        if (hf === 1 || !einden.some(function (e) { return e.t === t; })) {
          var l = pts[pts.length - 1];
          einden = einden.filter(function (e) { return e.t !== t; });
          einden.push({ t: t, x: x(l[0] * blok + blok / 2), y: y(l[1]) });
        }
      }
    });
    // De namen stonden tot 15 december 2026 ook aan het eind van de lijnen (DH, HKC), over de laatste
    // stippen heen; de legenda boven de grafiek zegt al welke kleur wie is.

    var blokken = [];
    for (var bb = 0; bb < 2 * perHelft; bb++) if (punten[bb]) blokken.push(bb);
    var standaard = w.teams.map(function (t) { return t + ' ' + (s.tekst[t] || '–'); }).join(' · ');
    var drukste = s.drukste ? w.teams.filter(function (t) { return s.drukste[t]; }).map(function (t) { return t + ' ' + s.drukste[t]; }).join(' · ') : '';
    var gekozen = -1;
    function toon(k) {
      gekozen = k;
      punten.forEach(function (lijst, b) { (lijst || []).forEach(function (c) { c.setAttribute('r', b === blokken[k] ? 5.5 : 3.5); }); });
      if (k < 0) {
        richel.setAttribute('visibility', 'hidden');
        // De drukste minuut stond hier tot 15 december 2026 (JP: dat haal je zelf uit de grafiek).
        uit.textContent = 'Tik op een stip voor de snelheid in die 5 minuten.';
        return;
      }
      var b = blokken[k], xm = x(b * blok + blok / 2);
      richel.setAttribute('x1', xm);
      richel.setAttribute('x2', xm);
      richel.setAttribute('visibility', 'visible');
      uit.textContent = 'Minuut ' + b * blok + '–' + (b + 1) * blok + ': ' + w.teams.map(function (t) {
        var v = (s.teams[t] || {})[b];
        return naam(t) + ' ' + (v == null ? '–' : getal(v, 1) + ' km/u');
      }).join(' · ');
    }
    function dichtstbij(ev) {
      var vlak = tek.getBoundingClientRect();
      var px = (ev.clientX - vlak.left) * W / vlak.width, beste = 0;
      blokken.forEach(function (b, k) { if (Math.abs(x(b * blok + blok / 2) - px) < Math.abs(x(blokken[beste] * blok + blok / 2) - px)) beste = k; });
      return beste;
    }
    tek.addEventListener('pointerdown', function (ev) { toon(dichtstbij(ev)); });
    tek.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse' || ev.buttons) toon(dichtstbij(ev)); });
    tek.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') toon(-1); });
    tek.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); toon(gekozen <= 0 ? 0 : gekozen - 1); }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); toon(Math.min(blokken.length - 1, gekozen + 1)); }
      if (ev.key === 'Escape') toon(-1);
    });
    vak.append(tek);
    toon(-1);
  }

  // Per maat en team een pijl van de eerste 10 minuten van de helften (lichte stip) naar de laatste 10
  // (volle stip), op een schaal vanaf nul, met de waarden en bij een telling de aantallen ernaast.
  function halters(vak) {
    var W = breedteVan(vak);
    var baan = [44, Math.round(W * 0.56)], tekstX = baan[1] + 14;
    w.beginEind.forEach(function (rij) {
      var hoogste = 0;
      Object.keys(rij.teams).forEach(function (t) { hoogste = Math.max(hoogste, rij.teams[t].a, rij.teams[t].b); });
      hoogste = hoogste || 1;
      // rij.zoom: een ingezoomde baan (loopsnelheid, hoogste tempo), met het verschil in procenten erbij
      var van = rij.zoom ? rij.zoom[0] : 0, tot_ = rij.zoom ? rij.zoom[1] : hoogste * 1.08;
      function x(v) { return baan[0] + (v - van) / (tot_ - van) * (baan[1] - baan[0]); }
      var regelH = 40, H = w.teams.length * regelH;
      var tek = svg('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'wd-svg', role: 'img' });
      var lezen = [];
      w.teams.forEach(function (t, i) {
        var y = i * regelH + regelH / 2 - 2;
        tek.append(svg('text', { x: 0, y: y + 4, class: 'wd-wie-svg' }, t));
        tek.append(svg('line', { x1: baan[0], x2: baan[1], y1: y, y2: y, class: 'wd-spoor' }));
        var r = rij.teams[t];
        if (!r) {
          tek.append(svg('text', { x: tekstX, y: y + 4, class: 'wd-veldtekst' }, 'te weinig gegevens'));
          lezen.push(naam(t) + ': te weinig gegevens');
          return;
        }
        var xa = x(r.a), xb = x(r.b), uiteen = Math.abs(xb - xa);
        if (uiteen > 2) {
          var richting = xb > xa ? 1 : -1;
          var tot = uiteen > 16 ? xb - richting * 9 : xb;
          tek.append(svg('line', { x1: xa, x2: tot, y1: y, y2: y, class: 'wd-pijl ' + kant(t) }));
          if (uiteen > 16) tek.append(svg('path', { d: 'M' + (xb - richting * 5) + ' ' + y + 'l' + (-richting * 7) + ' -4.5v9z', class: 'wd-pijlpunt ' + kant(t) }));
          tek.append(svg('circle', { cx: xa, cy: y, r: 4.5, class: 'wd-begin ' + kant(t) }));
        }
        tek.append(svg('circle', { cx: xb, cy: y, r: 5.5, class: 'wd-punt ' + kant(t) }));
        var waarde = r.tekst;   // afgerond zoals op de poster
        var tel = r.n_a ? r.teller_a + ' van ' + r.n_a + ' → ' + r.teller_b + ' van ' + r.n_b : (r.verschil || '');
        tek.append(svg('text', { x: tekstX, y: tel ? y : y + 4, class: 'wd-waarde-svg' }, waarde));
        if (tel) tek.append(svg('text', { x: tekstX, y: y + 14, class: 'wd-veldtekst' }, tel));
        lezen.push(naam(t) + ' ' + waarde + (tel ? ' (' + tel + ')' : ''));
      });
      tek.setAttribute('aria-label', rij.kop + ', eerste naar laatste 10 minuten: ' + lezen.join('; '));
      vak.append(maak('p', { class: 'wd-maat', tekst: rij.kop }), watIs(rij.kop), tek);
    });
  }

  // Bij elke maat van Volhouden één regel: wat het is. Gevonden op het begin van de kop.
  var WAT = [
    ['Loopsnelheid', 'De gemiddelde snelheid van de spelers in beeld. Lager aan het eind kan op vermoeidheid wijzen.'],
    ['Tijd in het hoogste tempo', 'Het deel van de tijd dat spelers zo hard liepen als in de snelste 10% van deze wedstrijd.'],
    ['Kansen', 'Het aantal schoten op de korf, omgerekend naar 10 minuten.'],
    ['Doelpunt per aanval', 'Het deel van de aanvallen dat een doelpunt opleverde. Eronder: doelpunten van het aantal aanvallen.'],
    ['Raak', 'Het deel van de schoten dat raak was. Eronder: doelpunten van het aantal schoten.'],
    ['Rebound', 'Hoe vaak het team na een eigen misser de bal weer kreeg. Eronder: rebounds van het aantal missers.']
  ];
  function watIs(kop) {
    var r = WAT.filter(function (x) { return kop.indexOf(x[0]) === 0; })[0];
    return r ? maak('p', { class: 'wd-wat', tekst: r[1] }) : null;
  }
  // rij: naast elkaar op één regel (een legenda), anders onder elkaar in een vak.
  function sleutels(regels, rij) {
    var ul = maak('ul', { class: 'wd-sleutels' + (rij ? ' rij' : '') });
    regels.forEach(function (r) { ul.append(maak('li', {}, maak('i', { 'aria-hidden': 'true' }, r[0]), maak('span', { tekst: r[1] }))); });
    return ul;
  }

  function tekenVolhouden(vak) {
    var grafiek = maak('div', { class: 'wd-grafiek' });
    var uit = maak('p', { class: 'wd-uit', 'aria-live': 'polite' });
    var hal = maak('div', { class: 'wd-halters' });
    vak.append(maak('section', { class: 'paneel', 'aria-labelledby': 'wd-k-vol' },
      maak('h2', { id: 'wd-k-vol', tekst: 'Houden ze het vol?' }),
      maak('p', { class: 'wd-noot', tekst: 'Lopen en scoren de teams aan het eind van een helft anders dan aan het begin? Elk team wordt met zichzelf vergeleken.' }),
      w.snelheid ? maak('h3', { class: 'dagkop', tekst: 'Loopsnelheid per 5 minuten' }) : null,
      w.snelheid ? legenda() : null,
      w.snelheid ? grafiek : null,
      w.snelheid ? sleutels([
        [maak('span', { class: 'wd-sleutel' }), 'gemiddelde snelheid in 5 minuten (km/u)'],
        [maak('span', { class: 'band' }), 'laatste 10 minuten van een helft']
      ], true) : null,
      w.snelheid ? uit : null,
      w.beginEind.length ? maak('h3', { class: 'dagkop', tekst: 'Eerste tegen laatste 10 minuten' }) : null,
      w.beginEind.length ? maak('p', { class: 'wd-noot', tekst: 'De eerste 10 minuten van beide helften samen, tegen de laatste 10 minuten van beide helften samen.' }) : null,
      w.beginEind.length ? sleutels([
        [maak('span', { class: 'wd-sleutel licht' }), 'eerste 10 minuten'],
        [maak('span', { class: 'wd-sleutel' }), 'laatste 10 minuten'],
        ['▲▼', 'hoger of lager aan het eind']
      ], true) : null,
      hal));
    if (w.snelheid) snelheid(grafiek, uit);
    halters(hal);
  }

  // ---------- Tekenen en kiezen ----------

  function tekenDeel() {
    // De andere delen leeg: dan staat elke id maar één keer in de pagina.
    DELEN.forEach(function (d) { var v = $('#wd-deel-' + d); v.hidden = d !== deel; v.textContent = ''; });
    doc.querySelectorAll('#wd-wissel button').forEach(function (k) { k.setAttribute('aria-pressed', String(k.dataset.wdeel === deel)); });
    var vak = $('#wd-deel-' + deel);
    try {
      if (deel === 'overzicht') tekenOverzicht(vak);
      else if (deel === 'schoten') tekenSchoten(vak);
      else tekenVolhouden(vak);
    } catch (e) {
      // Een uitslag waar iets aan ontbreekt: liever een regel tekst dan een half scherm.
      vak.textContent = '';
      vak.append(maak('section', { class: 'paneel' }, maak('p', { class: 'wd-noot', tekst: T.kapot || 'Dit deel van de wedstrijd kan niet worden getoond.' })));
    }
  }

  function kies(id) {
    w = LIJST.filter(function (x) { return x.id === id; })[0] || LIJST[0];
    schotTeam = null;
    staat.id = w.id;
    bewaar(staat);
    tekenKeus();
    tekenConcept();
    tekenScore();
    tekenDeel();
  }

  function kiesDeel(d) {
    deel = d;
    staat.deel = d;
    bewaar(staat);
    tekenDeel();
    var wissel = $('#wd-wissel');
    if (wissel.getBoundingClientRect().top < 0) wissel.scrollIntoView({ block: 'start' });
  }

  function bouw() {
    if (gebouwd) return;
    gebouwd = true;
    $('#wd-titel').textContent = T.titel || 'Wedstrijd';
    $('#wd-intro').textContent = T.intro || '';
    doc.querySelectorAll('#wd-wissel button').forEach(function (k) {
      k.addEventListener('click', function () { kiesDeel(k.dataset.wdeel); });
    });
    // Een andere breedte (telefoon gedraaid): opnieuw tekenen, de getallen blijven gelijk.
    var breed = window.innerWidth, wacht;
    window.addEventListener('resize', function () {
      clearTimeout(wacht);
      wacht = setTimeout(function () {
        if (window.innerWidth === breed || $('#wedstrijd').hidden) return;
        breed = window.innerWidth;
        tekenDeel();
      }, 200);
    });
  }

  window.TeamgidsWedstrijd = {
    heeft: function () { return LIJST.length > 0; },
    // De wedstrijden uit de gedeelde opslag (app.js); zonder bruikbare wedstrijd die uit wedstrijden.js.
    zet: function (lijst) {
      var goed = (lijst || []).filter(bruikbaar);
      LIJST = goed.length ? goed : VAST;
      if (gebouwd && LIJST.length && !$('#wedstrijd').hidden) kies(w ? w.id : staat.id);
    },
    // Een bepaalde wedstrijd laten zien (app.js, Bekijken in het beheer).
    kies: function (id) {
      if (!LIJST.length) return;
      bouw();
      kies(id);
    },
    // Wat 'Laat het team zien' bij een concept doet (app.js).
    concept: function (f) { conceptActie = f; },
    // Wordt aangeroepen als het scherm in beeld komt (app.js, toon).
    toon: function () {
      if (!LIJST.length) return;
      bouw();
      kies(w ? w.id : staat.id);
    }
  };
})();
