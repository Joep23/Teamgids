// Teamgids: het voedingsschema per dagtype, de productzoeker, de agenda, het logboek en de testen.
// Teksten en instellingen staan in inhoud.js, de voedingswaarden in producten.js.
// Wat een speler invult (gewicht, logboek, testuitslagen) blijft op het eigen toestel (localStorage).

(function () {
  'use strict';

  var INHOUD = window.INHOUD;
  var doc = document;
  doc.documentElement.classList.add('js');
  var rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(kiezer) { return doc.querySelector(kiezer); }

  // Maakt een element; tekst gaat er altijd als platte tekst in.
  function maak(tag, eigenschappen) {
    var e = doc.createElement(tag);
    var eig = eigenschappen || {};
    Object.keys(eig).forEach(function (k) {
      var v = eig[k];
      if (k === 'class') { if (v) e.className = v; }
      else if (k === 'tekst') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    });
    // Een kind mag ook een rijtje zijn; null en undefined vallen weg.
    for (var i = 2; i < arguments.length; i++) {
      [].concat(arguments[i]).forEach(function (kind) { if (kind != null) e.append(kind); });
    }
    return e;
  }

  var meldingTimer;
  function meld(tekst) {
    var m = $('#melding');
    m.textContent = tekst;
    m.classList.add('zichtbaar');
    clearTimeout(meldingTimer);
    meldingTimer = setTimeout(function () { m.classList.remove('zichtbaar'); }, 2400);
  }

  // Opslag op het toestel. Werkt localStorage niet, dan onthoudt de app het tot de pagina sluit.
  var geheugen = {};
  var opslagWerkt = true;

  function lees(sleutel, anders) {
    try {
      var ruw = localStorage.getItem(sleutel);
      return ruw ? JSON.parse(ruw) : anders;
    } catch (e) {
      opslagWerkt = false;
      return sleutel in geheugen ? geheugen[sleutel] : anders;
    }
  }

  function bewaar(sleutel, waarde) {
    geheugen[sleutel] = waarde;
    try { localStorage.setItem(sleutel, JSON.stringify(waarde)); } catch (e) { opslagWerkt = false; }
  }

  // Datums en tijden
  var DAGEN = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
  var MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

  function twee(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()); }
  function vanIso(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function plus(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function maandag(d) { return plus(d, -((d.getDay() + 6) % 7)); }
  function weekdag(s) { return DAGEN[(vanIso(s).getDay() + 6) % 7]; }
  function weeknr(d) {
    var x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var dag = x.getUTCDay() || 7;
    x.setUTCDate(x.getUTCDate() + 4 - dag);
    var begin = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
    return Math.ceil(((x - begin) / 864e5 + 1) / 7);
  }
  function dagTekst(s) {
    var d = vanIso(s);
    return weekdag(s) + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()];
  }
  var DAGEN_VOL = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
  var MAANDEN_VOL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  function dagVol(s) {
    var d = vanIso(s);
    return DAGEN_VOL[(d.getDay() + 6) % 7] + ' ' + d.getDate() + ' ' + MAANDEN_VOL[d.getMonth()];
  }
  function klok(minuten) {
    var m = ((Math.round(minuten) % 1440) + 1440) % 1440;
    return twee(Math.floor(m / 60)) + ':' + twee(m % 60);
  }

  // ---------- Schermen ----------

  var schermen = { voeding: $('#voeding'), bewegen: $('#bewegen') };
  // De wedstrijdanalyse (wedstrijd.js) krijgt alleen een knop als er een wedstrijd is: uit de
  // gedeelde opslag (zie 'Wedstrijden uit de opslag' verderop) of anders uit wedstrijden.js.
  var WEDSTRIJD = window.TeamgidsWedstrijd;
  var tabs = doc.querySelectorAll('.tabs button');
  function zetWedstrijdKnop() {
    var aan = !!(WEDSTRIJD && WEDSTRIJD.heeft());
    var open = !$('#wedstrijd').hidden;
    if (aan) schermen.wedstrijd = $('#wedstrijd');
    else delete schermen.wedstrijd;
    $('.tabs [data-scherm="wedstrijd"]').hidden = !aan;
    $('.tabs').classList.toggle('drie', aan);
    if (!aan && open) { $('#wedstrijd').hidden = true; toon('voeding'); }
  }
  zetWedstrijdKnop();

  function toon(naam, naarBoven) {
    if (!Object.prototype.hasOwnProperty.call(schermen, naam)) naam = 'voeding';
    Object.keys(schermen).forEach(function (n) { schermen[n].hidden = n !== naam; });
    tabs.forEach(function (t) {
      if (t.dataset.scherm === naam) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
    if (location.hash !== '#' + naam) history.replaceState(null, '', '#' + naam);
    if (naarBoven !== false) window.scrollTo(0, 0);
    if (naam === 'voeding') { toonVDeel(vdeel); haalTeksten(); }
    else if (naam === 'bewegen') toonDeel(deel);
    else { WEDSTRIJD.toon(); haalWedstrijden(); }
  }

  tabs.forEach(function (t) { t.addEventListener('click', function () { toon(t.dataset.scherm); }); });
  $('#naar-bewegen').addEventListener('click', function () { toon('bewegen'); });

  // ---------- Voeding: het schema ----------

  var V = INHOUD.voeding;

  // Wat een begeleider aan de voedingsgids heeft veranderd (Bewegen > Team > Beheer): een andere
  // tekst bij een moment (soort 'stap', id 'stap/<dag>/<moment>/<veld>') of een eigen tekstvak bij
  // een dag (soort 'vak'). Het komt uit de gedeelde opslag; hier staat de laatst opgehaalde kopie.
  var TXSLEUTEL = 'teamgids.teksten.v1';
  var teksten = lees(TXSLEUTEL, []);
  if (!Array.isArray(teksten)) teksten = [];
  var txGehaald = 0;

  function aangepast(takId, stapId, veld) {
    var id = 'stap/' + takId + '/' + stapId + '/' + veld;
    var t = teksten.filter(function (x) { return x.soort === 'stap' && x.id === id; })[0];
    return t && t.tekst ? t.tekst : '';
  }
  function stapTekst(takId, stap, veld) { return aangepast(takId, stap.id, veld) || stap[veld]; }
  function tekstvakken(takId) {
    return teksten.filter(function (x) { return x.soort === 'vak' && x.tekst && (x.plek === 'alle' || x.plek === takId); });
  }
  // De dagtypen, met het schema achter een vinkje erbij (rustdag met sportschool).
  function alleTakken() {
    var uit = [];
    V.takken.forEach(function (t) { uit.push(t); if (t.ook && t.ook.tak) uit.push(t.ook.tak); });
    return uit;
  }
  // Nieuwe teksten uit de opslag: bewaren en, als er iets veranderd is, het schema opnieuw tekenen.
  function zetTeksten(lijst) {
    if (!Array.isArray(lijst) || JSON.stringify(lijst) === JSON.stringify(teksten)) return;
    teksten = lijst;
    bewaar(TXSLEUTEL, teksten);
    if (basisTak) kiesTak(basisTak.id, false);
  }
  function haalTeksten() {
    if (!ADRES || opSlot() || Date.now() - txGehaald < 10 * 60000) return;
    txGehaald = Date.now();
    vraag({ soort: 'teksten' }).then(function (a) { zetTeksten(a.teksten); })
      .catch(function () { /* geen bereik of een oudere opslag: de teksten uit de app blijven staan */ });
  }
  var VSLEUTEL = 'teamgids.voeding.v1';
  var vstaat = lees(VSLEUTEL, {});
  if (typeof vstaat.gewicht !== 'number') vstaat.gewicht = V.gewicht.standaard;
  if (!vstaat.start) vstaat.start = {};
  if (!vstaat.ook) vstaat.ook = {};   // per dagtype: staat het vinkje 'ook' aan (Rustdag: naar de sportschool)?

  var STOF = {
    kh: { eenheid: 'g', naam: 'koolhydraten', stap: 5 },
    eiwit: { eenheid: 'g', naam: 'eiwit', stap: 1 },
    vocht: { eenheid: 'ml', naam: '', stap: 50 }
  };

  var route = $('#route');
  var finish = $('#finish');
  var bal = $('#bal');
  var padBasis = $('#pad-basis');
  var padSpoor = $('#pad-spoor');
  var takKnoppen = [];
  var basisTak = null;   // het gekozen dagtype (de knop)
  var tak = null;        // het schema dat getoond wordt: basisTak, of zijn 'ook'-schema als dat vinkje aanstaat
  var stations = [];
  var dagdoelEl = null;
  var totaal = 0, yBegin = 0, yEind = 0;
  // Het pad als rij punten (x, y en de afstand langs het pad), één keer uitgerekend in bouwPad,
  // zodat de bal bij het scrollen niets hoeft na te meten.
  var padX = [], padY = [], padL = [];
  var balDraai = bal.querySelector('svg');
  var balL = null;            // waar de bal nu is: de afstand langs het pad (null: nog nergens)
  var balBezig = false, vorigeTijd = 0;
  var bewegingUit = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function komma(n) { return String(n).replace('.', ','); }
  function rond(x, stap) { return Math.round(x / stap) * stap; }
  function getal1(x) { return komma(Math.round(x * 10) / 10); }

  // ---------- De productdatabank ----------
  //
  // Zoeken gebeurt op het toestel zelf. Er is geen taalmodel bij betrokken: een product
  // staat erin of het staat er niet in. Er zijn twee lijsten:
  //   - producten.js: de basis, met porties (wordt meteen geladen);
  //   - de extra databank (inhoud.js, voeding.zoeken.extra): veel meer producten, die pas
  //     worden opgehaald als iemand gaat zoeken.

  var kaal = Zoeker.kaal;
  var zoeker = Zoeker.maak(V.zoeken || {});   // de zoekmachine zelf staat in zoek.js
  var opNaam = {};

  // Zet een product klaar om te doorzoeken. rang 0 = de basis, 1 en verder = de extra databanken.
  function neemOp(p, rang) {
    if (!p.porties) p.porties = [];
    zoeker.voegToe(p, rang);
  }

  ((window.PRODUCTEN && window.PRODUCTEN.lijst) || []).forEach(function (p) {
    opNaam[p.naam] = p;
    neemOp(p, 0);
  });

  // De extra databanken: JSON-bestanden met kolommen en rijen (zie src/teamgids_nevo.py en
  // src/teamgids_off.py). Ze worden tegelijk opgehaald en in de opgegeven volgorde toegevoegd;
  // het eerste bestand krijgt rang 1, het tweede rang 2, enzovoort.
  var extra = { status: '', klaar: null };

  function laadExtra() {
    var paden = V.zoeken && V.zoeken.extra;
    if (!paden) return Promise.resolve();
    if (extra.klaar) return extra.klaar;
    if (!Array.isArray(paden)) paden = [paden];
    extra.status = 'laden';
    extra.klaar = Promise.all(paden.map(function (pad) {
      return fetch(pad).then(function (r) {
        if (!r.ok) throw new Error('niet gevonden');
        return r.json();
      }).catch(function () { return null; });   // ontbreekt er één, dan werken de andere gewoon
    })).then(function (bestanden) {
      bestanden.forEach(function (d, nr) {
        if (!d) return;
        var kolommen = d.kolommen || [];
        (d.rijen || []).forEach(function (rij) {
          var p = {};
          kolommen.forEach(function (k, i) { if (rij[i] != null) p[k] = rij[i]; });
          if (!p.naam) return;
          p.herkomst = d.herkomst || 'extra';
          p.porties = p.portie ? [p.portie] : [];
          if (p.portie) p.standaard = p.portie[0];
          neemOp(p, nr + 1);
        });
      });
      extra.status = bestanden.some(Boolean) ? 'klaar' : 'mislukt';
    });
    return extra.klaar;
  }

  // ---------- Zoeken ----------
  //
  // De zoekmachine staat in zoek.js (daar staat ook hoe de volgorde tot stand komt). Hier wordt
  // alleen de laatste uitkomst bewaard: de lijst, plus wat de zoeker erbij meldt.

  var GEEN_UITKOMST = { lijst: [], vaag: false, deels: false, verbeterd: [], treft: function () { return false; } };
  var laatste = GEEN_UITKOMST;

  function zoek(term) {
    laatste = zoeker.zoek(term);
    return laatste.lijst;
  }

  // Wat de zoeker bij een uitkomst te melden heeft, als korte zin (of '' als alles gewoon gevonden is).
  function zoekMelding(uit, term) {
    var q = 'LQ' + String(term).trim() + 'RQ';
    var ook = uit.verbeterd.map(function (w) { return 'LQ' + w + 'RQ'; }).join(' en ');
    var zin = '';
    if (uit.deels) zin = 'Geen product met al deze woorden. Dit past bij een deel ervan.';
    else if (uit.vaag) zin = 'Niets gevonden voor ' + q + '. ' + (ook ? 'Resultaten voor ' + ook + '.' : 'Bedoelde je een van deze?');
    else if (ook) zin = 'Ook gezocht op ' + ook + '.';
    return zin.replace(/LQ/g, String.fromCharCode(8216)).replace(/RQ/g, String.fromCharCode(8217));
  }

  // Een productnaam met de gevonden woorden gemarkeerd.
  function naamMetTreffers(naam, treft) {
    var deel = doc.createDocumentFragment();
    String(naam).split(/([^ ,()]+)/).forEach(function (stuk) {
      if (!stuk) return;
      if (/[^ ,()]/.test(stuk) && treft(stuk)) deel.append(maak('mark', { tekst: stuk }));
      else deel.append(stuk);
    });
    return deel;
  }


  function eenheidVan(p) { return p.eenheid === 'ml' ? 'ml' : 'g'; }

  // Naam met merk, zoals hij in een lijst staat.
  function volNaam(p) { return p.naam + (p.merk ? ' (' + p.merk + ')' : ''); }

  // 'glas (200 ml)', of 'per 100 g' als er geen portie bekend is.
  function portieTekst(p, sp) {
    return sp.geen ? 'per 100 ' + eenheidVan(p) : sp.naam + ' (' + komma(sp.gram) + ' ' + sp.eh + ')';
  }

  // Een portie is [naam, hoeveelheid] of [naam, hoeveelheid, 'ml']. Portie-online geeft sommige
  // maten in ml bij een product dat per 100 gram is opgegeven; die ml tellen als gram.
  function portieVan(p, naam) {
    for (var i = 0; i < p.porties.length; i++) {
      var x = p.porties[i];
      if (x[0] === naam) return { naam: x[0], gram: x[1], eh: x[2] || eenheidVan(p) };
    }
    return null;
  }

  // De portie die je neemt als er niets bij staat (zonder standaardportie: per 100 gram).
  function standaardPortie(p) {
    return (p.standaard && portieVan(p, p.standaard)) ||
      { naam: '100 ' + (eenheidVan(p) === 'ml' ? 'ml' : 'gram'), gram: 100, eh: eenheidVan(p), geen: true };
  }

  // Een waarde voor een hoeveelheid in gram. 0.05 per 100 gram staat voor 'minder dan 0,1'.
  function hoeveelheid(p, veld, gram) {
    var v = p[veld];
    if (v == null) return 'onbekend';
    // Met een vaste spatie, zodat de eenheid niet los op de volgende regel komt.
    if (veld === 'kcal') return Math.round(v * gram / 100) + ' kcal';
    if (v === 0.05) return '< ' + komma(Math.max(0.1, Math.ceil(gram / 100 - 1e-9) / 10)) + ' g';
    return getal1(v * gram / 100) + ' g';
  }

  // Een product uit de keuzelijst van inhoud.js, met de waarden uit de databank erbij.
  function uitKeuzelijst(id) {
    var k = V.producten[id];
    if (!k) return null;
    if (!k.uit) return { sleutel: id, naam: k.naam, portie: k.portie, gram: 0, ml: k.ml || 0, p: null };
    var p = opNaam[k.uit];
    var x = p ? portieVan(p, k.portie) : null;
    if (!x) {
      if (window.console) console.warn('Teamgids: "' + k.uit + '" met portie "' + k.portie + '" staat niet in de databank.');
      return null;
    }
    return { sleutel: id, naam: k.naam || p.naam, portie: k.portie, gram: x.gram, eh: x.eh, ml: k.ml || 0, p: p };
  }

  // De hoeveelheid die bij een doel hoort, voor het ingestelde gewicht of de duur van het sporten.
  function bereik(doel) {
    var s = STOF[doel.stof];
    var paar = doel.perKg || doel.perUur;
    var factor = doel.perKg ? vstaat.gewicht : (tak.duurMin || 60) / 60;
    return { min: rond(paar[0] * factor, s.stap), max: rond(paar[1] * factor, s.stap), eenheid: s.eenheid };
  }

  // Het getal en de eenheid ('70 tot 280 g') blijven bij elkaar (vaste spaties); op een smal
  // scherm gaat alleen de naam van de stof naar de volgende regel.
  function doelTekst(doel) {
    var b = bereik(doel), s = STOF[doel.stof];
    return (b.min === b.max ? b.min : b.min + ' tot ' + b.max) + ' ' + s.eenheid + (s.naam ? ' ' + s.naam : '');
  }

  function regelTekst(doel) {
    var paar = doel.perKg || doel.perUur;
    return komma(paar[0]) + ' tot ' + komma(paar[1]) + ' ' + STOF[doel.stof].eenheid +
      (doel.perKg ? ' per kg lichaamsgewicht' : ' per uur sporten');
  }

  function startMinuten() {
    var t = tak.id in vstaat.start ? vstaat.start[tak.id] : tak.start;
    var m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  // De kloktijd bij een stap, als de begintijd bekend is.
  function vensterTekst(stap) {
    var v = stap.venster, start = tak.sport ? startMinuten() : null;
    if (!v || start == null) return '';
    if (v.voor) return 'tussen ' + klok(start - v.voor[0] * 60) + ' en ' + klok(start - v.voor[1] * 60);
    var einde = tak.duurMin ? start + tak.duurMin : null;
    if (v.tijdens) return einde == null ? 'vanaf ' + klok(start) : klok(start) + ' tot ' + klok(einde);
    if (v.na && einde != null) return 'tussen ' + klok(einde + v.na[0] * 60) + ' en ' + klok(einde + v.na[1] * 60);
    return '';
  }

  function uitklap(label, id, inhoud) {
    var vak = maak('div', { class: 'extra', id: id, hidden: true }, inhoud);
    var knop = maak('button', {
      type: 'button', class: 'meer', 'aria-expanded': 'false', 'aria-controls': id,
      onclick: function () {
        var open = vak.hidden;
        vak.hidden = !open;
        knop.setAttribute('aria-expanded', String(open));
      }
    }, maak('span', { tekst: label }), maak('span', { class: 'pijl', 'aria-hidden': 'true' }));
    var deel = doc.createDocumentFragment();
    deel.append(knop, vak);
    return deel;
  }

  // Onder een kaart van het schema: de vragen als knopjes naast elkaar, met er één tegelijk open.
  // Zo blijft een kaart kort tot je iets wilt weten.
  function klapRij(vragen) {
    var rij = maak('div', { class: 'klaprij' });
    var vakken = [], knoppen = [];
    vragen.forEach(function (v, i) {
      var vak = maak('div', { class: 'extra', id: v.id, hidden: true }, v.inhoud);
      var knop = maak('button', {
        type: 'button', class: 'klapknop', 'aria-expanded': 'false', 'aria-controls': v.id,
        onclick: function () {
          var open = vak.hidden;
          vakken.forEach(function (x, j) { x.hidden = true; knoppen[j].setAttribute('aria-expanded', 'false'); });
          vak.hidden = !open;
          knop.setAttribute('aria-expanded', String(open));
        }
      }, maak('span', { tekst: v.label }), maak('span', { class: 'pijl', 'aria-hidden': 'true' }));
      vakken[i] = vak;
      knoppen[i] = knop;
      rij.append(knop);
    });
    var deel = doc.createDocumentFragment();
    deel.append(rij);
    vakken.forEach(function (x) { deel.append(x); });
    return deel;
  }

  // Wat één portie telt voor het doel: milliliter bij vocht, anders gram koolhydraten of eiwit.
  function waarde(item, stof) {
    if (stof === 'vocht') return item.ml || 0;
    return item.p ? (item.p[stof] || 0) * item.gram / 100 : 0;
  }

  // 'Welke producten dekken dit?': de speler stelt met porties de hoeveelheid samen.
  function bouwer(stap) {
    var stof = stap.doel.stof, eenheid = STOF[stof].eenheid;
    var fijn = stof === 'vocht' ? 10 : 1;
    var aantallen = {}, aangepast = false;

    var doelEl = maak('b');
    var regelEl = maak('p', { class: 'regelnoot' });
    var zone = maak('span', { class: 'zone' });
    var wijzer = maak('span', { class: 'wijzer' });
    var meter = maak('div', { class: 'meter', role: 'img' }, zone, wijzer);
    var standEl = maak('p', { class: 'bouw-stand', 'aria-live': 'polite' });
    var lijstEl = maak('div', { class: 'prod-lijst' });
    var rijen = [];

    // n = hoeveel porties het voorbeeld ervan neemt (0: alleen als de speler het zelf kiest).
    function voegToe(item, n) {
      var per = waarde(item, stof);
      var uit = maak('output', { tekst: '0' });
      function wijzig(d) {
        aantallen[item.sleutel] = Math.max(0, Math.min(20, (aantallen[item.sleutel] || 0) + d));
        aangepast = true;
        teken();
      }
      var portie = stof === 'vocht'
        ? item.portie + ' · ' + item.ml + ' ml'
        : item.portie + ' (' + komma(item.gram) + ' ' + item.eh + ') geeft ' + getal1(per) + ' ' + eenheid;
      var el = maak('div', { class: 'prod' },
        maak('span', { class: 'pn' }, item.naam, maak('span', { class: 'pp', tekst: portie })),
        maak('span', { class: 'telknop' },
          maak('button', { type: 'button', 'aria-label': item.naam + ': een portie minder', tekst: '−', onclick: function () { wijzig(-1); } }),
          uit,
          maak('button', { type: 'button', 'aria-label': item.naam + ': een portie meer', tekst: '+', onclick: function () { wijzig(1); } })));
      var rij = { id: item.sleutel, item: item, per: per, n: n, uit: uit, el: el };
      rijen.push(rij);
      lijstEl.append(el);
      return rij;
    }

    stap.producten.forEach(function (paar) {
      var item = uitKeuzelijst(paar[0]);
      if (item) voegToe(item, paar[1] || 1);
    });

    // Een product uit de databank erbij zetten, met zijn gewone portie.
    function neem(p) {
      var sp = standaardPortie(p);
      var rij = rijen.filter(function (r) { return r.item.p === p && r.item.gram === sp.gram; })[0] ||
        voegToe({ sleutel: 'db:' + (p.code || p.naam), naam: volNaam(p), portie: sp.naam, gram: sp.gram, eh: sp.eh, ml: 0, p: p }, 0);
      aantallen[rij.id] = Math.min(20, (aantallen[rij.id] || 0) + 1);
      aangepast = true;
      teken();
      onthoudBekeken(p);
      meld(p.naam + ' erbij gezet');
    }

    function zoekvak() {
      var veld = maak('input', { type: 'search', placeholder: 'Zoek een ander product', 'aria-label': 'Zoek een ander product',
        autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search' });
      var uit = maak('div', { class: 'vondsten' });
      function toon() {
        uit.textContent = '';
        var gevonden, treft = GEEN_UITKOMST.treft;
        if (kaal(veld.value).length < 2) {
          // Nog niets getypt: de producten die je het laatst bekeek, voor als je vaak hetzelfde eet.
          // Producten die hier al in de lijst staan, worden niet nog eens aangeboden.
          gevonden = recenteProducten().filter(function (p) {
            return !rijen.some(function (r) { return r.item.p === p; });
          }).slice(0, 4);
          if (!gevonden.length || document.activeElement !== veld) return;
          uit.append(maak('p', { class: 'klein', tekst: 'Laatst bekeken' }));
        } else {
          gevonden = zoek(veld.value).slice(0, 5);
          if (!gevonden.length) {
            uit.append(maak('p', { class: 'klein', tekst: extra.status === 'laden' ? 'De databank wordt nog geladen.' : 'Dat staat niet in de databank.' }));
            return;
          }
          var melding = zoekMelding(laatste, veld.value);
          treft = laatste.treft;
          if (melding) uit.append(maak('p', { class: 'klein', tekst: melding }));
        }
        gevonden.forEach(function (p) {
          var sp = standaardPortie(p);
          uit.append(maak('button', { type: 'button', class: 'vondst', onclick: function () { neem(p); veld.value = ''; uit.textContent = ''; } },
            maak('span', { class: 'pn' }, naamMetTreffers(p.naam, treft),
              maak('span', { class: 'pp' },
                ongekookt(p) ? maak('span', { class: 'tag', tekst: 'ongekookt' }) : null,
                (p.merk ? p.merk + ' · ' : '') + portieTekst(p, sp) + ' geeft ' + hoeveelheid(p, stof, sp.gram))),
            maak('span', { class: 'plus', 'aria-hidden': 'true', tekst: '+' })));
        });
      }
      // Pas zoeken als er even niet getypt wordt.
      var wacht;
      veld.addEventListener('input', function () { clearTimeout(wacht); wacht = setTimeout(toon, zoeker.aantal() > 5000 ? 150 : 0); });
      // De extra databank pas ophalen als iemand hier gaat zoeken. Bij het aantikken staan de
      // laatst bekeken producten er meteen; ze blijven staan tot er getypt of gekozen wordt.
      veld.addEventListener('focus', function () { toon(); laadExtra().then(toon); });
      return maak('div', { class: 'bouw-zoek' }, veld, uit);
    }

    function som() {
      return rijen.reduce(function (t, r) { return t + (aantallen[r.id] || 0) * r.per; }, 0);
    }

    // Vult een voorbeeld in: producten in de opgegeven volgorde, zonder over het doel heen te gaan.
    function voorbeeld() {
      var b = bereik(stap.doel), t = 0;
      aantallen = {};
      for (var ronde = 0; ronde < 4 && t < b.min; ronde++) {
        rijen.forEach(function (r) {
          for (var k = 0; k < r.n && t < b.min && r.per > 0; k++) {
            if (t + r.per > b.max) break;
            aantallen[r.id] = (aantallen[r.id] || 0) + 1;
            t += r.per;
          }
        });
      }
      if (t < b.min) {
        // Niets past er nog onder: neem het kleinste product erbij.
        var klein = rijen.filter(function (r) { return r.per > 0; }).sort(function (a, c) { return a.per - c.per; })[0];
        while (klein && t < b.min) { aantallen[klein.id] = (aantallen[klein.id] || 0) + 1; t += klein.per; }
      }
    }

    function teken() {
      var b = bereik(stap.doel);
      var nu = rond(som(), fijn);
      var as = Math.max(b.max * 1.25, nu * 1.05, 1);
      var st = nu < b.min ? 'onder' : nu > b.max ? 'boven' : 'binnen';
      doelEl.textContent = doelTekst(stap.doel);
      regelEl.textContent = 'Dat is ' + regelTekst(stap.doel) + '.';
      zone.style.left = (b.min / as * 100) + '%';
      zone.style.width = Math.max((b.max - b.min) / as * 100, 3) + '%';
      wijzer.style.left = (Math.min(nu / as, 1) * 100) + '%';
      meter.dataset.stand = st;
      meter.setAttribute('aria-label', nu + ' ' + eenheid + '; het doel is ' + doelTekst(stap.doel));
      standEl.textContent = 'Nu ' + nu + ' ' + eenheid + ': ' +
        (st === 'onder' ? 'nog ' + (b.min - nu) + ' ' + eenheid + ' erbij.' : st === 'binnen' ? 'dat dekt het.' : 'meer dan nodig.');
      rijen.forEach(function (r) { r.uit.textContent = aantallen[r.id] || 0; });
    }

    var el = maak('div', { class: 'bouw' },
      maak('p', { class: 'bouw-doel' }, maak('span', { tekst: 'Doel' }), doelEl),
      regelEl, meter, standEl, lijstEl,
      stof !== 'vocht' && zoeker.aantal() ? zoekvak() : null);
    el.append(maak('div', { class: 'bouw-acties' },
      maak('button', { type: 'button', class: 'knop licht smal', tekst: 'Voorbeeld', onclick: function () { aangepast = false; voorbeeld(); teken(); } }),
      maak('button', { type: 'button', class: 'knop tekst smal', tekst: 'Leegmaken', onclick: function () { aantallen = {}; aangepast = true; teken(); } })));

    return {
      el: el,
      ververs: function () { if (!aangepast) voorbeeld(); teken(); }
    };
  }

  function bouwStation(stap, i) {
    var takId = tak.id;
    var basis = 's-' + takId + '-' + stap.id;
    var knoop = maak('span', { class: 'knoop', 'aria-hidden': 'true', tekst: String(i + 1) });
    var klokEl = maak('p', { class: 'klok' });
    var danEl = maak('p', { class: 'dan-tekst' });
    var verversers = [];

    var kaart = maak('div', { class: 'kaart' },
      maak('div', { class: 'regel' }, maak('span', { class: 'label als', tekst: 'als' }), maak('p', { tekst: stapTekst(takId, stap, 'als') })),
      maak('div', { class: 'regel' }, maak('span', { class: 'label dan', tekst: 'dan' }), danEl));

    var vragen = [];
    var waarom = stapTekst(takId, stap, 'waarom');
    if (waarom) vragen.push({ label: 'Waarom?', id: basis + '-w', inhoud: maak('p', { class: 'tip', tekst: waarom }) });
    if (stap.doel && stap.producten) {
      var b = bouwer(stap);
      verversers.push(b.ververs);
      vragen.push({ label: 'Producten', id: basis + '-p', inhoud: b.el });
    } else if (stap.pakken) {
      var lijst = maak('ul', { class: 'pakken' });
      stap.pakken.forEach(function (p) { lijst.append(maak('li', { tekst: p })); });
      vragen.push({ label: 'Voorbeelden', id: basis + '-p', inhoud: lijst });
    }
    if (vragen.length) kaart.append(klapRij(vragen));

    var el = maak('article', { class: 'station ' + (i % 2 ? 'rechts' : 'links'), id: basis },
      knoop, maak('h2', { class: 'moment', tekst: stap.wanneer }), klokEl, kaart);

    function ververs() {
      var tijd = vensterTekst(stap);
      klokEl.textContent = tijd;
      klokEl.hidden = !tijd;
      var delen = stapTekst(takId, stap, 'dan').split('{doel}');
      danEl.textContent = '';
      danEl.append(delen[0]);
      if (delen.length > 1 && stap.doel) danEl.append(maak('b', { class: 'hoeveel', tekst: doelTekst(stap.doel) }), delen[1]);
      verversers.forEach(function (f) { f(); });
    }
    ververs();
    return { el: el, knoop: knoop, y: 0, ververs: ververs };
  }

  function tekenDagdoel() {
    if (!dagdoelEl) return;
    dagdoelEl.textContent = '';
    (tak.dagdoel || []).forEach(function (d) {
      var b = bereik(d), s = STOF[d.stof];
      dagdoelEl.append(maak('li', {}, maak('b', { tekst: (b.min === b.max ? b.min : b.min + ' tot ' + b.max) + ' ' + s.eenheid }), s.naam || null));
    });
  }

  function tekenTakkop() {
    var kop = $('#takkop');
    kop.textContent = '';
    if (basisTak.ook) {
      var vinkje = maak('input', { type: 'checkbox', id: 'ook-vink' });
      vinkje.checked = tak !== basisTak;
      vinkje.addEventListener('change', function () {
        vstaat.ook[basisTak.id] = vinkje.checked;
        bewaar(VSLEUTEL, vstaat);
        kiesTak(basisTak.id, false);
        $('#ook-vink').focus();
      });
      kop.append(maak('label', { class: 'vink ook-vink', for: 'ook-vink' }, vinkje, basisTak.ook.vraag));
    }
    if (tak.uitleg) kop.append(maak('p', { class: 'uitleg', tekst: tak.uitleg }));
    if (tak.sport) {
      var begin = tak.id in vstaat.start ? vstaat.start[tak.id] : tak.start;
      var invoer = maak('input', { type: 'time', id: 'starttijd', value: begin || '' });
      var hint = tak.tijdhint ? maak('p', { class: 'uitleg', hidden: !!begin, tekst: tak.tijdhint }) : null;
      invoer.addEventListener('input', function () {
        vstaat.start[tak.id] = invoer.value;
        bewaar(VSLEUTEL, vstaat);
        if (hint) hint.hidden = !!invoer.value;
        ververs();
      });
      kop.append(maak('div', { class: 'tijdrij' }, maak('label', { for: 'starttijd', tekst: tak.tijdvraag }), invoer));
      if (hint) kop.append(hint);
    }
    dagdoelEl = maak('ul', { class: 'dagdoel' });
    if ((tak.dagdoel || []).length) {
      kop.append(maak('div', { class: 'dagtotaal' }, maak('p', { class: 'dagtotaal-kop', tekst: 'Over de hele dag' }), dagdoelEl));
    }
    tekenDagdoel();
    tekstvakken(tak.id).forEach(function (t) {
      kop.append(maak('div', { class: 'eigen-vak' }, t.titel ? maak('b', { tekst: t.titel }) : null, maak('p', { tekst: t.tekst })));
    });
  }

  function ververs() {
    stations.forEach(function (s) { s.ververs(); });
    tekenDagdoel();
    bouwPad();
  }

  function kiesTak(id, doorGebruiker) {
    basisTak = V.takken.filter(function (t) { return t.id === id; })[0] || V.takken[0];
    tak = basisTak.ook && vstaat.ook[basisTak.id] ? basisTak.ook.tak : basisTak;
    vstaat.tak = basisTak.id;
    bewaar(VSLEUTEL, vstaat);
    takKnoppen.forEach(function (k) { k.setAttribute('aria-pressed', String(k.dataset.tak === basisTak.id)); });
    route.classList.toggle('ander-pad', tak !== basisTak);
    tekenTakkop();
    stations.forEach(function (s) { s.el.remove(); });
    stations = tak.stappen.map(function (stap, i) {
      var s = bouwStation(stap, i);
      route.insertBefore(s.el, finish);
      return s;
    });
    $('#v-slot').textContent = tak.slot || V.slot;
    // Wissel je halverwege van dag, dan begint de nieuwe dag bovenaan.
    if (doorGebruiker && $('#takkop').getBoundingClientRect().top < 0) {
      $('#takkop').scrollIntoView({ behavior: 'auto', block: 'start' });
    }
    balOpnieuw();
    bouwPad();
  }

  // ---------- Voeding: schema of producten ----------

  var vdeel = 'schema';
  var vKnoppen = doc.querySelectorAll('#v-wissel button');

  function toonVDeel(naam) {
    vdeel = naam === 'producten' ? 'producten' : 'schema';
    $('#deel-schema').hidden = vdeel !== 'schema';
    $('#deel-producten').hidden = vdeel !== 'producten';
    vKnoppen.forEach(function (k) { k.setAttribute('aria-pressed', String(k.dataset.deel === vdeel)); });
    var kop = vdeel === 'schema' ? V : V.zoeken;
    $('#v-titel').textContent = kop.titel;
    $('#v-intro').textContent = kop.intro;
    if (vdeel === 'schema') { balOpnieuw(); bouwPad(); }
    else {
      var bezigMetLaden = !extra.klaar && V.zoeken.extra ? laadExtra() : null;
      tekenZoek();
      if (bezigMetLaden) bezigMetLaden.then(tekenZoek);
    }
  }

  vKnoppen.forEach(function (k) { k.addEventListener('click', function () { toonVDeel(k.dataset.deel); }); });

  // De regels van de waardentabel: veld in de databank, naam, en of het een 'waarvan' is.
  var WAARDEN = [
    ['kcal', 'Energie'], ['kh', 'Koolhydraten'], ['suikers', 'waarvan suikers', true], ['eiwit', 'Eiwit'],
    ['vet', 'Vet'], ['verzadigd', 'waarvan verzadigd', true], ['vezels', 'Vezels'], ['zout', 'Zout']
  ];

  // Alles over één product: portie kiezen, wat die portie geeft en de waarden per 100 gram.
  function productBlad(p) {
    var eh = eenheidVan(p);
    var keuzes = p.porties.map(function (x) { return portieVan(p, x[0]); });
    keuzes.push({ naam: '100 ' + (eh === 'ml' ? 'ml' : 'gram'), gram: 100, eh: eh, kaal: true });
    keuzes.push({ naam: 'Zelf invullen', gram: null, eh: eh, kaal: true });
    var sp = standaardPortie(p);
    var gekozen = 0, aantal = 1, zelf = 100;
    keuzes.forEach(function (k, i) { if (k.naam === sp.naam) gekozen = i; });

    var kies = maak('select', { 'aria-label': 'Portie' });
    keuzes.forEach(function (k, i) {
      kies.append(maak('option', { value: String(i), tekst: k.kaal ? k.naam : k.naam + ' (' + komma(k.gram) + ' ' + k.eh + ')' }));
    });
    kies.value = String(gekozen);
    kies.addEventListener('change', function () { gekozen = Number(kies.value); teken(); });

    var aantalEl = maak('output', { tekst: '1' });
    function stap(d) { aantal = Math.max(1, Math.min(20, aantal + d)); teken(); }
    var teller = maak('span', { class: 'telknop' },
      maak('button', { type: 'button', 'aria-label': 'Een portie minder', tekst: '−', onclick: function () { stap(-1); } }),
      aantalEl,
      maak('button', { type: 'button', 'aria-label': 'Een portie meer', tekst: '+', onclick: function () { stap(1); } }));

    // Bij 'Zelf invullen' komt er een vak voor het aantal gram (of ml) in plaats van de teller.
    var zelfVeld = maak('input', { type: 'number', min: '1', max: '2000', step: '1', inputmode: 'decimal', value: '100',
      'aria-label': 'Hoeveel ' + (eh === 'ml' ? 'milliliter' : 'gram') });
    zelfVeld.addEventListener('input', function () {
      var n = Number(String(zelfVeld.value).replace(',', '.'));
      zelf = n > 0 && n <= 2000 ? n : 0;
      teken();
    });
    var zelfVak = maak('label', { class: 'blad-zelf' }, zelfVeld, eh);

    var gramEl = maak('p', { class: 'blad-gram' });
    var khEl = maak('b'), eiwitEl = maak('b');
    var kolomEl = maak('th', { scope: 'col' });
    var cellen = {};
    var romp = maak('tbody');
    WAARDEN.forEach(function (w) {
      cellen[w[0]] = maak('td');
      // NEVO geeft natrium; het zout is daaruit berekend en dat moet zichtbaar zijn.
      var label = w[0] === 'zout' && p.herkomst === 'nevo' ? 'Zout (berekend uit natrium)' : w[1];
      romp.append(maak('tr', { class: w[2] ? 'waarvan' : null },
        maak('th', { scope: 'row', tekst: label }), cellen[w[0]], maak('td', { tekst: hoeveelheid(p, w[0], 100) })));
    });

    function teken() {
      var eigen = keuzes[gekozen].gram == null;
      var gram = eigen ? zelf : keuzes[gekozen].gram * aantal;
      var keh = keuzes[gekozen].eh;
      teller.hidden = eigen;
      zelfVak.hidden = !eigen;
      aantalEl.textContent = aantal;
      gramEl.textContent = eigen ? '' : 'Dat is ' + komma(gram) + (keh === 'ml' ? ' ml.' : ' gram.');
      khEl.textContent = hoeveelheid(p, 'kh', gram);
      eiwitEl.textContent = hoeveelheid(p, 'eiwit', gram);
      kolomEl.textContent = komma(gram) + ' ' + keh;
      WAARDEN.forEach(function (w) { cellen[w[0]].textContent = hoeveelheid(p, w[0], gram); });
    }
    teken();

    // Bij een merkproduct: de waarden zijn door gebruikers ingevuld. Een bronvermelding per
    // product staat er op verzoek van het team niet bij (zie voeding.zoeken.bron in inhoud.js).
    var bron;
    if (p.herkomst === 'off') {
      bron = maak('p', { class: 'klein' }, (p.merk ? 'Merkproduct' : 'Product') +
        ': waarden ingevuld door gebruikers, kan fouten bevatten. ');
      if (/^\d{4,20}$/.test(String(p.code || ''))) {
        bron.append(maak('a', { href: 'https://world.openfoodfacts.org/product/' + p.code, target: '_blank', rel: 'noopener', tekst: 'Bekijk het etiket' }));
      }
    }

    // Ter vergelijking: wat de speler zelf op de gekozen dag nodig heeft.
    var doelen = {};
    (tak.dagdoel || []).forEach(function (d) { doelen[d.stof] = d; });
    var vergelijk = doelen.kh && doelen.eiwit ? maak('p', { class: 'blad-doel',
      tekst: 'Ter vergelijking: op een ' + tak.naam.toLowerCase() + ' heb je bij ' + vstaat.gewicht + ' kg ' +
        doelTekst(doelen.kh) + ' en ' + doelTekst(doelen.eiwit) + ' nodig.' }) : null;

    // Ongekookt product: zeg het erbij en bied de gekookte variant aan.
    var soort = ongekookt(p), droog = null;
    if (soort) {
      droog = maak('p', { class: 'let-op' }, 'Dit zijn de waarden van het ongekookte product. Weeg je wat er op je bord ligt, kies dan de gekookte variant. ',
        maak('button', { type: 'button', class: 'link', tekst: 'Zoek ' + soort + ' gekookt', onclick: function () {
          toonVDeel('producten');
          $('#zoekveld').value = soort + ' gekookt';
          tekenZoek();
          $('#k-zoek').scrollIntoView({ block: 'start' });
        } }));
    }

    return maak('div', { class: 'blad' },
      droog,
      maak('div', { class: 'blad-kies' }, kies, teller, zelfVak),
      gramEl,
      maak('div', { class: 'blad-tegels' },
        maak('p', {}, khEl, 'koolhydraten'),
        maak('p', {}, eiwitEl, 'eiwit')),
      vergelijk,
      maak('table', { class: 'waarden' },
        maak('thead', {}, maak('tr', {}, maak('th', { scope: 'col' }, maak('span', { class: 'onzichtbaar', tekst: 'Voedingswaarde' })), kolomEl, maak('th', { scope: 'col', tekst: '100 ' + eh }))),
        romp),
      bron);
  }

  var PER_KEER = 30;          // zoveel resultaten per keer; 'Toon meer' laat de volgende zien
  var zoekStand = { term: null, lijst: [], getoond: 0, treft: GEEN_UITKOMST.treft };

  // ---------- Laatst bekeken ----------
  //
  // De producten die iemand het laatst heeft opengeklapt of in het schema heeft gezet, op het
  // eigen toestel. Ze staan bij Producten zolang er nog niets getypt is, en in het zoekveld van
  // het schema als het leeg is. Bewaard wordt alleen een sleutel (bron, code, naam, merk).

  var RSLEUTEL = 'teamgids.recent.v1';
  var MAX_RECENT = 8;

  function recentLijst() {
    var r = lees(RSLEUTEL, []);
    return Array.isArray(r) ? r.filter(function (x) { return typeof x === 'string'; }) : [];
  }

  function onthoudBekeken(p) {
    var sleutel = zoeker.sleutelVan(p);
    bewaar(RSLEUTEL, [sleutel].concat(recentLijst().filter(function (x) { return x !== sleutel; })).slice(0, MAX_RECENT));
  }

  // De producten die nu te vinden zijn (de grote databanken laden pas als iemand gaat zoeken).
  function recenteProducten(max) {
    return recentLijst().map(zoeker.vind).filter(Boolean).slice(0, max || MAX_RECENT);
  }

  function tekenRecent() {
    var vak = $('#recent-lijst'), lijst = recenteProducten(6);
    vak.textContent = '';
    $('#zoek-recent').hidden = !lijst.length;
    // Zonder geschiedenis staan er een paar voorbeelden om mee te beginnen.
    $('#zoek-voorbeelden').hidden = !!lijst.length;
    lijst.forEach(function (p, i) { vak.append(vondstRij(p, 'recent-' + i, GEEN_UITKOMST.treft).el); });
  }

  // De knoppen om een brede zoekopdracht preciezer te maken ('kaas' -> 'kaas belegen').
  function tekenVerfijn(term) {
    var vak = $('#zoek-verfijn'), knoppen = zoeker.verfijningen(laatste, 6);
    vak.textContent = '';
    vak.hidden = !knoppen.length;
    if (!knoppen.length) return;
    vak.append(maak('span', { class: 'verfijn-label', tekst: 'Preciezer:' }));
    knoppen.forEach(function (k) {
      vak.append(maak('button', { type: 'button', class: 'chip', tekst: k.tekst,
        'aria-label': term.trim() + ' ' + k.tekst,
        onclick: function () {
          $('#zoekveld').value = term.trim() + ' ' + k.tekst;
          tekenZoek();
        } }));
    });
  }

  function vondstRij(p, i, treft) {
    var sp = standaardPortie(p);
    var id = 'blad-' + i;
    var houder = maak('div', { class: 'extra', id: id, hidden: true });
    var knop = maak('button', { type: 'button', class: 'vondst klap', 'aria-expanded': 'false', 'aria-controls': id,
      onclick: function () { open(houder.hidden, true); } },
      maak('span', { class: 'pn' }, naamMetTreffers(p.naam, treft || zoekStand.treft),
        p.merk ? maak('span', { class: 'pmerk', tekst: p.merk }) : null,
        maak('span', { class: 'pp' },
          ongekookt(p) ? maak('span', { class: 'tag', tekst: 'ongekookt' }) : null,
          portieTekst(p, sp) + ': ' + hoeveelheid(p, 'kh', sp.gram) + ' koolhydraten · ' + hoeveelheid(p, 'eiwit', sp.gram) + ' eiwit')),
      maak('span', { class: 'pijl', 'aria-hidden': 'true' }));
    // Het blad wordt pas gemaakt als het opengaat, en opnieuw als gewicht of dag is veranderd.
    // Klapt iemand het zelf open, dan komt het bij 'laatst bekeken'.
    function open(ja, zelf) {
      houder.textContent = '';
      if (ja) houder.append(productBlad(p));
      houder.hidden = !ja;
      knop.setAttribute('aria-expanded', String(ja));
      if (ja && zelf) onthoudBekeken(p);
    }
    return { el: maak('div', { class: 'vondst-rij' }, knop, houder), open: open };
  }

  function toonMeer() {
    var vak = $('#zoek-uit'), lijst = zoekStand.lijst;
    var oud = vak.querySelector('.meer-tonen');
    if (oud) oud.remove();
    var tot = Math.min(lijst.length, zoekStand.getoond + PER_KEER);
    for (var i = zoekStand.getoond; i < tot; i++) {
      var rij = vondstRij(lijst[i], i);
      vak.append(rij.el);
      if (lijst.length === 1) rij.open(true);
    }
    zoekStand.getoond = tot;
    if (tot < lijst.length) {
      vak.append(maak('button', { type: 'button', class: 'knop licht vol meer-tonen',
        tekst: 'Toon meer (' + (lijst.length - tot).toLocaleString('nl-NL') + ' over)', onclick: toonMeer }));
    }
  }

  function tekenZoek() {
    var term = $('#zoekveld').value;
    var vak = $('#zoek-uit'), stand = $('#zoek-stand');
    vak.textContent = '';
    $('#zoek-verfijn').hidden = true;
    var laadt = extra.status === 'laden';
    if (kaal(term).length < 2) {
      stand.textContent = laadt ? 'De databank wordt geladen.' : zoeker.aantal().toLocaleString('nl-NL') + ' producten in de databank.';
      tekenRecent();
      return;
    }
    $('#zoek-voorbeelden').hidden = true;
    $('#zoek-recent').hidden = true;
    var gevonden = zoek(term);
    if (!gevonden.length) {
      stand.textContent = laadt ? 'De databank wordt nog geladen.' : 'Niets gevonden voor ‘' + term.trim() + '’. Probeer een korter woord.';
      return;
    }
    var aantal = (gevonden.length === 1 ? '1 product' : gevonden.length.toLocaleString('nl-NL') + ' producten');
    var melding = zoekMelding(laatste, term);
    stand.textContent = laatste.vaag || laatste.deels ? melding : aantal + ' gevonden.' + (melding ? ' ' + melding : '');
    zoekStand = { term: term, lijst: gevonden, getoond: 0, treft: laatste.treft };
    tekenVerfijn(term);
    toonMeer();
  }

  // Ongekookte rijst, pasta en dergelijke: de waarden gelden voor het droge product, terwijl
  // je meestal weegt wat er gekookt op je bord ligt. Havermout weeg je wel droog en valt erbuiten.
  var ZETMEEL = /(^| )(rijst|[a-z]+rijst|pasta|spaghetti|macaroni|penne|fusilli|tagliatelle|noedels?|mie|mihoen|couscous|quinoa|bulgur|orzo)( |$)/;
  var GEEN_ZETMEEL = /(chocolade|speculoos|noten|pinda|hazelnoot|sesam|tomaten|kerrie|curry|saus|wafel|cracker|crackers|meel|olie|drink|melk|koek)/;

  function ongekookt(p) {
    var n = p.woorden.join(' ');
    var m = ZETMEEL.exec(n);
    if (!m || (p.kh || 0) < 55 || Zoeker.BEREID.test(n) || /\b(gaar|kant en klaar|magnetron)\b/.test(n) || GEEN_ZETMEEL.test(n)) return '';
    return /rijst$/.test(m[2]) ? 'rijst' : m[2];
  }

  function bouwZoek() {
    var Z = V.zoeken;
    var veld = $('#zoekveld');
    // Met tienduizenden producten pas zoeken als er even niet getypt wordt.
    var wacht;
    veld.addEventListener('input', function () { clearTimeout(wacht); wacht = setTimeout(tekenZoek, zoeker.aantal() > 5000 ? 150 : 0); });
    (Z.voorbeelden || []).forEach(function (woord) {
      $('#zoek-voorbeelden').append(maak('button', { type: 'button', class: 'chip', tekst: woord,
        onclick: function () { veld.value = woord; tekenZoek(); } }));
    });
    $('#recent-wis').addEventListener('click', function () {
      bewaar(RSLEUTEL, []);
      tekenZoek();
      meld('Lijst gewist');
    });
  }

  function tekenVoeding() {
    $('#v-bron').textContent = V.bron || '';
    $('#v-bron').hidden = !V.bron;
    var zBron = $('#z-bron'), Zb = V.zoeken;
    zBron.hidden = !Zb.bron;
    zBron.textContent = Zb.bron ? Zb.bron + (Zb.licentie ? ' ' : '') : '';
    if (Zb.bron && Zb.licentie) {
      zBron.append(maak('a', { href: Zb.licentie.adres, target: '_blank', rel: 'noopener', tekst: Zb.licentie.tekst }), '.');
    }

    var schuif = $('#gewicht');
    schuif.min = V.gewicht.min;
    schuif.max = V.gewicht.max;
    schuif.value = vstaat.gewicht;
    $('#gewicht-uit').textContent = vstaat.gewicht + ' kg';
    schuif.addEventListener('input', function () {
      vstaat.gewicht = Number(schuif.value);
      $('#gewicht-uit').textContent = vstaat.gewicht + ' kg';
      bewaar(VSLEUTEL, vstaat);
      ververs();
    });

    V.takken.forEach(function (t) {
      var k = maak('button', { type: 'button', 'data-tak': t.id, tekst: t.naam, onclick: function () { kiesTak(t.id, true); } });
      takKnoppen.push(k);
      $('#takken').append(k);
    });
    kiesTak(vstaat.tak);
  }

  function midden(elem, kader) {
    var b = elem.getBoundingClientRect();
    return { x: b.left + b.width / 2 - kader.left, y: b.top + b.height / 2 - kader.top };
  }

  // Het pad loopt van knoop naar knoop en eindigt boven de korf.
  var STAPJES = 48;   // punten per bocht: genoeg voor een vloeiende baan, en snel uit te rekenen
  function bouwPad() {
    if (schermen.voeding.hidden || vdeel !== 'schema' || !stations.length) return;
    var kader = route.getBoundingClientRect();
    var tiende = function (v) { return Math.round(v * 10) / 10; };
    var punten = stations.map(function (s) {
      var p = midden(s.knoop, kader);
      s.y = p.y;
      return { x: tiende(p.x), y: tiende(p.y) };
    });
    var mond = midden($('#mond'), kader);
    punten.push({ x: tiende(mond.x), y: tiende(mond.y - 20) });

    var d = 'M' + punten[0].x + ' ' + punten[0].y;
    padX = [punten[0].x]; padY = [punten[0].y]; padL = [0];
    for (var i = 1; i < punten.length; i++) {
      var a = punten[i - 1], b = punten[i], m = tiende((a.y + b.y) / 2);
      d += ' C' + a.x + ' ' + m + ' ' + b.x + ' ' + m + ' ' + b.x + ' ' + b.y;
      // Dezelfde bocht in stapjes (een kubische Bézier met dezelfde punten als in d).
      for (var k = 1; k <= STAPJES; k++) {
        var t = k / STAPJES, u = 1 - t;
        var x = (u * u * u + 3 * u * u * t) * a.x + (3 * u * t * t + t * t * t) * b.x;
        var y = u * u * u * a.y + 3 * u * t * m + t * t * t * b.y;
        var n = padX.length - 1;
        padL.push(padL[n] + Math.sqrt((x - padX[n]) * (x - padX[n]) + (y - padY[n]) * (y - padY[n])));
        padX.push(x);
        padY.push(Math.max(y, padY[n]));
      }
    }
    padBasis.setAttribute('d', d);
    padSpoor.setAttribute('d', d);
    totaal = padL[padL.length - 1];
    yBegin = punten[0].y;
    yEind = punten[punten.length - 1].y;
    if (balL === null) {
      // Eerste keer of een andere dag: de bal staat meteen op zijn plek.
      balL = doelAfstand();
      zetBal(balL);
    } else {
      balL = Math.min(balL, totaal);
      vraagBij();
    }
  }

  // Een nieuwe dag of terug naar het schema: de bal rolt niet vanaf de oude plek.
  function balOpnieuw() { balL = null; }

  // Zoek in een oplopende rij de twee punten waar w tussen zit; geeft de index en de fractie.
  function zoekIn(rij, w) {
    var laag = 0, hoog = rij.length - 1;
    if (w <= rij[0]) return { i: 0, f: 0 };
    if (w >= rij[hoog]) return { i: hoog - 1, f: 1 };
    while (hoog - laag > 1) {
      var m = (laag + hoog) >> 1;
      if (rij[m] < w) laag = m; else hoog = m;
    }
    var stuk = rij[hoog] - rij[laag];
    return { i: laag, f: stuk > 0 ? (w - rij[laag]) / stuk : 0 };
  }

  // Waar de bal hoort bij de scrolstand, als afstand langs het pad.
  function doelAfstand() {
    var kader = route.getBoundingClientRect();
    var hv = window.innerHeight;
    // De meetlijn zakt van 40% naar 90% van het scherm, zodat de bal de korf altijd haalt.
    var f = Math.min(1, Math.max(0, -kader.top / Math.max(1, kader.height - hv)));
    var y = Math.min(yEind, Math.max(yBegin, hv * (0.4 + 0.5 * f) - kader.top));
    var z = zoekIn(padY, y);
    return padL[z.i] + z.f * (padL[z.i + 1] - padL[z.i]);
  }

  function zetBal(l) {
    var z = zoekIn(padL, l);
    var x = padX[z.i] + z.f * (padX[z.i + 1] - padX[z.i]);
    var y = padY[z.i] + z.f * (padY[z.i + 1] - padY[z.i]);
    bal.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
    // Echt rollen: de bal draait precies zoveel als hij aflegt (straal 14 px).
    balDraai.style.transform = 'rotate(' + (l * 180 / (Math.PI * 14)).toFixed(1) + 'deg)';
    padSpoor.style.strokeDasharray = l.toFixed(1) + ' ' + (totaal + 20).toFixed(1);
    stations.forEach(function (s) { s.el.classList.toggle('bereikt', s.y <= y + 1); });
    route.classList.toggle('raak', l >= totaal - 1);
  }

  // Elk beeld schuift de bal een stuk naar zijn doel: hij rolt mee, met een korte naloop,
  // ook als de telefoon de scrolstand met horten doorgeeft. Klaar als hij er is.
  function stapBal(tijd) {
    if (schermen.voeding.hidden || vdeel !== 'schema' || !totaal) { balBezig = false; vorigeTijd = 0; return; }
    var doel = doelAfstand();
    var dt = vorigeTijd ? Math.min(64, tijd - vorigeTijd) : 16;
    vorigeTijd = tijd;
    if (balL === null || (bewegingUit && bewegingUit.matches)) balL = doel;
    else balL += (doel - balL) * (1 - Math.exp(-dt / 90));
    if (Math.abs(doel - balL) < 0.3) balL = doel;
    zetBal(balL);
    if (balL !== doel) requestAnimationFrame(stapBal);
    else { balBezig = false; vorigeTijd = 0; }
  }

  function vraagBij() {
    if (!balBezig) { balBezig = true; requestAnimationFrame(stapBal); }
  }

  window.addEventListener('scroll', vraagBij, { passive: true });
  window.addEventListener('resize', bouwPad);
  if ('ResizeObserver' in window) new ResizeObserver(bouwPad).observe(route);

  // ---------- Bewegen: agenda, training, logboek, testen (en het overzicht) ----------

  var B = INHOUD.bewegen;
  var DSLEUTEL = 'teamgids.deel.v1';
  var DELEN = ['agenda', 'training', 'voortgang', 'testen', 'overzicht'];
  var deel = lees(DSLEUTEL, 'agenda');
  if (deel === 'logboek') deel = 'voortgang';  // het tabblad Logboek heet in de code 'voortgang'
  if (DELEN.indexOf(deel) < 0) deel = 'agenda';
  var deelKnoppen = doc.querySelectorAll('#b-wissel button');

  // ---------- De gedeelde opslag ----------
  //
  // Staat er in inhoud.js een adres bij 'koppeling', dan gaan de agenda, het logboek en de
  // testen naar het Google Sheet van de club. Elk bericht krijgt de naam
  // en de teamcode mee; het script bij het Sheet (koppeling/Code.gs) controleert de code.
  // Zonder adres draait de proefversie, die alles op het eigen toestel houdt.

  var ADRES = (B.koppeling && B.koppeling.adres) || '';
  var WSLEUTEL = 'teamgids.wie.v1';
  var ik = lees(WSLEUTEL, null);

  function vraag(bericht) {
    var b = {
      naam: ik ? ik.naam : '',
      code: ik ? ik.code || '' : '',
      bcode: ik && ik.begeleider ? ik.bcode || '' : ''
    };
    Object.keys(bericht).forEach(function (k) { b[k] = bericht[k]; });
    // Als platte tekst verstuurd: dan stelt de browser vooraf geen controlevraag, die het script niet kan beantwoorden.
    return fetch(ADRES, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) })
      .then(function (r) {
        if (!r.ok) throw new Error('net');
        return r.text();
      })
      .then(function (ruw) {
        var a = null, f;
        try { a = JSON.parse(ruw); } catch (e) { /* geen geldig antwoord */ }
        if (!a || !a.ok) {
          f = new Error('koppeling');
          f.fout = a ? a.fout || 'onbekend' : 'antwoord';
          throw f;
        }
        // Aan de teamcode ziet de opslag bij welk team iemand hoort (1 of 2).
        if (a.team && ik && !('code' in bericht) && ik.team !== a.team) {
          ik.team = a.team;
          bewaar(WSLEUTEL, ik);
        }
        // Aan de begeleiderscode ziet de opslag welk team een begeleider ziet ('beide', '1' of '2').
        if (a.bteam && ik && ik.begeleider && !('code' in bericht) && ik.bteam !== a.bteam) {
          ik.bteam = a.bteam;
          bewaar(WSLEUTEL, ik);
        }
        // Een begeleider heeft deze naam hersteld (een tikfout, of twee namen voor één speler):
        // de telefoon gaat verder onder de goede naam.
        if (a.naam && ik && ik.naam && a.naam !== ik.naam && (bericht.naam == null || bericht.naam === ik.naam)) {
          ik.naam = a.naam;
          bewaar(WSLEUTEL, ik);
          naamHersteld();
        }
        return a;
      });
  }

  function naamHersteld() {
    eigenGehaald = 0;   // het schema hoort bij een naam
    tekenIkKnoppen();
    // Even later, zodat de melding van wat de speler net deed eerst te lezen is.
    setTimeout(function () { if (ik) meld('Je staat nu als ' + ik.naam + ' in de lijst'); }, 2600);
  }

  function foutTekst(f) {
    var soort = f && f.fout;
    return soort === 'code' ? 'De teamcode klopt niet.'
      : soort === 'begeleider' ? 'De begeleiderscode klopt niet.'
      : soort === 'instellen' ? 'De koppeling is nog niet ingesteld.'
      : soort === 'vol' ? 'De opslag is vol. Meld het aan de beheerder.'
      : soort === 'invoer' ? 'Dat kon niet worden opgeslagen.'
      : soort === 'antwoord' || soort === 'onbekend' ? 'De opslag antwoordt niet goed. Meld het aan de beheerder.'
      : 'Geen verbinding. Probeer het later opnieuw.';
  }

  // Een naam zoals het script hem ook bewaart (zie naamVan in koppeling/Code.gs).
  function nettoNaam(s) {
    return String(s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/^[=+\-@\s]+/, '').trim().slice(0, 30).replace(/\s+/g, ' ').trim();
  }

  // De agenda en het versturen van logboek en testen kan pas als naam en teamcode bekend zijn.
  function opSlot() { return !!ADRES && !(ik && ik.naam && ik.code); }
  function magOverzicht() { return !!(ADRES && ik && ik.naam && ik.code && ik.begeleider && ik.bcode); }

  // ---------- Wedstrijden uit de opslag ----------
  //
  // De uitslag van een wedstrijdanalyse staat in het tabblad Wedstrijden van het Sheet
  // (scripts\teamgids_export.py --stuur in korfbal-analyse zet hem daar neer). De app bewaart
  // een kopie op het toestel en vraagt alleen op wat nieuw of veranderd is. Staat er voor dit
  // team niets in de opslag, dan toont wedstrijd.js de wedstrijden uit wedstrijden.js.

  var WDSLEUTEL = 'teamgids.wedstrijden.v1';
  var wdGehaald = 0;

  // De kopie op het toestel hoort bij een naam en een teamcode: [{ sleutel, versie, w }].
  function wdKopie() {
    var k = lees(WDSLEUTEL, null);
    return k && k.wie === wieNu() && Array.isArray(k.lijst) ? k.lijst : [];
  }

  function toonWedstrijden() {
    if (!WEDSTRIJD) return;
    WEDSTRIJD.zet(wdKopie().map(function (x) { return x.w; }));
    zetWedstrijdKnop();
  }

  // Hoogstens eens per vijf minuten; een opslag van voor de wedstrijden kent de vraag niet
  // en dan blijft staan wat er stond.
  function haalWedstrijden() {
    if (!WEDSTRIJD || !ADRES || opSlot() || Date.now() - wdGehaald < 5 * 60000) return;
    wdGehaald = Date.now();
    var wie = wieNu(), oud = wdKopie(), heb = {};
    oud.forEach(function (x) { heb[x.sleutel] = x.versie; });
    vraag({ soort: 'wedstrijden', heb: heb }).then(function (a) {
      var uit = a.wedstrijden;
      if (!uit || !Array.isArray(uit.lijst) || wie !== wieNu()) return;
      var nieuw = {};
      (uit.nieuw || []).forEach(function (x) { nieuw[x.sleutel] = x.gegevens; });
      var lijst = [];
      uit.lijst.forEach(function (x) {
        var had = oud.filter(function (o) { return o.sleutel === x.sleutel && o.versie === x.versie; })[0];
        var w = nieuw[x.sleutel] || (had && had.w);
        if (!w) return;
        w.team = x.team;
        lijst.push({ sleutel: x.sleutel, versie: x.versie, w: w });
      });
      // Alleen opnieuw tekenen als er iets veranderd is: wie zit te lezen, blijft waar hij was.
      function merk(l) { return l.map(function (x) { return x.sleutel + '@' + x.versie; }).join(); }
      if (merk(lijst) === merk(oud)) return;
      bewaar(WDSLEUTEL, { wie: wie, lijst: lijst });
      toonWedstrijden();
    }).catch(function () { /* geen bereik of een oudere opslag */ });
  }

  function toonDeel(naam) {
    if (naam === 'overzicht' && !magOverzicht()) naam = 'agenda';
    deel = naam;
    bewaar(DSLEUTEL, naam);
    DELEN.forEach(function (d) { $('#deel-' + d).hidden = d !== naam; });
    deelKnoppen.forEach(function (k) {
      if (k.dataset.deel === 'overzicht') k.hidden = !magOverzicht();
      k.setAttribute('aria-pressed', String(k.dataset.deel === naam));
    });
    $('#b-wissel').classList.toggle('vijf', magOverzicht());
    if (naam === 'agenda') tekenAgenda();
    else if (naam === 'training' || naam === 'voortgang') { tekenLogboek(); haalEigenSchema(); }
    else if (naam === 'testen') { tekenTesten(); werkGedeeldeTestenBij(); }
    else tekenOverzicht();
  }

  deelKnoppen.forEach(function (k) { k.addEventListener('click', function () { toonDeel(k.dataset.deel); }); });

  // ---------- Agenda ----------
  //
  // De agenda praat met 'agendaOpslag': haal() geeft de stand, stuur(actie) voert één
  // wijziging door en geeft de nieuwe stand terug. Elke wijziging is een losse actie
  // (nieuw, reactie, weg), zodat twee spelers die tegelijk iets doen elkaar niet overschrijven.
  // Zonder koppeling is dat de proefopslag op het toestel zelf, met koppeling het Google Sheet.

  var ASLEUTEL = 'teamgids.agenda.proef.v1';
  var KSLEUTEL = 'teamgids.agenda.kopie.v1';

  function pasToe(stand, actie) {
    if (actie.soort === 'nieuw') {
      stand.sessies.push(actie.sessie);
    } else if (actie.soort === 'weg') {
      stand.sessies = stand.sessies.filter(function (s) { return s.id !== actie.id; });
    } else if (actie.soort === 'moment-noot') {
      stand.sessies.forEach(function (s) { if (s.id === actie.id) s.opmerking = actie.opmerking; });
    } else if (actie.soort === 'reactie') {
      stand.sessies.forEach(function (s) {
        if (s.id !== actie.id) return;
        if (actie.komt == null) delete s.reacties[actie.naam];
        else s.reacties[actie.naam] = { komt: actie.komt, begeleider: !!actie.begeleider, team: actie.team || '' };
      });
    }
    return stand;
  }

  // De laatst opgehaalde agenda blijft op het toestel staan, voor als er even geen bereik is.
  function onthoud(a) {
    // vast = de vaste trainingen zoals de club ze heeft ingesteld; null = niet ingesteld (of
    // een opslag met een ouder script): dan geldt de lijst uit inhoud.js.
    var stand = { sessies: a.sessies || [], vast: Array.isArray(a.vast) ? a.vast : null };
    bewaar(KSLEUTEL, stand);
    return stand;
  }

  var agendaOpslag = ADRES ? {
    gedeeld: true,
    haal: function () { return vraag({ soort: 'haal' }).then(onthoud); },
    stuur: function (actie) { return vraag(actie).then(onthoud); }
  } : {
    gedeeld: false,
    haal: function () { return Promise.resolve(lees(ASLEUTEL, { sessies: [] })); },
    stuur: function (actie) {
      var stand = pasToe(lees(ASLEUTEL, { sessies: [] }), actie);
      bewaar(ASLEUTEL, stand);
      return Promise.resolve(stand);
    }
  };

  var agendaStand = { sessies: [] };
  var WEKEN = Math.max(1, B.agenda.weken || 5);
  var periode = 0;        // 0 = vanaf deze week, 1 = de weken daarna, -1 = de weken ervoor
  var gekozenDag = null;  // de dag die in de kalender is aangetikt
  var watBewerk = null;   // het moment waarbij iemand intikt wat er gedaan wordt: { id, tekst }

  function tekenAlles(stand) {
    agendaStand = stand;
    tekenProefnoot();
    tekenLegendaVast();
    tekenKalender();
    tekenSessies();
  }

  function doe(actie, melding) {
    var vorige = agendaStand;
    // De gedeelde opslag doet er een paar tellen over: laat de wijziging alvast zien.
    if (agendaOpslag.gedeeld) tekenAlles(pasToe(JSON.parse(JSON.stringify(agendaStand)), actie));
    agendaOpslag.stuur(actie).then(function (stand) {
      tekenAlles(stand);
      if (melding) meld(melding);
    }).catch(function (f) {
      tekenAlles(vorige);
      if (f && f.fout === 'code') codeKloptNiet();
      else meld(agendaOpslag.gedeeld ? 'Niet opgeslagen. ' + foutTekst(f) : 'Opslaan is niet gelukt. Probeer het opnieuw.');
    });
  }

  // De club heeft de teamcode veranderd: vraag hem opnieuw.
  function codeKloptNiet() {
    ik.code = '';
    bewaar(WSLEUTEL, ik);
    openWelkom(true, 'De teamcode klopt niet meer. Vul hem opnieuw in.');
  }

  function sessiesOp(datum) {
    return agendaStand.sessies.filter(function (s) { return s.datum === datum; })
      .sort(function (a, b) { return a.tijd < b.tijd ? -1 : 1; });
  }
  function wieKomen(s) {
    return Object.keys(s.reacties || {}).filter(function (n) { return s.reacties[n].komt; });
  }
  function heeftBegeleider(s) {
    return wieKomen(s).some(function (n) { return s.reacties[n].begeleider; });
  }
  // Een testdag: een moment waarbij een begeleider 'Dit is een testdag' heeft aangevinkt.
  function isTestdag(s) { return !!s && s.soort === 'test'; }
  // De eerstvolgende testdag uit de agenda, voor bij Testen. Zonder agenda in beeld telt de
  // laatst opgehaalde.
  function volgendeTestdag() {
    var vandaag = iso(new Date());
    var stand = agendaStand.sessies.length ? agendaStand : lees(agendaOpslag.gedeeld ? KSLEUTEL : ASLEUTEL, null);
    return ((stand && Array.isArray(stand.sessies) && stand.sessies) || []).filter(function (s) { return isTestdag(s) && s.datum >= vandaag; })
      .sort(function (a, b) { return (a.datum + a.tijd) < (b.datum + b.tijd) ? -1 : 1; })[0] || null;
  }
  // De vaste trainingen van de week: zoals de club ze in de app heeft ingesteld (Team > Beheer),
  // anders de lijst uit inhoud.js. Een training van alleen het andere team valt weg.
  function vastLijst() {
    var lijst = Array.isArray(agendaStand.vast) ? agendaStand.vast : B.agenda.vast || [];
    return lijst.filter(function (v) { return v && v.dag && (!v.team || !ik || !ik.team || v.team === ik.team); });
  }
  function vastOp(datum) {
    var dag = weekdag(datum);
    return vastLijst().filter(function (v) { return v.dag === dag; });
  }
  // De regel in de legenda van de kalender die zegt wat de licht gekleurde dagen zijn.
  function tekenLegendaVast() {
    var regel = $('#legenda-vast');
    if (!regel) return;
    var namen = vastLijst().map(function (v) { return String(v.naam || '').toLowerCase(); })
      .filter(function (naam, i, alle) { return naam && alle.indexOf(naam) === i; });
    regel.textContent = '';
    regel.hidden = !namen.length;
    if (namen.length) regel.append(maak('span', { class: 'vlak' }), namen.join(', '));
  }

  // In welk blok van weken valt deze dag?
  function toonPeriodeVan(datum) {
    var dagen = Math.round((vanIso(datum) - maandag(new Date())) / 864e5);
    periode = Math.floor(dagen / (WEKEN * 7));
  }

  function kiesDag(datum) {
    gekozenDag = datum;
    tekenKalender();
    tekenSessies();
  }

  // De kalender: per dag hoeveel er komen en of er een begeleider bij is.
  function tekenKalender() {
    var begin = plus(maandag(new Date()), periode * WEKEN * 7);
    var eind = plus(begin, WEKEN * 7 - 1);
    var vandaag = iso(new Date());
    var kal = $('#kal');
    var gepland = 0, geweest = 0, zonder = 0, ikKom = 0;

    $('#kal-titel').textContent = begin.getDate() + ' ' + MAANDEN[begin.getMonth()] + ' t/m ' + eind.getDate() + ' ' + MAANDEN[eind.getMonth()];
    kal.textContent = '';
    DAGEN.forEach(function (d) { kal.append(maak('span', { class: 'kal-dag', 'aria-hidden': 'true', tekst: d })); });

    for (var i = 0; i < WEKEN * 7; i++) {
      var d = plus(begin, i), datum = iso(d);
      var lijst = sessiesOp(datum), vast = vastOp(datum);
      var namen = {}, begeleid = lijst.length > 0;
      lijst.forEach(function (s) {
        var met = heeftBegeleider(s);
        wieKomen(s).forEach(function (n) { namen[n] = true; });
        if (!met) begeleid = false;
        if (datum < vandaag) geweest++;
        else {
          gepland++;
          if (!met) zonder++;
          if (ik && s.reacties[ik.naam] && s.reacties[ik.naam].komt) ikKom++;
        }
      });
      var n = Object.keys(namen).length;
      var test = lijst.some(isTestdag);
      var label = dagVol(datum) + ': ' + (lijst.length
        ? (test ? 'testdag, ' : '') + (lijst.length === 1 ? '1 training' : lijst.length + ' trainingen') + ', ' + (n === 1 ? '1 komt' : n + ' komen') +
          (begeleid ? ', met begeleider' : ', nog geen begeleider')
        : 'niets gepland in de sportschool') +
        vast.map(function (v) { return '; ' + v.naam.toLowerCase(); }).join('');
      kal.append(maak('button', {
        type: 'button', 'data-datum': datum, 'aria-label': label, 'aria-pressed': String(datum === gekozenDag),
        class: 'dagcel' + (datum < vandaag ? ' voorbij' : '') + (datum === vandaag ? ' vandaag' : '') + (vast.length ? ' vast' : '') + (test ? ' test' : '')
      },
        // Boven het getal: de maand (op de eerste dag), of 'test' op een testdag.
        maak('span', { class: 'mnd', tekst: test ? 'test' : d.getDate() === 1 || i === 0 ? MAANDEN[d.getMonth()] : '' }),
        maak('span', { class: 'nr', tekst: String(d.getDate()) }),
        maak('span', { class: lijst.length ? 'punt ' + (begeleid ? 'met' : 'zonder') : 'punt geen', tekst: lijst.length ? String(n) : '' })));
    }

    var som = gepland
      ? (gepland === 1 ? '1 training gepland' : gepland + ' trainingen gepland') +
        (zonder ? ', ' + zonder + ' nog zonder begeleider.' : ', overal is een begeleider.') +
        (ik && ik.naam ? (ikKom ? ' Jij komt naar ' + ikKom + '.' : ' Jij hebt je nog nergens voor opgegeven.') : '')
      : geweest ? (geweest === 1 ? '1 training geweest.' : geweest + ' trainingen geweest.')
      : (periode < 0 ? 'In deze weken stond niets gepland.' : 'In deze weken staat nog niets gepland in de sportschool.');
    var somEl = $('#kal-som');
    somEl.textContent = som + ' ';
    if (periode !== 0) {
      somEl.append(maak('button', { type: 'button', class: 'link', tekst: 'Terug naar deze week', onclick: function () { periode = 0; kiesDag(null); } }));
    }
  }

  // Alleen in de proefversie: een paar momenten met verzonnen deelnemers, om de kalender te laten zien.
  function vulVoorbeeld() {
    var nu = new Date();
    var opzet = [
      [2, '19:00', ['Begeleider', 'Speler 1', 'Speler 2', 'Speler 3'], ['Speler 4']],
      [6, '18:30', ['Speler 1', 'Speler 5'], []],
      [9, '19:00', ['Begeleider', 'Speler 2'], ['Speler 3']],
      [16, '10:00', ['Speler 3'], []],
      [23, '19:00', ['Begeleider', 'Speler 1', 'Speler 4', 'Speler 5'], []]
    ];
    var keten = Promise.resolve(agendaStand);
    opzet.forEach(function (o, i) {
      var reacties = {};
      // Speler 1 t/m 3 zitten in team 1, speler 4 en 5 in team 2.
      function team(n) { return n === 'Begeleider' ? '' : /[45]$/.test(n) ? '2' : '1'; }
      o[2].forEach(function (n) { reacties[n] = { komt: true, begeleider: n === 'Begeleider', team: team(n) }; });
      o[3].forEach(function (n) { reacties[n] = { komt: false, begeleider: false, team: team(n) }; });
      keten = keten.then(function () {
        return agendaOpslag.stuur({ soort: 'nieuw', sessie: { id: 'voorbeeld-' + i, voorbeeld: true, datum: iso(plus(nu, o[0])), tijd: o[1],
          plek: B.agenda.plek, door: 'Voorbeeld', opmerking: '', reacties: reacties } });
      });
    });
    keten.then(tekenAlles);
  }

  function wisVoorbeeld() {
    var keten = Promise.resolve(agendaStand);
    agendaStand.sessies.filter(function (s) { return s.voorbeeld; }).forEach(function (s) {
      keten = keten.then(function () { return agendaOpslag.stuur({ soort: 'weg', id: s.id }); });
    });
    keten.then(tekenAlles);
  }

  function tekenProefnoot() {
    var noot = $('#agenda-noot');
    noot.hidden = agendaOpslag.gedeeld;
    if (agendaOpslag.gedeeld) return;
    var heeft = agendaStand.sessies.some(function (s) { return s.voorbeeld; });
    noot.textContent = B.agenda.proefnoot + ' ';
    noot.append(maak('button', { type: 'button', class: 'link', tekst: heeft ? 'Voorbeeld weghalen' : 'Voorbeeld invullen',
      onclick: heeft ? wisVoorbeeld : vulVoorbeeld }));
  }

  // ---------- Welkom: wie ben je? ----------
  //
  // Bij het openen vraagt de app eerst je naam, de teamcode en of je begeleider bent, tot dat
  // bekend is. Daarna opent hij gewoon waar je was. 'Later invullen' slaat het over tot de app
  // de volgende keer opent. Wijzigen kan via het rondje met je voorletter rechtsboven.

  var W = INHOUD.welkom || {};
  var welkomWijzig = false;

  function moetWelkom() { return !(ik && ik.naam) || opSlot(); }

  // Zet in het formulier wat al bekend is.
  function vulWieForm() {
    $('#wie-naam').value = ik ? ik.naam || '' : '';
    $('#wie-begeleider').checked = !!(ik && ik.begeleider);
    $('#wie-code').value = ik ? ik.code || '' : '';
    $('#wie-bcode').value = ik ? ik.bcode || '' : '';
    $('#wie-code-vak').hidden = !ADRES;
    $('#wie-bcode-vak').hidden = !(ADRES && $('#wie-begeleider').checked);
  }

  function zetWieFout(tekst) {
    $('#wie-fout').textContent = tekst || '';
    $('#wie-fout').hidden = !tekst;
  }

  function openWelkom(wijzig, melding) {
    welkomWijzig = !!wijzig;
    $('#wk-titel').textContent = wijzig ? W.wijzigTitel || 'Jouw gegevens' : W.titel || 'Welkom';
    $('#wk-intro').textContent = (wijzig ? W.wijzigIntro : W.intro) || '';
    $('#wie-knop').textContent = wijzig ? 'Opslaan' : 'Aan de slag';
    $('#wie-later').textContent = wijzig ? 'Terug' : 'Later invullen';
    vulWieForm();
    zetWieFout(melding);
    Object.keys(schermen).forEach(function (n) { schermen[n].hidden = true; });
    $('#welkom').hidden = false;
    doc.body.classList.add('welkom-aan');
    window.scrollTo(0, 0);
    $('#wk-titel').focus({ preventScroll: true });
  }

  function sluitWelkom() {
    $('#welkom').hidden = true;
    doc.body.classList.remove('welkom-aan');
    tekenIkKnoppen();
    toon(location.hash.slice(1));
  }

  // Rechtsboven in de kop van elk scherm: je voorletter, of een poppetje als je naam nog niet bekend is.
  function tekenIkKnoppen() {
    var naam = ik && ik.naam;
    doc.querySelectorAll('.scherm > .held').forEach(function (held) {
      var knop = held.querySelector('.ik-knop');
      if (!knop) {
        knop = maak('button', { type: 'button', class: 'ik-knop', onclick: function () { openWelkom(!!(ik && ik.naam)); } });
        held.append(knop);
      }
      knop.textContent = '';
      knop.classList.toggle('onbekend', !naam);
      if (naam) knop.append(naam.charAt(0).toUpperCase());
      else knop.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
      knop.setAttribute('aria-label', naam ? 'Jij: ' + naam + (ik.begeleider ? ' (begeleider)' : '') + '. Gegevens wijzigen' : 'Naam en teamcode invullen');
    });
  }

  function bouwWelkom() {
    $('#wie-code-hulp').textContent = W.codeHulp || '';
    $('#wie-code-hulp').hidden = !W.codeHulp;
    $('#wie-begeleider').addEventListener('change', function () {
      $('#wie-bcode-vak').hidden = !(ADRES && $('#wie-begeleider').checked);
    });
    $('#wie-later').addEventListener('click', sluitWelkom);
    $('#agenda-slot-knop').addEventListener('click', function () { openWelkom(!!(ik && ik.naam)); });

    $('#wie-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var eerste = !welkomWijzig;
      var naam = nettoNaam($('#wie-naam').value);
      // 'naam in {}': woorden als 'constructor' zou de app voor een reactie aanzien.
      if (!naam || naam in {}) { zetWieFout('Vul je voornaam in.'); $('#wie-naam').focus(); return; }
      var nieuw = { naam: naam, begeleider: $('#wie-begeleider').checked };
      function klaar() {
        ik = nieuw;
        bewaar(WSLEUTEL, ik);
        eigenGehaald = 0;   // het schema hoort bij een naam en een team: opnieuw ophalen
        wdGehaald = 0;      // de wedstrijden ook
        txGehaald = 0;
        toonWedstrijden();
        sluitWelkom();
        haalWedstrijden();
        meld(eerste ? 'Hoi ' + ik.naam + '!' : 'Opgeslagen');
      }
      if (!ADRES) { klaar(); return; }

      nieuw.code = $('#wie-code').value.trim();
      nieuw.bcode = nieuw.begeleider ? $('#wie-bcode').value.trim() : '';
      if (!nieuw.code) { zetWieFout('Vul de teamcode in.'); $('#wie-code').focus(); return; }
      if (nieuw.begeleider && !nieuw.bcode) { zetWieFout('Vul de begeleiderscode in.'); $('#wie-bcode').focus(); return; }
      var knop = $('#wie-knop'), tekst = knop.textContent;
      knop.disabled = true;
      knop.textContent = 'Even controleren…';
      zetWieFout('');
      // De codes worden eerst bij de opslag nagevraagd; pas als ze kloppen worden ze onthouden.
      vraag({ soort: 'haal', naam: nieuw.naam, code: nieuw.code, bcode: nieuw.bcode }).then(function (a) {
        if (nieuw.begeleider && !a.begeleider) { zetWieFout(foutTekst({ fout: 'begeleider' })); return; }
        nieuw.team = a.team || '';
        nieuw.bteam = a.bteam || '';
        // De opslag kent deze naam als een tikfout die een begeleider heeft hersteld.
        if (a.naam) nieuw.naam = a.naam;
        onthoud(a);
        klaar();
        werkGedeeldLogBij();
        werkGedeeldeTestenBij();
      }).catch(function (f) { zetWieFout(foutTekst(f)); }).then(function () {
        knop.disabled = false;
        knop.textContent = tekst;
      });
    });
  }

  function vraagNaam() {
    openWelkom(false, 'Vul eerst je naam in.');
  }

  // Eén moment in de sportschool: wie komt, wie niet kan en de eigen keuze.
  function sessieKaart(s, vandaag) {
    var d = vanIso(s.datum);
    var namen = Object.keys(s.reacties || {}).sort(function (a, b) { return a.localeCompare(b, 'nl'); });
    var komen = namen.filter(function (n) { return s.reacties[n].komt; });
    var niet = namen.filter(function (n) { return !s.reacties[n].komt; });
    var begeleiders = komen.filter(function (n) { return s.reacties[n].begeleider; });
    var mijn = ik && s.reacties[ik.naam];
    var voorbij = s.datum < vandaag;

    function kies(komt) {
      if (!ik || !ik.naam) { vraagNaam(); return; }
      var zelfde = mijn && mijn.komt === komt;
      doe({ soort: 'reactie', id: s.id, naam: ik.naam, komt: zelfde ? null : komt, begeleider: ik.begeleider, team: ik.team || '' });
    }

    var lijst = maak('ul', { class: 'komen' });
    komen.forEach(function (n) {
      var wie = s.reacties[n];
      lijst.append(maak('li', { class: ik && n === ik.naam ? 'ik' : null }, n + (wie.begeleider ? ' (begeleider)' : ''),
        !wie.begeleider && wie.team ? teamLabel(wie.team) : null));
    });

    return maak('article', { class: 'sessie' },
      maak('div', { class: 'sessie-kop' },
        maak('div', { class: 'datumblok' },
          maak('span', { class: 'dag', tekst: weekdag(s.datum) }),
          maak('span', { class: 'num', tekst: String(d.getDate()) }),
          maak('span', { class: 'mnd', tekst: MAANDEN[d.getMonth()] })),
        maak('div', {},
          maak('p', { class: 'sessie-tijd' }, s.tijd + ' · ' + s.plek, isTestdag(s) ? maak('span', { class: 'testlabel', tekst: 'Testdag' }) : null),
          maak('p', { class: 'sessie-door', tekst: 'Voorgesteld door ' + s.door }),
          s.opmerking ? maak('p', { class: 'sessie-noot', tekst: s.opmerking }) : null)),
      watVak(s, voorbij),
      maak('p', { class: 'begeleiding ' + (begeleiders.length ? 'ja' : 'nee'),
        tekst: begeleiders.length ? 'Begeleiding: ' + begeleiders.join(', ') : (voorbij ? 'Geen begeleider' : 'Nog geen begeleider') }),
      maak('p', { class: 'komen-kop', tekst: voorbij ? komen.length + ' opgegeven' : komen.length === 1 ? '1 komt' : komen.length + ' komen' }),
      komen.length ? lijst : null,
      niet.length ? maak('p', { class: 'niet', tekst: (voorbij ? 'Kon niet: ' : 'Kan niet: ') + niet.join(', ') }) : null,
      voorbij ? null : maak('div', { class: 'keuze' },
        maak('button', { type: 'button', class: 'knop keus ja', 'aria-pressed': String(!!(mijn && mijn.komt)),
          tekst: ik && ik.begeleider ? 'Ik begeleid' : 'Ik kom', onclick: function () { kies(true); } }),
        maak('button', { type: 'button', class: 'knop keus nee', 'aria-pressed': String(!!(mijn && !mijn.komt)),
          tekst: 'Ik kan niet', onclick: function () { kies(false); } })),
      ik && s.door === ik.naam ? maak('button', { type: 'button', class: 'link weghalen', tekst: 'Dit moment verwijderen', onclick: function () {
        if (window.confirm('Dit moment verwijderen voor iedereen?')) doe({ soort: 'weg', id: s.id }, 'Moment verwijderd');
      } }) : null);
  }

  // Wat er op een moment gedaan wordt (bijvoorbeeld 'Dag A, benen'): wie het moment voorstelde
  // en een begeleider kunnen dat erbij zetten of veranderen. Het hoeft niet.
  function watVak(s, voorbij) {
    if (!ik || voorbij || !(s.door === ik.naam || ik.begeleider)) return null;
    if (!watBewerk || watBewerk.id !== s.id) {
      return maak('button', { type: 'button', class: 'link wat-link', tekst: s.opmerking ? 'Tekst wijzigen' : 'Erbij zetten wat we gaan doen',
        onclick: function () {
          watBewerk = { id: s.id, tekst: s.opmerking || '' };
          tekenSessies();
          var veld = $('#wat-veld');
          if (veld) veld.focus();
        } });
    }
    var veld = maak('input', { type: 'text', id: 'wat-veld', maxlength: 200, autocomplete: 'off', 'aria-label': 'Wat gaan we doen?',
      placeholder: 'Bijvoorbeeld: Dag A, benen en sprint', value: watBewerk.tekst });
    veld.addEventListener('input', function () { if (watBewerk) watBewerk.tekst = veld.value; });
    var form = maak('form', { class: 'sessie-wat' }, veld,
      maak('div', { class: 'acties' },
        maak('button', { type: 'submit', class: 'knop smal', tekst: 'Opslaan' }),
        maak('button', { type: 'button', class: 'knop smal licht', tekst: 'Annuleren', onclick: function () { watBewerk = null; tekenSessies(); } })));
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var tekst = veld.value.replace(/\s+/g, ' ').trim();
      watBewerk = null;
      if (tekst === (s.opmerking || '')) { tekenSessies(); return; }
      doe({ soort: 'moment-noot', id: s.id, opmerking: tekst }, tekst ? 'Opgeslagen' : 'Tekst weggehaald');
    });
    return form;
  }

  // De lijst onder de kalender: alles wat eraan komt, of alleen de aangetikte dag.
  function tekenSessies() {
    var vak = $('#sessies');
    var vandaag = iso(new Date());
    var lijst;
    vak.textContent = '';

    if (gekozenDag) {
      var titel = dagVol(gekozenDag);
      $('#k-agenda').textContent = titel.charAt(0).toUpperCase() + titel.slice(1);
      vastOp(gekozenDag).forEach(function (v) {
        vak.append(maak('p', { class: 'vast-regel', tekst: v.naam + (v.tijd ? ' om ' + v.tijd : '') }));
      });
      lijst = sessiesOp(gekozenDag);
      if (!lijst.length) {
        vak.append(maak('p', { class: 'leeg', tekst: gekozenDag < vandaag
          ? 'Op deze dag stond niets gepland in de sportschool.'
          : 'Voor deze dag is nog niets voorgesteld in de sportschool.' }));
      }
    } else {
      $('#k-agenda').textContent = 'Komende trainingen';
      lijst = agendaStand.sessies.filter(function (s) { return s.datum >= vandaag; })
        .sort(function (a, b) { return (a.datum + a.tijd) < (b.datum + b.tijd) ? -1 : 1; });
      if (!lijst.length) vak.append(maak('p', { class: 'leeg', tekst: 'Er staat nog niets gepland. Stel een moment voor.' }));
    }

    lijst.forEach(function (s) { vak.append(sessieKaart(s, vandaag)); });
    if (gekozenDag) {
      vak.append(maak('button', { type: 'button', class: 'link alles', tekst: 'Alle komende trainingen tonen', onclick: function () { kiesDag(null); } }));
    }
    $('#voorstel-knop').textContent = gekozenDag && gekozenDag >= vandaag ? 'Moment voorstellen op ' + dagTekst(gekozenDag) : 'Moment voorstellen';
  }

  function tekenAgenda() {
    // Met een gedeelde opslag is de agenda pas te zien na naam en teamcode.
    var slot = opSlot();
    $('#agenda-slot').hidden = !slot;
    $('#paneel-periode').hidden = slot;
    $('#paneel-agenda').hidden = slot;
    if (slot) return;

    var kopie = agendaOpslag.gedeeld ? lees(KSLEUTEL, null) : null;
    var heeftKopie = !!(kopie && Array.isArray(kopie.sessies));
    if (heeftKopie) tekenAlles(kopie);
    else if (agendaOpslag.gedeeld) {
      tekenAlles({ sessies: [] });
      $('#kal-som').textContent = 'De agenda wordt opgehaald.';
    }
    agendaOpslag.haal().then(tekenAlles).catch(function (f) {
      if (f && f.fout === 'code') { codeKloptNiet(); return; }
      if (heeftKopie) { meld('Geen verbinding: dit is de laatst opgehaalde agenda.'); return; }
      tekenAlles({ sessies: [] });
      $('#kal-som').textContent = '';
      $('#sessies').textContent = '';
      $('#sessies').append(maak('p', { class: 'leeg', tekst: 'De agenda is nu niet bereikbaar. ' + foutTekst(f) }));
    });
  }

  function bouwAgenda() {
    // Terug in de app (bijvoorbeeld na WhatsApp): haal op wat anderen intussen hebben gedaan.
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden || !ADRES) return;
      werkGedeeldLogBij();
      werkGedeeldeTestenBij();
      if (!schermen.bewegen.hidden && deel === 'agenda' && !opSlot()) {
        agendaOpslag.haal().then(tekenAlles).catch(function () {});
      }
    });

    var formulier = $('#voorstel'), knop = $('#voorstel-knop');
    function sluit() { formulier.hidden = true; knop.hidden = false; formulier.reset(); }

    knop.addEventListener('click', function () {
      if (!ik || !ik.naam) { vraagNaam(); return; }
      var vandaag = iso(new Date());
      var metDag = gekozenDag && gekozenDag >= vandaag;
      $('#vs-datum').min = vandaag;
      $('#vs-datum').value = metDag ? gekozenDag : '';
      $('#vs-test-rij').hidden = !ik.begeleider;   // alleen een begeleider plant een testdag
      formulier.hidden = false;
      knop.hidden = true;
      (metDag ? $('#vs-tijd') : $('#vs-datum')).focus();
    });
    $('#vs-annuleer').addEventListener('click', sluit);

    // Een dag aantikken laat alleen die dag zien; nog een keer tikken laat weer alles zien.
    $('#kal').addEventListener('click', function (ev) {
      var cel = ev.target.closest('.dagcel');
      if (!cel) return;
      var datum = cel.dataset.datum;
      kiesDag(gekozenDag === datum ? null : datum);
      var nieuw = $('#kal [data-datum="' + datum + '"]');
      if (nieuw) nieuw.focus();
    });
    $('#kal-terug').addEventListener('click', function () { periode--; kiesDag(null); });
    $('#kal-verder').addEventListener('click', function () { periode++; kiesDag(null); });

    $('#legenda').append(
      // Alleen de kleur: het getal in een dag is het aantal aanmeldingen.
      maak('li', {}, maak('span', { class: 'punt met', 'aria-hidden': 'true' }), 'aanmeldingen, met begeleider'),
      maak('li', {}, maak('span', { class: 'punt zonder', 'aria-hidden': 'true' }), 'aanmeldingen, nog geen begeleider'));
    $('#legenda').append(maak('li', { id: 'legenda-vast', hidden: true }));
    tekenLegendaVast();

    formulier.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var datum = $('#vs-datum').value, tijd = $('#vs-tijd').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !/^\d{2}:\d{2}$/.test(tijd) || datum < iso(new Date())) {
        meld('Kies een dag vanaf vandaag en een tijd');
        return;
      }
      var reacties = {};
      reacties[ik.naam] = { komt: true, begeleider: !!ik.begeleider, team: ik.team || '' };
      var testdag = !!ik.begeleider && $('#vs-test').checked;
      // De kalender springt naar de weken van het nieuwe moment.
      toonPeriodeVan(datum);
      if (gekozenDag) gekozenDag = datum;
      doe({ soort: 'nieuw', sessie: {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        datum: datum, tijd: tijd, plek: B.agenda.plek, door: ik.naam,
        opmerking: $('#vs-noot').value.trim(), soort: testdag ? 'test' : '', reacties: reacties
      } }, testdag ? 'Testdag gepland' : 'Moment voorgesteld');
      sluit();
    });
  }

  // ---------- Logboek ----------

  var LSLEUTEL = 'teamgids.logboek.v1';

  function leesLog() {
    var lijst = lees(LSLEUTEL, []);
    return Array.isArray(lijst) ? lijst : [];
  }

  function dagenIn(lijst, ma) {
    var van = iso(ma), tot = iso(plus(ma, 7)), set = {};
    lijst.forEach(function (r) { if (r.datum >= van && r.datum < tot) set[r.datum] = true; });
    return set;
  }
  function stand(n) {
    return n < B.weekdoel.min ? 'onder' : n > B.weekdoel.max ? 'boven' : 'binnen';
  }
  // 'herhalingen per been' (zo komt het uit het Sheet) wordt 'herh. per been'.
  function eenheidKort(e) {
    return String(e || '').replace(/^herhalingen\b/, 'herh.').replace(/^seconden\b/, 'sec').replace(/^minuten\b/, 'min').replace(/^meter\b/, 'm');
  }
  function hoeveel(r) {
    return r.sets + ' × ' + r.aantal + ' ' + eenheidKort(r.eenheid) + (r.per ? ' per ' + r.per : '');
  }

  function tekenWeek(lijst) {
    var doel = B.weekdoel;
    var nu = new Date(), ma = maandag(nu);
    var dagen = dagenIn(lijst, ma);
    var n = Object.keys(dagen).length;
    var st = stand(n);

    $('#w-aantal').textContent = n;
    $('#w-eenheid').textContent = n === 1 ? 'dag bewogen' : 'dagen bewogen';
    $('#zone').style.left = (doel.min / 7 * 100) + '%';
    $('#zone').style.width = ((doel.max - doel.min) / 7 * 100) + '%';
    $('#wijzer').style.left = (Math.min(n, 7) / 7 * 100) + '%';
    var meter = $('#meter');
    meter.dataset.stand = st;
    meter.setAttribute('aria-label', n + ' van 7 dagen; de range is ' + doel.min + ' tot ' + doel.max + ' dagen');

    var tekort = doel.min - n;
    $('#w-stand').textContent = st === 'onder'
      ? 'Nog ' + tekort + (tekort === 1 ? ' dag' : ' dagen') + ' en je zit in de range (' + doel.min + ' tot ' + doel.max + ' dagen).'
      : doel[st];

    var rij = $('#weekdagen');
    rij.textContent = '';
    DAGEN.forEach(function (naam, i) {
      var datum = iso(plus(ma, i));
      var klas = (dagen[datum] ? 'gedaan ' : '') + (datum === iso(nu) ? 'vandaag' : '');
      rij.append(maak('li', { class: klas.trim() || null, 'aria-label': naam + (dagen[datum] ? ': gelogd' : ': niets gelogd') },
        naam, maak('i')));
    });
  }

  // ---------- Voortgang: alles vanaf de eerste keer loggen ----------
  //
  // Drie cijfers, een staaf per week en per oefening het verloop. Het voorbeeld toont
  // verzonnen getallen; die worden nergens bewaard en nooit gedeeld.

  var voorbeeldAan = false;
  var vDag = null;    // welke dag bij 'Per oefening'
  var vOpen = null;   // welke oefening daar openstaat
  var vAlles = false; // alle keren van die oefening tonen, of alleen de laatste

  function tekenVoortgang(lijst) {
    var data = voorbeeldAan ? voorbeeldLog() : lijst;
    var leeg = !data.length;
    $('#v-voorbeeld').hidden = !voorbeeldAan;
    $('#v-leeg').hidden = !leeg;
    $('#v-inhoud').hidden = leeg;
    $('#v-acties').hidden = voorbeeldAan || !lijst.length;
    // Alleen als het toestel niets kan bewaren (bijvoorbeeld privé surfen) staat er een waarschuwing.
    $('#opslag-noot').hidden = opslagWerkt;
    $('#v-sinds').textContent = '';
    if (leeg) return;

    var eerste = data.slice().sort(opVolgorde)[0].datum;
    var weken = [];
    for (var ma = maandag(vanIso(eerste)), nu = maandag(new Date()); ma <= nu; ma = plus(ma, 7)) {
      weken.push({ ma: ma, n: Object.keys(dagenIn(data, ma)).length, dagen: dagenIn(data, ma) });
    }
    $('#v-sinds').textContent = 'Sinds ' + dagTekst(eerste) + ' · ' + weken.length + (weken.length === 1 ? ' week' : ' weken');

    // De drie cijfers. Deze week telt bij 'in de range' pas mee als hij er al in zit.
    var dagen = {};
    data.forEach(function (r) { dagen[r.datum] = true; });
    var aantal = Object.keys(dagen).length;
    var telt = weken.filter(function (w, i) { return i < weken.length - 1 || w.n >= B.weekdoel.min; });
    var raak = telt.filter(function (w) { return stand(w.n) === 'binnen'; }).length;
    var cijfers = $('#v-cijfers');
    cijfers.textContent = '';
    [[String(aantal), '', aantal === 1 ? 'training' : 'trainingen'],
      [getal1(aantal / weken.length), '', 'per week'],
      [telt.length ? String(raak) : '–', telt.length ? ' van ' + telt.length : '', 'weken in de range']].forEach(function (c) {
      cijfers.append(maak('div', { class: 'cijfer' },
        maak('b', null, c[0], c[1] ? maak('span', { class: 'van', tekst: c[1] }) : null),
        maak('small', { tekst: c[2] })));
    });

    tekenWeken(weken);
    tekenPerOefening(data);
  }

  // Een staaf per week, van de eerste week tot nu, met links de as (dagen) en als band de range.
  // De kleur zegt of de week in de range viel; de gekozen week (eerst deze week) krijgt een
  // lichte kolom en zijn getal, en staat eronder uitgeschreven. Bij veel weken schuift de rij
  // opzij en staat deze week rechts in beeld. Tik op een staaf voor een andere week.
  function tekenWeken(weken) {
    var doel = B.weekdoel;
    var top = Math.max(doel.max + 1, Math.max.apply(null, weken.map(function (w) { return w.n; })));
    var vak = $('#v-weken'), uit = $('#v-week-uit'), as = $('#v-as'), legenda = $('#v-legenda');
    vak.textContent = '';
    as.textContent = '';
    var binnen = maak('div', { class: 'weken-binnen' });
    // Hoe hoog een aantal dagen staat. Tekenvlak: 18 px boven (het getal) en 20 px onder (de maand).
    function hoogte(v) { return 'calc(20px + (100% - 38px) * ' + (v / top) + ')'; }
    for (var v = 0, stap = top > 4 ? 2 : 1; v <= top; v += stap) {
      var lijn = maak('span', { class: 'wk-lijn' + (v ? '' : ' nul') });
      lijn.style.bottom = hoogte(v);
      binnen.append(lijn);
      var tik = maak('span', { tekst: String(v) });
      tik.style.bottom = hoogte(v);
      as.append(tik);
    }
    // De band loopt een halve dag onder het minimum tot een halve dag boven het maximum,
    // zodat de staven die erin vallen er ook echt in eindigen.
    var band = maak('span', { class: 'band' });
    band.style.bottom = hoogte(doel.min - 0.5);
    band.style.height = 'calc((100% - 38px) * ' + ((doel.max - doel.min + 1) / top) + ')';
    binnen.append(band);

    var range = doel.min === doel.max ? doel.min + (doel.min === 1 ? ' dag' : ' dagen') : doel.min + ' tot ' + doel.max + ' dagen';
    legenda.textContent = '';
    [['binnen', range], ['boven', 'meer'], ['onder', 'minder']].forEach(function (l) {
      legenda.append(maak('li', null, maak('i', { class: l[0], 'aria-hidden': 'true' }), l[1]));
    });

    var knoppen = [];
    function toon(i) {
      knoppen.forEach(function (k, j) { k.setAttribute('aria-pressed', String(j === i)); });
      var w = weken[i];
      var namen = Object.keys(w.dagen).sort().map(weekdag).join(', ');
      uit.textContent = '';
      uit.append(maak('b', { tekst: i === weken.length - 1 ? 'Deze week' : 'Week ' + weeknr(w.ma) + ' (vanaf ' + kortDatum(iso(w.ma)) + ')' }),
        ' ' + w.n + (w.n === 1 ? ' dag' : ' dagen') + (w.n ? ': ' + namen : ''));
    }
    var vorigeMaand = -1;
    weken.forEach(function (w, i) {
      var maand = plus(w.ma, 3).getMonth();   // de maand van de donderdag, zoals bij weeknummers
      var staaf = maak('i');
      staaf.style.height = (w.n / top * 100) + '%';
      var k = maak('button', {
        type: 'button', class: 'wk ' + stand(w.n),
        'aria-label': (i === weken.length - 1 ? 'deze week' : 'week ' + weeknr(w.ma)) + ': ' + w.n + (w.n === 1 ? ' dag' : ' dagen'),
        onclick: function () { toon(i); }
      },
        maak('span', { class: 'wk-vlak' }, maak('b', { 'aria-hidden': 'true', tekst: String(w.n) }), staaf),
        maak('small', { tekst: maand !== vorigeMaand ? MAANDEN[maand] : '' }));
      vorigeMaand = maand;
      knoppen.push(k);
      binnen.append(k);
    });
    vak.append(binnen);
    toon(weken.length - 1);
    vak.scrollLeft = vak.scrollWidth;
  }

  // Per oefening: hoe vaak, het verloop in het klein en het laatste gewicht (of aantal).
  // Tik op een oefening voor de grote grafiek en alle keren.
  function tekenPerOefening(data) {
    // Het voorbeeld hoort bij het schema uit inhoud.js; het eigen logboek bij het schema van nu.
    // Een oefening die in geen van die dagen staat komt onder 'Overig'.
    var dagen = voorbeeldAan ? KR.dagen : dagenNu();
    var groepen = {}, volgorde = [];
    data.forEach(function (r) {
      var o = voorbeeldAan ? alleOefeningen.filter(function (x) { return x.id === r.oefening; })[0] : oefening(r.oefening);
      var sleutel = o ? o.id : 'naam:' + r.naam;
      if (!groepen[sleutel]) {
        var dag = o && dagen.filter(function (d) { return d.oefeningen.some(function (x) { return x.id === o.id; }); })[0];
        groepen[sleutel] = { sleutel: sleutel, o: o, naam: o ? o.naam : r.naam, dag: dag ? dag.id : 'overig', regels: [] };
        volgorde.push(sleutel);
      }
      groepen[sleutel].regels.push(r);
    });
    var lijstAlle = volgorde.map(function (s) { return groepen[s]; });
    lijstAlle.forEach(function (g) { g.regels.sort(opVolgorde); });

    // Welke dagen er zijn (alleen dagen met iets gelogd), en welke er open staat.
    var dagIds = dagen.map(function (d) { return d.id; }).filter(function (id) {
      return lijstAlle.some(function (g) { return g.dag === id; });
    });
    if (lijstAlle.some(function (g) { return g.dag === 'overig'; })) dagIds.push('overig');
    if (dagIds.indexOf(vDag) < 0) {
      var recent = lijstAlle.slice().sort(function (a, b) { return opVolgorde(a.regels[a.regels.length - 1], b.regels[b.regels.length - 1]); }).pop();
      vDag = recent.dag;
    }
    var keus = $('#v-dagen');
    keus.textContent = '';
    keus.hidden = dagIds.length < 2;
    keus.classList.toggle('veel', dagIds.length > 3);
    function dagMet(id) { return dagen.filter(function (d) { return d.id === id; })[0]; }
    dagIds.forEach(function (id) {
      keus.append(maak('button', {
        type: 'button', 'aria-pressed': String(id === vDag), tekst: id === 'overig' ? 'Overig' : dagMet(id).naam,
        onclick: function () { vDag = id; vOpen = null; vAlles = false; tekenPerOefening(data); }
      }));
    });

    // Schemavolgorde; oefeningen die niet (meer) in het schema staan op naam.
    var rijen = vDag === 'overig'
      ? lijstAlle.filter(function (g) { return g.dag === 'overig'; }).sort(function (a, b) { return a.naam.localeCompare(b.naam, 'nl'); })
      : dagMet(vDag).oefeningen.map(function (o) { return groepen[o.id]; }).filter(Boolean);

    var ul = $('#v-oef');
    ul.textContent = '';
    var openDetail = null, openGroep = null;
    rijen.forEach(function (g, nr) {
      var regels = g.regels;
      var laatste = regels[regels.length - 1];
      var metKg = metGewicht(regels, g.o);
      var reeks = metKg ? regels.filter(function (r) { return r.gewicht > 0; }) : regels;
      var waarden = reeks.slice(-12).map(function (r) { return metKg ? r.gewicht : r.sets * r.aantal; });
      var nuKg = metKg ? reeks[reeks.length - 1].gewicht : 0;
      var verschil = metKg ? nuKg - reeks[0].gewicht : 0;
      var open = vOpen === g.sleutel;
      var id = 'v-detail-' + nr;
      var detail = maak('div', { class: 'v-detail', id: id, hidden: !open });
      var knop = maak('button', {
        type: 'button', class: 'v-rij', 'aria-expanded': String(open), 'aria-controls': id,
        onclick: function () { vOpen = open ? null : g.sleutel; vAlles = false; tekenPerOefening(data); }
      },
        maak('span', { class: 'v-naam' },
          maak('b', { tekst: g.naam }),
          maak('small', { tekst: regels.length + ' keer · laatst ' + kortDatum(laatste.datum) })),
        sparklijn(waarden),
        maak('span', { class: 'v-waarde' },
          maak('b', { tekst: metKg ? kg(nuKg) : laatste.sets + ' × ' + laatste.aantal }),
          verschil ? maak('small', { tekst: (verschil > 0 ? '▲ ' : '▼ ') + kg(Math.abs(verschil)) }) : null),
        maak('span', { class: 'pijl', 'aria-hidden': 'true' }));
      ul.append(maak('li', { class: 'v-oef' + (open ? ' open' : '') }, knop, detail));
      if (open) { openDetail = detail; openGroep = g; }
    });

    // De open oefening: eerst in beeld, dan tekenen (de grafiek meet de breedte).
    if (openDetail) {
      var uit = maak('p', { class: 'vorige' });
      var grafiekDeel = grafiek(openGroep.regels, openGroep.o, uit, 'Laatst', openDetail.clientWidth);
      if (grafiekDeel) openDetail.append(grafiekDeel);
      openDetail.append(uit);
      var keren = openGroep.regels.slice().reverse();
      var kort = 5;
      (vAlles ? keren : keren.slice(0, kort)).forEach(function (r) {
        openDetail.append(maak('div', { class: 'logregel' },
          maak('span', { class: 'wat', tekst: dagTekst(r.datum) }),
          maak('span', { class: 'hoe', tekst: logTekst(r) }),
          voorbeeldAan ? null : maak('button', { type: 'button', class: 'weg', 'aria-label': r.naam + ' van ' + dagTekst(r.datum) + ' verwijderen', tekst: '×',
            onclick: function () { verwijder(r.id); } })));
      });
      if (!vAlles && keren.length > kort) {
        openDetail.append(maak('button', { type: 'button', class: 'link v-meer', tekst: 'Alle ' + keren.length + ' keer tonen',
          onclick: function () { vAlles = true; tekenPerOefening(data); } }));
      }
    }
  }

  // Het voorbeeld: elf weken met dag A op maandag en dag B op woensdag, een week vrij, een week
  // alleen A en een week met een extra training. De getallen zijn verzonnen.
  var VB_GEWICHT = { 'a-trapbar': 50, 'a-rdl': 12, 'a-pallof': 10, 'a-bridge': 10, 'a-carry': 16,
    'b-mbsquat': 3, 'b-mbrotatie': 3, 'b-bulgarian': 10, 'b-landmine': 15, 'b-optrekken': 2.5, 'b-woodchop': 10 };
  // Per week de dagen na maandag waarop getraind is (0 = ma, 2 = wo, 5 = za); de laatste is deze week.
  var VB_PLAN = [[0, 2], [0, 2], [0, 2], [0], [0, 2], [0, 2], [], [0, 2], [0, 2, 5], [0, 2], [0]];

  function voorbeeldLog() {
    var uit = [], nr = 0, keer = {};
    var nu = new Date(), vandaag = iso(nu);
    var start = plus(maandag(nu), -7 * (VB_PLAN.length - 1));
    VB_PLAN.forEach(function (week, w) {
      week.forEach(function (d, j) {
        var datum = iso(plus(start, w * 7 + d));
        if (datum > vandaag) return;
        var dag = KR.dagen[j % KR.dagen.length];
        var k = keer[dag.id] = (keer[dag.id] || 0) + 1;
        k--;
        dag.oefeningen.forEach(function (o, i) {
          var m = String(o.dosering || '').match(/[x×]\s*(\d+)(?:\s*[–-]\s*(\d+))?/i);
          var hoog = m && m[2] ? Number(m[2]) : o.aantal;
          var stap = o.stap || 1;
          var aantal = o.gewicht ? Math.min(hoog, o.aantal + (k % 3) * stap) : Math.min(hoog, o.aantal + Math.floor(k / 3) * stap);
          var gewicht = null;
          if (o.gewicht) {
            var gs = o.gewichtStap || 2.5;
            var eerstZonder = /leeg/.test(o.gewicht) ? 2 : 0;
            if (k >= eerstZonder) gewicht = (VB_GEWICHT[o.id] || 10) + gs * Math.floor((k - eerstZonder) / (gs <= 1 ? 3 : 2));
          }
          uit.push({ id: 'voorbeeld' + (nr++), datum: datum, oefening: o.id, dag: dag.id, naam: o.naam, eenheid: o.eenheid, per: o.per,
            sets: o.sets, aantal: aantal, gewicht: gewicht, zwaarte: 5 + (k + i) % 4 });
        });
      });
    });
    return uit;
  }

  function toonVoorbeeld(aan) {
    voorbeeldAan = aan;
    vDag = null;
    vOpen = null;
    vAlles = false;
    tekenVoortgang(leesLog());
    tekenDelen();
    $('#k-hist').scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' });
  }

  function tekenLogboek() {
    var lijst = leesLog();
    tekenWeek(lijst);
    tekenVoortgang(lijst);
    tekenSchema();
    tekenLoggen();
    tekenDelen();
    werkGedeeldLogBij();
  }

  // ---------- Logboek naar de gedeelde opslag ----------
  //
  // Met een gedeelde opslag gaat alles wat de speler logt mee naar het Google Sheet, zodra
  // zijn naam en teamcode bekend zijn (welkomstscherm). Een regel krijgt 'gedeeld: true' zodra de
  // opslag hem heeft bevestigd; wat nog niet verstuurd is (geen bereik) gaat de volgende
  // keer mee. 'weg' is de lijst van regels die bij de opslag nog verwijderd moeten worden.
  // ('aan' bestaat nog uit de tijd dat delen een keuze was; nu is het aan zodra er een adres is.)

  var LDSLEUTEL = 'teamgids.logdelen.v1';
  var logDelen = lees(LDSLEUTEL, null) || {};
  logDelen = { aan: !!ADRES, weg: Array.isArray(logDelen.weg) ? logDelen.weg : [] };
  var delenBezig = false, delenFout = '';

  function nogTeDelen() {
    return logDelen.aan ? leesLog().filter(function (r) { return !r.gedeeld; }) : [];
  }
  function logKenmerk(r) { return [r.datum, r.sets, r.aantal, r.gewicht > 0 ? r.gewicht : '', r.zwaarte].join('|'); }

  // Alleen iets laten zien als het versturen nog niet kan (geen naam of teamcode) of mislukt.
  function zetDeelStand(el, wat, fout) {
    el.textContent = '';
    if (ADRES && opSlot()) {
      el.append(wat + ' komt bij de begeleider zodra je je naam en teamcode hebt ingevuld. ',
        maak('button', { type: 'button', class: 'link', tekst: 'Nu invullen', onclick: function () {
          openWelkom(!!(ik && ik.naam));
        } }));
    } else if (ADRES && fout) el.textContent = fout;
    el.hidden = !el.textContent;
  }

  function tekenDelen() {
    zetDeelStand($('#log-delen-stand'), 'Je logboek', voorbeeldAan ? '' : delenFout);
    if (voorbeeldAan) $('#log-delen-stand').hidden = true;
  }

  // Eerst weghalen wat verwijderd is, dan versturen wat nieuw is. Mislukt het, dan blijft het klaarstaan.
  function werkGedeeldLogBij() {
    if (!ADRES || delenBezig || opSlot()) return;
    // Niet meer dan het script per bericht aanneemt (zie log en logWeg in koppeling/Code.gs).
    var weg = logDelen.weg.slice(0, 200);
    var open = nogTeDelen().slice(0, 50);
    if (!weg.length && !open.length) return;
    delenBezig = true;

    var keten = Promise.resolve();
    if (weg.length) {
      keten = keten.then(function () { return vraag({ soort: 'log-weg', ids: weg }); }).then(function () {
        logDelen.weg = logDelen.weg.filter(function (id) { return weg.indexOf(id) < 0; });
        bewaar(LDSLEUTEL, logDelen);
      });
    }
    if (open.length) {
      keten = keten.then(function () {
        return vraag({ soort: 'log', regels: open.map(function (r) {
          return { id: r.id, datum: r.datum, oefening: r.naam, sets: r.sets, aantal: r.aantal,
            eenheid: r.eenheid + (r.per ? ' per ' + r.per : ''), gewicht: r.gewicht > 0 ? r.gewicht : '', zwaarte: r.zwaarte };
        }) });
      }).then(function () {
        // Alleen wat nog precies zo is als het verstuurd werd; wat intussen is aangepast gaat de volgende ronde mee.
        var verstuurd = {};
        open.forEach(function (r) { verstuurd[r.id] = logKenmerk(r); });
        bewaar(LSLEUTEL, leesLog().map(function (r) {
          if (verstuurd[r.id] === logKenmerk(r)) r.gedeeld = true;
          return r;
        }));
      });
    }
    keten.then(function () { return true; }, function (f) {
      delenFout = f && f.fout ? 'Versturen is niet gelukt. ' + foutTekst(f)
        : 'Nog niet verstuurd: geen verbinding. Het gaat mee zodra de app weer bereik heeft.';
      return false;
    }).then(function (gelukt) {
      delenBezig = false;
      if (gelukt) delenFout = '';
      tekenDelen();
      // Was het meer dan er in één bericht past, ga dan door met de rest.
      if (gelukt) werkGedeeldLogBij();
    });
  }

  // Een regel die van het toestel verdwijnt, moet ook bij de opslag weg.
  function ookDaarWeg(regels) {
    regels.forEach(function (r) {
      if ((logDelen.aan || r.gedeeld) && logDelen.weg.indexOf(r.id) < 0) logDelen.weg.push(r.id);
    });
    bewaar(LDSLEUTEL, logDelen);
  }

  function bouwDelen() {
    window.addEventListener('online', werkGedeeldLogBij);
  }

  // ---------- Testen ----------
  //
  // Om de zes tot acht weken dezelfde tests (inhoud.js: bewegen.testen). De speler vult zijn
  // uitslagen in en ziet per test de laatste, zijn record en of hij vooruit is gegaan.
  // Eén regel per uitslag: { id, datum, test, kant, waarde }; kant is '' of links/rechts.
  // Met een gedeelde opslag gaan de uitslagen mee, net als het logboek.

  var T = B.testen || { lijst: [] };
  var TSLEUTEL = 'teamgids.testen.v1';
  var TDSLEUTEL = 'teamgids.testdelen.v1';
  var tOpen = null;   // de test die openstaat

  function leesTesten() {
    var lijst = lees(TSLEUTEL, []);
    return Array.isArray(lijst) ? lijst.filter(function (r) {
      return r && r.test && r.waarde > 0 && /^\d{4}-\d{2}-\d{2}$/.test(r.datum);
    }) : [];
  }
  function testVan(id) { return T.lijst.filter(function (t) { return t.id === id; })[0] || null; }
  function kantenVan(t) { return t.kanten ? ['links', 'rechts'] : ['']; }
  function kantKort(k) { return k === 'links' ? 'L' : k === 'rechts' ? 'R' : ''; }
  // Een uitslag met het vaste aantal decimalen: '1,90 s', '152 cm'.
  function tstGetal(t, x) { return Number(x).toFixed(t.decimalen || 0).replace('.', ','); }
  function tstTekst(t, x) { return tstGetal(t, x) + ' ' + t.eenheid; }
  function isBeter(t, a, b) { return t.beter === 'lager' ? a < b : a > b; }

  // De uitslagen van één test en één kant, op volgorde van datum.
  function reeksVan(regels, t, kant) {
    return regels.filter(function (r) { return r.test === t.id && (r.kant || '') === kant; })
      .sort(function (a, b) { return a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0; });
  }
  function recordVan(t, reeks) {
    return reeks.reduce(function (best, r) { return !best || isBeter(t, r.waarde, best.waarde) ? r : best; }, null);
  }

  // Ten opzichte van de vorige keer: { tekst: '0,04 s sneller', soort: 'beter' }.
  function verschilTekst(t, nu, vorige) {
    var f = Math.pow(10, t.decimalen || 0);
    var d = Math.round((nu - vorige) * f) / f;
    if (!d) return { tekst: 'gelijk', soort: '' };
    var beter = isBeter(t, nu, vorige);
    return { tekst: tstTekst(t, Math.abs(d)) + ' ' + (t.woorden || ['beter', 'minder'])[beter ? 0 : 1], soort: beter ? 'beter' : 'minder' };
  }

  // Het verschil tussen links en rechts, in procenten van de beste kant.
  function kantVerschil(t, l, r) {
    var hoog = Math.max(l, r), laag = Math.min(l, r);
    return Math.round((hoog - laag) / (t.beter === 'lager' ? laag : hoog) * 100);
  }

  // Per testdag de uitslagen van beide kanten samen: [{ datum, links: r, rechts: r }].
  function testDagen(reeksen, kanten) {
    var per = {};
    reeksen.forEach(function (rs, j) {
      rs.forEach(function (r) { (per[r.datum] = per[r.datum] || { datum: r.datum })[kanten[j] || 'een'] = r; });
    });
    return Object.keys(per).sort().map(function (d) { return per[d]; });
  }
  function dagUitslag(t, dag, kanten) {
    return kanten.map(function (k) {
      var r = dag[k || 'een'];
      return r ? (k ? kantKort(k) + ' ' + tstGetal(t, r.waarde) : tstGetal(t, r.waarde)) : null;
    }).filter(Boolean).join(' · ') + ' ' + t.eenheid;
  }

  function volgendeTekst(regels) {
    var w = T.weken || [6, 8];
    var vandaag = iso(new Date());
    // Een testdag in de agenda gaat voor de datum uit inhoud.js.
    var gepland = volgendeTestdag();
    if (gepland) return 'Volgende testdag: ' + dagVol(gepland.datum) + (gepland.tijd ? ' om ' + gepland.tijd : '') + '.';
    if (/^\d{4}-\d{2}-\d{2}$/.test(T.volgende || '') && T.volgende >= vandaag) return 'Volgende testdag: ' + dagVol(T.volgende) + '.';
    var laatste = regels.map(function (r) { return r.datum; }).sort().pop();
    if (!laatste) return 'Om de ' + w[0] + ' tot ' + w[1] + ' weken.';
    var van = iso(plus(vanIso(laatste), w[0] * 7)), tot = iso(plus(vanIso(laatste), w[1] * 7));
    if (tot < vandaag) return 'Laatste test ' + kortDatum(laatste) + '. De volgende is aan de beurt.';
    return 'Volgende test tussen ' + kortDatum(van) + ' en ' + kortDatum(tot) + '.';
  }

  // Het voorbeeld: vijf testdagen om de zeven weken, met vooruitgang en één mindere dag.
  // De getallen zijn verzonnen; ze worden nergens bewaard en nooit gedeeld.
  var tVoorbeeld = false;
  var VB_TEST = {
    'sprint-10m': [2.02, 1.98, 1.99, 1.94, 1.91],
    'sprong-eenbenig': { links: [142, 146, 150, 149, 155], rechts: [131, 137, 143, 146, 150] },
    't-test': [11.1, 10.92, 10.75, 10.8, 10.58]
  };

  function voorbeeldTesten() {
    var uit = [], nu = new Date(), aantal = 5;
    T.lijst.forEach(function (t) {
      kantenVan(t).forEach(function (k, kj) {
        var vast = VB_TEST[t.id];
        var reeks = Array.isArray(vast) ? (k ? null : vast) : vast ? vast[k] : null;
        var f = Math.pow(10, t.decimalen || 0);
        for (var i = 0; i < aantal; i++) {
          var w = reeks ? reeks[i] : null;
          if (w == null) {
            // Een test die hierboven niet staat: elke keer ruim een procent beter, de derde keer een stapje terug.
            var stapjes = i - (i === 2 ? 0.6 : 0) - kj * 0.5;
            w = Math.round((t.van + (t.tot - t.van) * 0.4) * (1 + (t.beter === 'lager' ? -1 : 1) * 0.012 * stapjes) * f) / f;
          }
          uit.push({ id: 'voorbeeld-' + t.id + '-' + k + i, datum: iso(plus(nu, -14 - (aantal - 1 - i) * 49)), test: t.id, kant: k, waarde: w });
        }
      });
    });
    return uit;
  }

  function toonTstVoorbeeld(aan) {
    tVoorbeeld = aan;
    tOpen = null;
    tekenTesten();
    $('#k-testen').scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' });
  }

  // Drie cijfers boven de lijst (vanaf twee testdagen): hoe vaak getest, hoeveel uitslagen
  // beter zijn dan de eerste keer, en hoeveel records de laatste testdag opleverde.
  // Links en rechts tellen elk als een uitslag.
  function tekenTstCijfers(regels) {
    var vak = $('#tst-cijfers');
    var per = {};
    regels.forEach(function (r) { per[r.datum] = true; });
    var datums = Object.keys(per).sort();
    vak.textContent = '';
    vak.hidden = datums.length < 2;
    if (datums.length < 2) return;
    var laatsteDag = datums[datums.length - 1];
    var reeksen = 0, beter = 0, records = 0;
    T.lijst.forEach(function (t) {
      kantenVan(t).forEach(function (k) {
        var rs = reeksVan(regels, t, k);
        if (rs.length < 2) return;
        var nu = rs[rs.length - 1];
        reeksen++;
        if (isBeter(t, nu.waarde, rs[0].waarde)) beter++;
        if (nu.datum === laatsteDag && isBeter(t, nu.waarde, recordVan(t, rs.slice(0, -1)).waarde)) records++;
      });
    });
    [[String(datums.length), '', 'testdagen', ''],
      [reeksen ? String(beter) : '–', reeksen ? ' van ' + reeksen : '', 'beter dan de eerste keer', ''],
      [String(records), '', records === 1 ? 'record' : 'records', 'op ' + kortDatum(laatsteDag)]].forEach(function (c) {
      vak.append(maak('div', { class: 'cijfer' },
        maak('b', null, c[0], c[1] ? maak('span', { class: 'van', tekst: c[1] }) : null),
        maak('small', { tekst: c[2] }),
        c[3] ? maak('small', { class: 'wanneer', tekst: c[3] }) : null));
    });
  }

  function tekenTesten() {
    var echte = leesTesten();
    if (echte.length) tVoorbeeld = false;
    var regels = tVoorbeeld ? voorbeeldTesten() : echte;
    $('#tst-volgende').textContent = volgendeTekst(echte);
    $('#tst-voorbeeld').hidden = !tVoorbeeld;
    $('#tst-leeg').hidden = regels.length > 0;
    tekenTstCijfers(regels);
    var ul = $('#tst-lijst');
    ul.textContent = '';
    var openDetail = null, openTest = null;

    T.lijst.forEach(function (t, nr) {
      var kanten = kantenVan(t);
      var reeksen = kanten.map(function (k) { return reeksVan(regels, t, k); });
      var dagen = testDagen(reeksen, kanten);
      if (!dagen.length) return;
      var laatste = dagen[dagen.length - 1];
      var open = tOpen === t.id;
      var id = 'tst-detail-' + nr;

      // Rechts in de rij: bij één kant het verschil met de vorige keer of 'record',
      // bij twee kanten het verschil tussen links en rechts.
      var onder = null;
      if (t.kanten) {
        if (laatste.links && laatste.rechts) {
          var pct = kantVerschil(t, laatste.links.waarde, laatste.rechts.waarde);
          onder = maak('small', { class: pct >= (T.verschil || 10) ? 'tst-let' : null, tekst: 'verschil ' + pct + ' %' });
        }
      } else {
        var reeks = reeksen[0];
        var nu = reeks[reeks.length - 1];
        var rec = recordVan(t, reeks.slice(0, -1));
        if (rec && isBeter(t, nu.waarde, rec.waarde)) onder = maak('small', { class: 'tst-record', tekst: 'record' });
        else if (reeks.length > 1) {
          var v = verschilTekst(t, nu.waarde, reeks[reeks.length - 2].waarde);
          onder = maak('small', { class: v.soort ? 'tst-' + v.soort : null, tekst: v.tekst });
        }
      }
      // Het lijntje: per kant een lijn over de laatste acht testdagen. Bij een tijd omgedraaid,
      // zodat beter omhoog gaat.
      var lijntje = sparklijn(kanten.map(function (k) {
        return dagen.slice(-8).map(function (d) {
          var r = d[k || 'een'];
          return r ? (t.beter === 'lager' ? -r.waarde : r.waarde) : null;
        });
      }));

      var detail = maak('div', { class: 'v-detail', id: id, hidden: !open });
      var knop = maak('button', {
        type: 'button', class: 'v-rij', 'aria-expanded': String(open), 'aria-controls': id,
        onclick: function () { tOpen = open ? null : t.id; tekenTesten(); }
      },
        maak('span', { class: 'v-naam' },
          maak('b', { tekst: t.naam }),
          maak('small', { tekst: dagen.length + '× getest · ' + kortDatum(laatste.datum) })),
        lijntje,
        // Links en rechts onder elkaar: naast elkaar past het niet naast de naam.
        maak('span', { class: 'v-waarde' },
          t.kanten
            ? kanten.map(function (k) { return laatste[k] ? maak('b', { tekst: kantKort(k) + ' ' + tstTekst(t, laatste[k].waarde) }) : null; })
            : maak('b', { tekst: dagUitslag(t, laatste, kanten) }),
          onder),
        maak('span', { class: 'pijl', 'aria-hidden': 'true' }));
      ul.append(maak('li', { class: 'v-oef' + (open ? ' open' : '') }, knop, detail));
      if (open) { openDetail = detail; openTest = { t: t, kanten: kanten, reeksen: reeksen, dagen: dagen }; }
    });

    if (openDetail) tekenTestDetail(openDetail, openTest);
    tekenTstDelen();
  }

  // De open test: record per kant, de grafiek en alle testdagen.
  function tekenTestDetail(vak, o) {
    var t = o.t;
    var meer = o.dagen.length > 1;
    // Per kant de eerste uitslag, de laatste en het record.
    var stand = o.kanten.map(function (k, j) {
      var rs = o.reeksen[j];
      return rs.length ? { kant: k, eerste: rs[0], nu: rs[rs.length - 1], record: recordVan(t, rs) } : null;
    }).filter(Boolean);

    if (meer) {
      // Staat het record op de laatste testdag, dan kleurt die tegel.
      var recordNu = stand.every(function (s) { return s.record === s.nu && s.nu !== s.eerste; });
      var recDatums = stand.map(function (s) { return s.record.datum; });
      var tegels = maak('div', { class: 'cijfers tst-stand' });
      [['Eerste', 'eerste', o.dagen[0].datum, ''],
        ['Nu', 'nu', o.dagen[o.dagen.length - 1].datum, ''],
        ['Record', 'record', recDatums.every(function (d) { return d === recDatums[0]; }) ? recDatums[0] : '', recordNu ? ' top' : '']].forEach(function (c) {
        var tegel = maak('div', { class: 'cijfer' + c[3] });
        stand.forEach(function (s) {
          tegel.append(maak('b', { class: s.kant ? 'per-kant' : null, tekst: (s.kant ? kantKort(s.kant) + ' ' : '') + tstTekst(t, s[c[1]].waarde) }));
        });
        tegel.append(maak('small', { tekst: c[0] }), c[2] ? maak('small', { class: 'wanneer', tekst: kortDatum(c[2]) }) : null);
        tegels.append(tegel);
      });
      vak.append(tegels);
      // In woorden: 'Sinds je eerste test: links 9 cm verder, rechts 11 cm verder.'
      vak.append(maak('p', { class: 'tst-rec', tekst: 'Sinds je eerste test: ' + stand.map(function (s) {
        return (s.kant ? s.kant + ' ' : '') + verschilTekst(t, s.nu.waarde, s.eerste.waarde).tekst;
      }).join(', ') + '.' }));
    }

    var uit = maak('p', { class: 'vorige' });
    var tekening = testGrafiek(t, o.reeksen, o.kanten, uit, vak.clientWidth);
    if (tekening) vak.append(tekening);
    vak.append(uit);

    o.dagen.slice().reverse().forEach(function (d, i, alle) {
      var hoe = dagUitslag(t, d, o.kanten);
      if (t.kanten && d.links && d.rechts) hoe += ' · verschil ' + kantVerschil(t, d.links.waarde, d.rechts.waarde) + ' %';
      else if (!t.kanten && alle[i + 1]) hoe += ' · ' + verschilTekst(t, d.een.waarde, alle[i + 1].een.waarde).tekst;
      vak.append(maak('div', { class: 'logregel' },
        maak('span', { class: 'wat' }, dagTekst(d.datum),
          meer && stand.some(function (s) { return s.record.datum === d.datum; }) ? maak('span', { class: 'tst-record', tekst: 'record' }) : null),
        maak('span', { class: 'hoe', tekst: hoe }),
        tVoorbeeld ? null : maak('button', { type: 'button', class: 'weg', 'aria-label': t.naam + ' van ' + dagTekst(d.datum) + ' verwijderen', tekst: '×',
          onclick: function () { verwijderUitslag(t.id, d.datum); } })));
    });
  }

  // Ronde streepjes op de as met een stap van 1, 2 of 5 (keer 10, 100 ...), zodat '1,90' en
  // '1,95' er precies staan; decimalen = hoeveel cijfers achter de komma die stap nodig heeft.
  function tstSchaal(min, max) {
    if (max - min < 1e-9) { var m = Math.abs(max) * 0.02 || 1; min -= m; max += m; }
    var ruw = (max - min) / 3;
    var macht = Math.pow(10, Math.floor(Math.log(ruw) / Math.LN10));
    var stap = [1, 2, 5, 10].map(function (f) { return f * macht; }).filter(function (x) { return x >= ruw - 1e-12; })[0];
    return { van: Math.floor(min / stap + 1e-9) * stap, tot: Math.ceil(max / stap - 1e-9) * stap, stap: stap,
      decimalen: Math.max(0, -Math.floor(Math.log(stap) / Math.LN10 + 1e-9)) };
  }

  // De grafiek van één test: per testdag een punt, bij twee kanten twee lijnen.
  // Bij een tijd staat sneller hoger. Tikken of schuiven toont die testdag eronder.
  function testGrafiek(t, reeksen, kanten, uit, breedte) {
    var dagen = testDagen(reeksen, kanten);
    var n = dagen.length;
    function regelUit(i) { return dagTekst(dagen[i].datum) + ': ' + dagUitslag(t, dagen[i], kanten); }
    uit.textContent = regelUit(n - 1);
    if (n < 2) return null;

    var alle = [];
    reeksen.forEach(function (rs) { rs.forEach(function (r) { alle.push(r.waarde); }); });
    var W = Math.max(240, Math.round(breedte || 300)), H = 150;
    // Rechts precies genoeg ruimte voor het langste eindlabel ('1,91' of 'L 155').
    var langste = 0;
    reeksen.forEach(function (rs, j) {
      if (rs.length) langste = Math.max(langste, ((kanten[j] ? kantKort(kanten[j]) + ' ' : '') + tstGetal(t, rs[rs.length - 1].waarde)).length);
    });
    var L = 40, R = 16 + Math.round(langste * 7.5), Tp = 12, O = 24;
    var s = tstSchaal(Math.min.apply(null, alle), Math.max.apply(null, alle));
    var omgekeerd = t.beter === 'lager';
    var t0 = vanIso(dagen[0].datum).getTime(), t1 = vanIso(dagen[n - 1].datum).getTime();
    function x(datum) { return L + (vanIso(datum).getTime() - t0) / (t1 - t0) * (W - L - R); }
    function y(v) {
      var f = (v - s.van) / (s.tot - s.van);
      return Tp + (omgekeerd ? f : 1 - f) * (H - Tp - O);
    }

    var tekening = svg('svg', {
      width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'verloop-svg', role: 'img', tabindex: '0',
      'aria-label': t.naam + ': ' + regelUit(0) + '; nu ' + regelUit(n - 1) + '. Pijltjestoetsen tonen een andere testdag.'
    });
    for (var v = s.van; v <= s.tot + 1e-9; v += s.stap) {
      tekening.append(svg('line', { x1: L, x2: W - R + 14, y1: y(v), y2: y(v), class: 'raster' }));
      var label = svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'as' });
      label.textContent = v.toFixed(s.decimalen).replace('.', ',');
      tekening.append(label);
    }
    [[0, 'start'], [n - 1, 'end']].forEach(function (p) {
      var tx = svg('text', { x: x(dagen[p[0]].datum), y: H - 6, 'text-anchor': p[1], class: 'as' });
      tx.textContent = kortDatum(dagen[p[0]].datum);
      tekening.append(tx);
    });
    var richel = svg('line', { y1: Tp - 4, y2: H - O, class: 'richel', visibility: 'hidden' });
    tekening.append(richel);

    // Per kant een lijn met stippen; het eindlabel rechts, uit elkaar als ze te dicht bij elkaar komen.
    // Bij één lijn een licht vlak eronder, zodat je de richting in één oogopslag ziet.
    var stippen = [], eindY = [];
    var metLijn = reeksen.filter(function (rs) { return rs.length > 1; });
    var bodem = Tp + (H - Tp - O);
    reeksen.forEach(function (rs, j) {
      if (!rs.length) return;
      var klas = kanten[j] === 'rechts' ? ' tst-r' : '';
      if (rs.length > 1) {
        var baan = rs.map(function (r) { return x(r.datum) + ',' + y(r.waarde); }).join(' ');
        if (metLijn.length === 1) {
          tekening.append(svg('polygon', { points: x(rs[0].datum) + ',' + bodem + ' ' + baan + ' ' + x(rs[rs.length - 1].datum) + ',' + bodem, class: 'vulling' }));
        }
        tekening.append(svg('polyline', { points: baan, class: 'lijn' + klas }));
      }
      rs.forEach(function (r) {
        var c = svg('circle', { cx: x(r.datum), cy: y(r.waarde), r: 4, class: 'stip' + klas });
        c.datum = r.datum;
        tekening.append(c);
        stippen.push(c);
      });
      var laatste = rs[rs.length - 1];
      eindY.push({ y: y(laatste.waarde) + 4, x: x(laatste.datum) + 10, tekst: (kanten[j] ? kantKort(kanten[j]) + ' ' : '') + tstGetal(t, laatste.waarde) });
    });
    if (eindY.length === 2 && Math.abs(eindY[0].y - eindY[1].y) < 13) {
      var midden = (eindY[0].y + eindY[1].y) / 2, boven = eindY[0].y <= eindY[1].y ? 0 : 1;
      eindY[boven].y = midden - 7;
      eindY[1 - boven].y = midden + 7;
    }
    eindY.forEach(function (e) {
      var tx = svg('text', { x: e.x, y: e.y, class: 'eind' });
      tx.textContent = e.tekst;
      tekening.append(tx);
    });

    var gekozen = n - 1;
    function toon(i) {
      gekozen = i;
      stippen.forEach(function (c) { c.setAttribute('r', c.datum === dagen[i].datum ? 6 : 4); });
      richel.setAttribute('x1', x(dagen[i].datum));
      richel.setAttribute('x2', x(dagen[i].datum));
      richel.setAttribute('visibility', i === n - 1 ? 'hidden' : 'visible');
      uit.textContent = regelUit(i);
    }
    function dichtstbij(ev) {
      var vlak = tekening.getBoundingClientRect();
      var px = (ev.clientX - vlak.left) * W / vlak.width;
      var best = 0;
      dagen.forEach(function (d, i) { if (Math.abs(x(d.datum) - px) < Math.abs(x(dagen[best].datum) - px)) best = i; });
      return best;
    }
    tekening.addEventListener('pointerdown', function (ev) { toon(dichtstbij(ev)); });
    tekening.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse' || ev.buttons) toon(dichtstbij(ev)); });
    tekening.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') toon(n - 1); });
    tekening.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft' && gekozen > 0) { ev.preventDefault(); toon(gekozen - 1); }
      if (ev.key === 'ArrowRight' && gekozen < n - 1) { ev.preventDefault(); toon(gekozen + 1); }
    });

    var titel = maak('p', { class: 'verloop-titel' },
      maak('span', { tekst: 'Per testdag, in ' + t.eenheid + (omgekeerd ? ' (' + t.woorden[0] + ' staat hoger)' : '') }),
      t.kanten ? maak('span', { class: 'tst-legenda' }, maak('span', { class: 'tst-leg' }, 'links'), maak('span', { class: 'tst-leg tst-r' }, 'rechts')) : null);
    var deel = doc.createDocumentFragment();
    deel.append(titel, tekening);
    return deel;
  }

  // ---------- Testen: invullen ----------
  //
  // Het formulier toont één testdag. Wat je opslaat wordt de uitslag van die dag: een veld
  // dat je leegmaakt haalt die uitslag weg. Kies je een dag met uitslagen, dan staan die erin.

  function tstVelden() { return doc.querySelectorAll('#tst-velden input'); }

  function vulTstForm() {
    var datum = $('#tst-datum').value;
    var regels = leesTesten().filter(function (r) { return r.datum === datum; });
    tstVelden().forEach(function (inp) {
      var r = regels.filter(function (x) { return x.test === inp.dataset.test && (x.kant || '') === inp.dataset.kant; })[0];
      inp.value = r ? tstGetal(testVan(r.test), r.waarde) : '';
    });
  }

  function bouwTesten() {
    var vak = $('#tst-velden');
    T.lijst.forEach(function (t) {
      var rij = maak('div', { class: 'tst-invoer' });
      kantenVan(t).forEach(function (k) {
        var id = 'tst-in-' + t.id + (k ? '-' + k : '');
        rij.append(maak('label', { class: 'tst-veld', for: id },
          k ? maak('span', { class: 'tst-kant', tekst: hoofdletter(k) }) : null,
          maak('input', { type: 'text', inputmode: 'decimal', id: id, autocomplete: 'off', placeholder: '–',
            'aria-label': t.naam + (k ? ', ' + k : ''), 'data-test': t.id, 'data-kant': k }),
          maak('span', { class: 'tst-eenheid', 'aria-hidden': 'true', tekst: t.eenheid })));
      });
      vak.append(maak('div', { class: 'tst-groep' },
        maak('span', { class: 'tst-naam', tekst: t.naam }),
        t.uitleg ? maak('span', { class: 'tst-uitleg', tekst: t.uitleg }) : null,
        rij));
    });

    var datum = $('#tst-datum');
    datum.value = datum.max = iso(new Date());
    datum.addEventListener('change', vulTstForm);

    $('#tst-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var dag = datum.value, vandaag = iso(new Date());
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dag) || dag > vandaag) dag = vandaag;
      var ingevuld = [], fout = null;
      tstVelden().forEach(function (inp) {
        var s = inp.value.trim();
        if (fout || !s) return;
        var t = testVan(inp.dataset.test);
        var x = parseFloat(s.replace(',', '.'));
        if (!(x >= t.van && x <= t.tot)) { fout = inp; meld(s + ' ' + t.eenheid + ' kan niet kloppen'); return; }
        ingevuld.push({ test: t.id, kant: inp.dataset.kant, waarde: Math.round(x * 100) / 100 });
      });
      if (fout) { fout.focus(); return; }

      var lijst = leesTesten();
      var vanDag = lijst.filter(function (r) { return r.datum === dag; });
      if (!ingevuld.length && !vanDag.length) { meld('Vul een uitslag in'); return; }
      if (!ingevuld.length && !window.confirm('Alle uitslagen van ' + dagVol(dag) + ' weghalen?')) return;

      // Een nieuw record: een nieuwe of veranderde uitslag die beter is dan alles op andere
      // dagen (en er was al eerder getest).
      var records = [];
      ingevuld.forEach(function (u) {
        var t = testVan(u.test);
        if (vanDag.some(function (r) { return r.test === u.test && (r.kant || '') === u.kant && r.waarde === u.waarde; })) return;
        var eerder = lijst.filter(function (r) { return r.test === u.test && (r.kant || '') === u.kant && r.datum !== dag; });
        var rec = recordVan(t, eerder);
        if (rec && isBeter(t, u.waarde, rec.waarde) && records.indexOf(t.naam) < 0) records.push(t.naam);
      });

      var weg = [];
      lijst = lijst.filter(function (r) {
        if (r.datum !== dag) return true;
        var blijft = ingevuld.some(function (u) { return u.test === r.test && u.kant === (r.kant || ''); });
        if (!blijft) weg.push(r);
        return blijft;
      });
      ingevuld.forEach(function (u) {
        var r = lijst.filter(function (x) { return x.datum === dag && x.test === u.test && (x.kant || '') === u.kant; })[0];
        if (r) {
          if (r.waarde !== u.waarde) { r.waarde = u.waarde; r.gedeeld = false; }
        } else {
          lijst.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), datum: dag, test: u.test, kant: u.kant, waarde: u.waarde });
        }
      });
      ookTestWeg(weg);
      bewaar(TSLEUTEL, lijst);
      meld(records.length > 1 ? 'Nieuw record op ' + records.length + ' testen!' : records.length ? 'Nieuw record: ' + records[0] + '!'
        : ingevuld.length ? 'Uitslag bewaard' : 'Uitslagen weggehaald');
      tekenTesten();
      werkGedeeldeTestenBij();
      $('#k-testen').scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' });
    });

    window.addEventListener('online', werkGedeeldeTestenBij);
    $('#tst-toon-voorbeeld').addEventListener('click', function () { toonTstVoorbeeld(true); });
    $('#tst-sluit-voorbeeld').addEventListener('click', function () { toonTstVoorbeeld(false); });
    vulTstForm();
  }

  function verwijderUitslag(testId, datum) {
    var lijst = leesTesten();
    ookTestWeg(lijst.filter(function (r) { return r.test === testId && r.datum === datum; }));
    bewaar(TSLEUTEL, lijst.filter(function (r) { return !(r.test === testId && r.datum === datum); }));
    if ($('#tst-datum').value === datum) vulTstForm();
    tekenTesten();
    werkGedeeldeTestenBij();
    meld('Uitslag verwijderd');
  }

  // ---------- Testen naar de gedeelde opslag ----------
  //
  // Net als het logboek: met een gedeelde opslag gaan alle uitslagen mee.

  var testDelen = lees(TDSLEUTEL, null) || {};
  testDelen = { aan: !!ADRES, weg: Array.isArray(testDelen.weg) ? testDelen.weg : [] };
  var tDelenBezig = false, tDelenFout = '';

  function nogTeDelenTesten() {
    return testDelen.aan ? leesTesten().filter(function (r) { return !r.gedeeld; }) : [];
  }

  function tekenTstDelen() {
    zetDeelStand($('#tst-delen-stand'), 'Wat je hier invult', tDelenFout);
  }

  function ookTestWeg(regels) {
    regels.forEach(function (r) {
      if ((testDelen.aan || r.gedeeld) && testDelen.weg.indexOf(r.id) < 0) testDelen.weg.push(r.id);
    });
    bewaar(TDSLEUTEL, testDelen);
  }

  // Eerst weghalen wat verwijderd is, dan versturen wat nieuw of veranderd is.
  function werkGedeeldeTestenBij() {
    if (!ADRES || tDelenBezig || opSlot()) return;
    var weg = testDelen.weg.slice(0, 200);
    var open = nogTeDelenTesten().slice(0, 50);
    if (!weg.length && !open.length) return;
    tDelenBezig = true;

    var keten = Promise.resolve();
    if (weg.length) {
      keten = keten.then(function () { return vraag({ soort: 'test-weg', ids: weg }); }).then(function () {
        testDelen.weg = testDelen.weg.filter(function (id) { return weg.indexOf(id) < 0; });
        bewaar(TDSLEUTEL, testDelen);
      });
    }
    if (open.length) {
      keten = keten.then(function () {
        return vraag({ soort: 'test', regels: open.map(function (r) {
          var t = testVan(r.test);
          return { id: r.id, datum: r.datum, test: r.test, kant: r.kant || '', waarde: r.waarde, eenheid: t ? t.eenheid : '' };
        }) });
      }).then(function () {
        // Wat intussen is aangepast (andere uitslag) gaat de volgende keer mee.
        var klaar = open.map(function (r) { return r.id + '|' + r.waarde; });
        bewaar(TSLEUTEL, leesTesten().map(function (r) {
          if (klaar.indexOf(r.id + '|' + r.waarde) >= 0) r.gedeeld = true;
          return r;
        }));
      });
    }
    keten.then(function () { return true; }, function (f) {
      // Een opslag met een oude versie van het script kent de testen nog niet.
      tDelenFout = f && f.fout === 'invoer' ? 'De opslag kent de testen nog niet. Meld het aan de beheerder.'
        : f && f.fout ? 'Versturen is niet gelukt. ' + foutTekst(f)
        : 'Nog niet verstuurd: geen verbinding. Het gaat mee zodra de app weer bereik heeft.';
      return false;
    }).then(function (gelukt) {
      tDelenBezig = false;
      if (gelukt) tDelenFout = '';
      if (!$('#deel-testen').hidden) tekenTstDelen();
      if (gelukt) werkGedeeldeTestenBij();
    });
  }

  // ---------- Overzicht voor de begeleider ----------
  //
  // Wat spelers delen, van de laatste vier weken (logboek) en alles (testen). De algemene
  // begeleiderscode ziet beide teams, die van een team alleen dat team (koppeling/Code.gs).
  // Vier weergaven: per speler, per training (dag), de testen en de schema's. Een begeleider
  // maakt daar het schema van een team of van één speler (zie 'Schema's maken' hieronder).

  var ov = { regels: {}, testen: {}, sessies: [], schemas: null, spelers: [], bteam: '', weken: [], geladen: false };
  var ovTeam = '';
  var ovWeergave = 'spelers';
  var ovOpen = {};        // welke spelers openstaan, zodat dat na opslaan zo blijft
  var ovBewerk = null;    // het schema dat de begeleider aan het aanpassen is
  var bhForm = null;      // het formulier in Beheer dat openstaat (zie 'Beheer' hieronder)
  var bhTak = '';         // de dag waarvan Beheer de teksten toont

  function bouwOverzicht() {
    doc.querySelectorAll('#ov-weergave button').forEach(function (k) {
      k.addEventListener('click', function () {
        ovWeergave = k.dataset.ov;
        doc.querySelectorAll('#ov-weergave button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === k)); });
        if (ov.geladen) tekenOv();
      });
    });
  }

  function tekenOverzicht() {
    var vak = $('#ov-uit'), standEl = $('#ov-stand');
    // Wie midden in een schema even naar een ander deel ging, vindt het formulier terug zoals het was.
    if ((ovBewerk || bhForm) && ov.geladen) { tekenOv(); return; }
    var dezeMa = maandag(new Date());
    var weken = [3, 2, 1, 0].map(function (w) { return plus(dezeMa, -7 * w); });
    vak.textContent = '';
    ov.geladen = false;
    ovBewerk = null;
    bhForm = null;
    $('#ov-noot').textContent = '';
    standEl.textContent = 'Het overzicht wordt opgehaald.';
    $('#ov-team').hidden = true;
    $('#ov-weergave').hidden = false;

    vraag({ soort: 'overzicht', sinds: iso(weken[0]) }).then(function (a) {
      function perNaam(lijst) {
        var uit = {};
        (lijst || []).forEach(function (r) {
          if (!r.naam || r.naam in {}) return;
          (uit[r.naam] = uit[r.naam] || []).push(r);
        });
        return uit;
      }
      // Een opslag met een oude versie van het script geeft geen testen, agenda of team mee,
      // en ook geen schema's: dan staat er geen knop om een schema te maken.
      ov = { regels: perNaam(a.regels), testen: perNaam(a.testen), sessies: a.sessies || agendaStand.sessies || [],
        schemas: Array.isArray(a.schemas) ? a.schemas : null,
        spelers: (a.spelers || []).filter(function (x) { return x && x.naam && !(x.naam in {}); }),
        bteam: a.bteam || 'beide', weken: weken, geladen: true,
        // Een opslag met een oudere versie van het script geeft geen beheer mee.
        beheer: a.beheer && Array.isArray(a.beheer.wedstrijden) ? a.beheer : null,
        // De vaste trainingen; een opslag met een ouder script geeft ze niet mee (vastKan).
        vast: Array.isArray(a.vast) ? a.vast : null, vastKan: 'vast' in a };
      if (ov.beheer) zetTeksten(ov.beheer.teksten);
      tekenOv();
    }).catch(function (f) { standEl.textContent = foutTekst(f); });
  }

  // Het team van een speler: dat van zijn laatst gedeelde regel of uitslag, anders zoals de
  // opslag hem kent (iemand die langer dan vier weken niets logde, of alleen een schema heeft).
  function teamVanSpeler(naam) {
    var alle = (ov.regels[naam] || []).concat(ov.testen[naam] || []);
    var laatste = alle.slice().sort(function (x, y) { return x.datum < y.datum ? 1 : -1; })[0];
    if (laatste && laatste.team) return laatste.team;
    var bekend = ov.spelers.filter(function (x) { return x.naam === naam; })[0];
    return (bekend && bekend.team) || '';
  }

  function zwaarteGem(regels) {
    var z = regels.filter(function (r) { return r.zwaarte > 0; }).map(function (r) { return r.zwaarte; });
    return z.length ? z.reduce(function (a, b) { return a + b; }, 0) / z.length : 0;
  }
  function zwaartePil(z) {
    if (!z) return null;
    return maak('span', { class: 'ov-zw ' + (z >= 8 ? 'zwaar' : z >= 5 ? 'middel' : 'licht'), tekst: 'zwaarte ' + getal1(z) });
  }
  // 'Dag A · 6 oefeningen': de dagen van het schema dat deze speler volgt waar iets van gelogd is.
  function trainingTekst(regels, speler) {
    var gedaan = {};
    regels.forEach(function (r) { gedaan[String(r.oefening).toLowerCase()] = true; });
    var namen = dagenVanSpeler(speler).filter(function (d) {
      return d.oefeningen.some(function (o) { return gedaan[String(o.naam).toLowerCase()]; });
    }).map(function (d) { return d.naam; });
    return (namen.length ? namen.join(' en ') + ' · ' : '') + regels.length + (regels.length === 1 ? ' oefening' : ' oefeningen');
  }

  function tekenOv() {
    var keus = $('#ov-team');
    if (ovBewerk) { tekenSchemaMaker(); return; }
    if (bhForm && (ovWeergave === 'beheer' || bhForm.soort === 'naam')) { tekenBhForm(); return; }
    bhForm = null;
    $('#ov-weergave').hidden = false;
    var namen = Object.keys(ov.regels).concat(Object.keys(ov.testen).filter(function (n) { return !ov.regels[n]; }));
    ov.spelers.forEach(function (x) { if (namen.indexOf(x.naam) < 0) namen.push(x.naam); });
    namen.sort(function (x, y) { return x.localeCompare(y, 'nl'); });
    var teams = {};
    namen.forEach(function (n) { var t = teamVanSpeler(n); if (t) teams[t] = true; });
    if (ov.bteam !== 'beide') ovTeam = '';
    else if (!teams[ovTeam]) ovTeam = '';

    // De keuze staat er alleen voor wie beide teams ziet, en als er spelers van beide teams delen.
    keus.textContent = '';
    keus.hidden = !(ov.bteam === 'beide' && teams['1'] && teams['2']) || ovWeergave === 'beheer';
    [['', 'Beide teams'], ['1', 'Team 1'], ['2', 'Team 2']].forEach(function (k) {
      keus.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(ovTeam === k[0]), tekst: k[1],
        onclick: function () { ovTeam = k[0]; tekenOv(); } }));
    });
    doc.querySelectorAll('#ov-weergave button').forEach(function (k) {
      k.setAttribute('aria-pressed', String(k.dataset.ov === ovWeergave));
    });

    var gekozen = namen.filter(function (n) { return !ovTeam || teamVanSpeler(n) === ovTeam; });
    var team = ov.bteam === '1' || ov.bteam === '2' ? ov.bteam : ovTeam;
    // 'Team 1: 3 spelers hebben ...' of, zonder team ervoor, '3 spelers hebben ...'.
    function welkTeam(tekst) { return team ? 'Team ' + team + ': ' + tekst : hoofdletter(tekst); }
    var vak = $('#ov-uit');
    vak.textContent = '';
    if (ovWeergave === 'trainingen') tekenOvTrainingen(gekozen, welkTeam);
    else if (ovWeergave === 'testen') tekenOvTesten(gekozen, welkTeam);
    else if (ovWeergave === 'schemas') tekenOvSchemas(welkTeam);
    else if (ovWeergave === 'beheer') tekenOvBeheer();
    else tekenOvSpelers(gekozen, welkTeam);
  }

  // Per speler: vier weken met het aantal dagen; tik op een naam voor zijn trainingen en testen.
  function tekenOvSpelers(namen, welkTeam) {
    var vak = $('#ov-uit'), standEl = $('#ov-stand'), weken = ov.weken;
    $('#ov-noot').textContent = 'Het getal is het aantal dagen met een gelogde oefening.';
    if (!namen.length) standEl.textContent = welkTeam('nog niemand heeft iets gelogd of getest.');
    else standEl.textContent = welkTeam(namen.length === 1 ? '1 speler.' : namen.length + ' spelers.');
    // Een schema maken kan ook voor iemand die nog niets gelogd heeft.
    var nieuwKnop = ov.schemas ? maak('button', { type: 'button', class: 'link ov-nieuw', tekst: 'Schema voor een andere speler',
      onclick: function () { openSchemaMaker('speler', '', ''); } }) : null;
    if (!namen.length) { if (nieuwKnop) vak.append(nieuwKnop); return; }

    var kop = maak('div', { class: 'ov-rij ov-kop', 'aria-hidden': 'true' }, maak('span'));
    weken.forEach(function (ma, i) { kop.append(maak('span', { tekst: i === 3 ? 'nu' : 'wk ' + weeknr(ma) })); });
    vak.append(kop);

    namen.forEach(function (naam, nr) {
      var regels = (ov.regels[naam] || []).slice().sort(function (x, y) { return x.datum < y.datum ? 1 : -1; });
      var team = teamVanSpeler(naam);
      var id = 'ov-' + nr;
      var staatOpen = !!ovOpen[naam];
      var detail = maak('div', { class: 'extra', id: id, hidden: !staatOpen });
      if (staatOpen) vulSpeler(detail, naam, regels);
      var sch = schemaVanSpeler(naam, team);
      var knop = maak('button', { type: 'button', class: 'ov-naam', 'aria-expanded': String(staatOpen), 'aria-controls': id,
        onclick: function () {
          var open = detail.hidden;
          if (open && !detail.childNodes.length) vulSpeler(detail, naam, regels);
          detail.hidden = !open;
          ovOpen[naam] = open;
          knop.setAttribute('aria-expanded', String(open));
        } },
        maak('span', { class: 'pn' }, naam, team && ov.bteam === 'beide' ? teamLabel(team) : null,
          sch && !schemaVerlopen(sch) ? maak('span', { class: 'teamlabel ov-eigen', tekst: 'eigen schema' }) : null,
          maak('span', { class: 'pp', tekst: regels.length ? 'laatst ' + dagTekst(regels[0].datum)
            : (ov.testen[naam] || []).length ? 'alleen testen' : 'niets gelogd in vier weken' })));
      var rij = maak('div', { class: 'ov-rij' }, knop);
      weken.forEach(function (ma, i) {
        var n = Object.keys(dagenIn(regels, ma)).length;
        rij.append(maak('span', { class: 'ov-cel ' + stand(n), 'aria-label': (i === 3 ? 'deze week' : 'week ' + weeknr(ma)) + ': ' + n + (n === 1 ? ' dag' : ' dagen'), tekst: String(n) }));
      });
      vak.append(rij, detail);
    });
    if (nieuwKnop) vak.append(nieuwKnop);
  }

  // Wat er onder een speler openklapt: zijn schema, de laatste uitslag per test, dan per trainingsdag de oefeningen.
  function vulSpeler(detail, naam, regels) {
    if (ov.schemas) detail.append(schemaBlok(naam, teamVanSpeler(naam)));
    var uitslagen = ov.testen[naam] || [];
    if (uitslagen.length) {
      detail.append(maak('h3', { class: 'dagkop', tekst: 'Testen' }));
      T.lijst.forEach(function (t) {
        var r = testRegel(t, uitslagen);
        if (r) detail.append(maak('div', { class: 'logregel' }, maak('span', { class: 'wat', tekst: t.naam }), maak('span', { class: 'hoe', tekst: r.tekst })));
      });
    }
    var perDag = {};
    regels.forEach(function (r) { (perDag[r.datum] = perDag[r.datum] || []).push(r); });
    Object.keys(perDag).sort().reverse().forEach(function (datum) {
      var dag = perDag[datum];
      detail.append(maak('h3', { class: 'dagkop ov-dagkop' }, dagTekst(datum) + ' · ' + trainingTekst(dag, naam), zwaartePil(zwaarteGem(dag))));
      dag.forEach(function (r) {
        detail.append(maak('div', { class: 'logregel' },
          maak('span', { class: 'wat', tekst: r.oefening }),
          maak('span', { class: 'hoe', tekst: logTekst(r) })));
      });
    });
    // Een tikfout in de naam, of twee namen voor dezelfde speler: de begeleider zet het recht.
    if (ov.beheer) {
      detail.append(maak('button', { type: 'button', class: 'link ov-nieuw', tekst: 'Naam herstellen',
        onclick: function () { bhOpen({ soort: 'naam', van: naam, naar: '', geteld: null }); } }));
    }
  }

  // De laatste uitslag van één test voor één speler, met de vooruitgang: { waarde: '1,90 s',
  // extra: '0,04 s sneller', soort: 'beter', let: false, tekst: '8 dec: 1,90 s · 0,04 s sneller' }.
  function testRegel(t, uitslagen) {
    var kanten = kantenVan(t);
    var reeksen = kanten.map(function (k) { return reeksVan(uitslagen, t, k); });
    var dagen = testDagen(reeksen, kanten);
    if (!dagen.length) return null;
    var laatste = dagen[dagen.length - 1];
    var uit = { waarde: dagUitslag(t, laatste, kanten), datum: laatste.datum, soort: '', let: false, extra: '' };
    if (t.kanten && laatste.links && laatste.rechts) {
      var pct = kantVerschil(t, laatste.links.waarde, laatste.rechts.waarde);
      uit.extra = 'verschil ' + pct + ' %';
      uit.let = pct >= (T.verschil || 10);
    } else if (!t.kanten && reeksen[0].length > 1) {
      var rs = reeksen[0];
      var v = verschilTekst(t, rs[rs.length - 1].waarde, rs[rs.length - 2].waarde);
      var rec = recordVan(t, rs.slice(0, -1));
      uit.extra = v.tekst + (rec && isBeter(t, rs[rs.length - 1].waarde, rec.waarde) ? ', record' : '');
      uit.soort = v.soort;
    }
    uit.tekst = kortDatum(laatste.datum) + ': ' + uit.waarde + (uit.extra ? ' · ' + uit.extra : '');
    return uit;
  }

  // Per training: elke dag waarop iemand iets logde of er een moment in de agenda stond.
  // Per speler hoe het ging (welke dag van het schema, hoeveel oefeningen, de zwaarte),
  // en wie zich in de agenda had aangemeld.
  function tekenOvTrainingen(namen, welkTeam) {
    var vak = $('#ov-uit'), standEl = $('#ov-stand');
    var van = iso(ov.weken[0]), vandaag = iso(new Date());
    var magNaam = {};
    namen.forEach(function (n) { magNaam[n] = true; });
    var dagen = {};
    function dagVanDatum(d) { return dagen[d] = dagen[d] || { datum: d, wie: {}, momenten: [], aangemeld: {} }; }

    namen.forEach(function (n) {
      (ov.regels[n] || []).forEach(function (r) {
        var d = dagVanDatum(r.datum);
        (d.wie[n] = d.wie[n] || []).push(r);
      });
    });
    // De agenda: momenten in dezelfde weken, met wie er kwam (spelers, geen begeleiders).
    var teamFilter = ov.bteam === '1' || ov.bteam === '2' ? ov.bteam : ovTeam;
    ov.sessies.forEach(function (s) {
      if (!s.datum || s.datum < van || s.datum > vandaag) return;
      var d = dagVanDatum(s.datum);
      d.momenten.push(s);
      Object.keys(s.reacties || {}).forEach(function (n) {
        var re = s.reacties[n];
        if (re.komt && !re.begeleider && (!teamFilter || re.team === teamFilter)) d.aangemeld[n] = true;
      });
    });

    var lijst = Object.keys(dagen).sort().reverse().map(function (k) { return dagen[k]; })
      .filter(function (d) { return Object.keys(d.wie).length || Object.keys(d.aangemeld).length; });
    $('#ov-noot').textContent = 'Zwaarte is het gemiddelde van de oefeningen, van 1 (heel licht) tot 10 (maximaal).';
    if (!lijst.length) {
      standEl.textContent = welkTeam('in de laatste vier weken is er niets gedeeld.');
      return;
    }
    standEl.textContent = welkTeam((lijst.length === 1 ? '1 dag' : lijst.length + ' dagen') + ' in de laatste vier weken.');

    lijst.forEach(function (d, nr) {
      var tijden = d.momenten.map(function (s) { return s.tijd + (s.plek ? ' ' + s.plek.toLowerCase() : '') + (isTestdag(s) ? ' (testdag)' : ''); }).sort();
      vak.append(maak('h3', { class: 'dagkop ov-dag' }, dagTekst(d.datum) + (tijden.length ? ' · ' + tijden.join(', ') : '')));
      d.momenten.forEach(function (s) { if (s.opmerking) vak.append(maak('p', { class: 'sessie-noot', tekst: s.opmerking })); });
      Object.keys(d.wie).sort(function (x, y) { return x.localeCompare(y, 'nl'); }).forEach(function (n, j) {
        var regels = d.wie[n];
        var id = 'ovt-' + nr + '-' + j;
        var detail = maak('div', { class: 'extra', id: id, hidden: true });
        regels.forEach(function (r) {
          detail.append(maak('div', { class: 'logregel' }, maak('span', { class: 'wat', tekst: r.oefening }), maak('span', { class: 'hoe', tekst: logTekst(r) })));
        });
        var team = teamVanSpeler(n);
        var knop = maak('button', { type: 'button', class: 'ov-wie', 'aria-expanded': 'false', 'aria-controls': id,
          onclick: function () {
            var open = detail.hidden;
            detail.hidden = !open;
            knop.setAttribute('aria-expanded', String(open));
          } },
          maak('span', { class: 'pn' }, n, team && ov.bteam === 'beide' ? teamLabel(team) : null,
            maak('span', { class: 'pp', tekst: trainingTekst(regels, n) })),
          zwaartePil(zwaarteGem(regels)),
          maak('span', { class: 'pijl', 'aria-hidden': 'true' }));
        vak.append(knop, detail);
      });
      var ook = Object.keys(d.aangemeld).filter(function (n) { return !d.wie[n]; }).sort(function (x, y) { return x.localeCompare(y, 'nl'); });
      if (ook.length) vak.append(maak('p', { class: 'ov-ook', tekst: (Object.keys(d.wie).length ? 'Ook aangemeld: ' : 'Aangemeld: ') + ook.join(', ') }));
    });
  }

  // De testen: per test elke speler met zijn laatste uitslag en de vooruitgang.
  function tekenOvTesten(namen, welkTeam) {
    var vak = $('#ov-uit'), standEl = $('#ov-stand');
    var metTest = namen.filter(function (n) { return (ov.testen[n] || []).length; });
    $('#ov-noot').textContent = 'Bij de eenbenige sprong: oranje is meer dan ' + (T.verschil || 10) + ' % verschil tussen links en rechts.';
    if (!metTest.length) {
      standEl.textContent = welkTeam('nog niemand heeft testuitslagen.');
      return;
    }
    standEl.textContent = welkTeam((metTest.length === 1 ? '1 speler heeft' : metTest.length + ' spelers hebben') + ' testuitslagen.');
    T.lijst.forEach(function (t) {
      var rijen = metTest.map(function (n) { return { naam: n, r: testRegel(t, ov.testen[n]) }; }).filter(function (x) { return x.r; });
      if (!rijen.length) return;
      vak.append(maak('h3', { class: 'dagkop', tekst: t.naam + ' · ' + rijen.length + (rijen.length === 1 ? ' speler' : ' spelers') }));
      rijen.forEach(function (x) {
        var team = teamVanSpeler(x.naam);
        var r = x.r;
        vak.append(maak('div', { class: 'ov-test' },
          maak('span', { class: 'pn' }, x.naam, team && ov.bteam === 'beide' ? teamLabel(team) : null),
          maak('span', { class: 'ov-uitslag' }, maak('b', { tekst: r.waarde }),
            maak('small', null, kortDatum(r.datum), r.extra ? ' · ' : null,
              r.extra ? maak('span', { class: r.let ? 'tst-let' : r.soort ? 'tst-' + r.soort : null, tekst: r.extra }) : null))));
      });
    });
  }

  // ---------- Schema's maken (voor de begeleider) ----------
  //
  // Een begeleider maakt een schema van begin tot eind zelf: dagen met een eigen naam, en
  // per dag de oefeningen die hij intikt, met sets en aantal en een opmerking. Dat kan voor
  // een team (het teamschema: wat iedereen bij Training ziet) en voor één speler (een eigen
  // schema, bijvoorbeeld bij een blessure). Opslaan vervangt in het Sheet alle rijen van dat
  // schema (schema-zet in koppeling/Code.gs); spelers zien het de volgende keer dat ze
  // Training of Logboek openen.

  function schemaVanSpeler(naam, team) {
    var n = String(naam).toLowerCase();
    return (ov.schemas || []).filter(function (x) {
      return !x.heleTeam && String(x.speler).toLowerCase() === n && (!team || x.team === team);
    })[0] || null;
  }
  function teamSchemaVan(team) {
    return (ov.schemas || []).filter(function (x) { return x.heleTeam && x.team === team && x.regels.length; })[0] || null;
  }
  function schemaVerlopen(sch) {
    return /^\d{4}-\d{2}-\d{2}$/.test(sch.tot || '') && sch.tot < iso(new Date());
  }

  // De regels van een schema per dag: [{ naam, oefeningen: [{ naam, dosering, opmerking }] }].
  function schemaDagen(sch) {
    var dagen = [], per = {};
    (sch.regels || []).forEach(function (r) {
      var naam = r.dag || 'Training', sleutel = naam.toLowerCase();
      if (!per[sleutel]) dagen.push(per[sleutel] = { naam: naam, oefeningen: [] });
      per[sleutel].oefeningen.push({ naam: r.naam, dosering: r.dosering || '', opmerking: r.opmerking || '' });
    });
    return dagen;
  }
  // Het schema uit inhoud.js in dezelfde vorm.
  function appDagen() {
    return KR.dagen.map(function (d) {
      return { naam: d.naam, oefeningen: d.oefeningen.map(function (o) { return { naam: o.naam, dosering: o.dosering || '', opmerking: '' }; }) };
    });
  }
  // De dagen van een team: het teamschema uit het Sheet, anders dat uit inhoud.js.
  function dagenVanTeam(team) {
    var sch = teamSchemaVan(team);
    return sch ? schemaDagen(sch) : appDagen();
  }
  // De dagen die een speler volgt: zijn eigen schema als dat oefeningen heeft, anders die van zijn team.
  function dagenVanSpeler(naam) {
    var team = teamVanSpeler(naam);
    var sch = ov.schemas ? schemaVanSpeler(naam, team) : null;
    return sch && !schemaVerlopen(sch) && sch.regels.length ? schemaDagen(sch) : dagenVanTeam(team);
  }
  // 'Dag A · 8 oefeningen, Dag B · 7 oefeningen'
  function dagenKort(dagen) {
    return dagen.map(function (d) {
      return d.naam + ' · ' + d.oefeningen.length + (d.oefeningen.length === 1 ? ' oefening' : ' oefeningen');
    }).join(', ');
  }

  // Een schema uitgeschreven: per dag de oefeningen met sets, aantal en opmerking.
  function schemaLijst(sch) {
    var deel = doc.createDocumentFragment();
    schemaDagen(sch).forEach(function (d) {
      var lijst = maak('ol', { class: 'ov-schema-lijst' });
      d.oefeningen.forEach(function (o) {
        // Zonder eigen sets en aantal geldt wat inhoud.js bij die oefening zegt.
        var dos = o.dosering || (uitBieb(o.naam) || {}).dosering || '';
        var rest = [String(dos).replace(/\s*x\s*/i, ' × '), o.opmerking].filter(Boolean).join(' · ');
        lijst.append(maak('li', null, maak('b', { tekst: o.naam }), rest ? ' · ' + rest : null));
      });
      deel.append(maak('p', { class: 'ov-schema-dag', tekst: d.naam }), lijst);
    });
    return deel;
  }

  // Onder een speler in het overzicht: welk schema hij volgt, met de knop om het te maken of te wijzigen.
  function schemaBlok(naam, team) {
    var sch = schemaVanSpeler(naam, team);
    var blok = maak('div', { class: 'ov-schema' });
    if (!sch) {
      blok.append(maak('p', { class: 'ov-schema-kop' }, maak('b', { tekst: 'Volgt het teamschema' })));
    } else {
      var onder = [schemaVerlopen(sch) ? 'verlopen op ' + kortDatum(sch.tot) : sch.tot ? 'tot en met ' + kortDatum(sch.tot) : '',
        sch.door ? 'door ' + sch.door : ''].filter(Boolean).join(' · ');
      blok.append(maak('p', { class: 'ov-schema-kop' }, maak('b', { tekst: 'Eigen schema' }), onder ? maak('small', { tekst: onder }) : null));
      if (sch.noot) blok.append(maak('p', { class: 'ov-schema-noot', tekst: sch.noot }));
      if (sch.regels.length) blok.append(schemaLijst(sch));
      else blok.append(maak('p', { class: 'ov-schema-dag', tekst: 'Oefeningen: die van het team' }));
    }
    blok.append(maak('button', { type: 'button', class: 'knop smal licht', tekst: sch ? 'Schema wijzigen' : 'Eigen schema maken',
      onclick: function () { openSchemaMaker('speler', naam, team); } }));
    return blok;
  }

  // De weergave Schema's: per team het teamschema, daaronder wie een eigen schema heeft.
  function tekenOvSchemas(welkTeam) {
    var vak = $('#ov-uit'), standEl = $('#ov-stand');
    $('#ov-noot').textContent = '';
    if (!ov.schemas) {
      standEl.textContent = 'Schema’s maken kan nog niet: het script bij het Sheet is een oudere versie. Meld het aan de beheerder.';
      return;
    }
    var teams = ov.bteam === 'beide' ? (ovTeam ? [ovTeam] : ['1', '2']) : [ov.bteam];
    var eigen = ov.schemas.filter(function (x) { return !x.heleTeam && teams.indexOf(x.team) >= 0; })
      .sort(function (x, y) { return String(x.speler).localeCompare(String(y.speler), 'nl'); });
    var lopend = eigen.filter(function (x) { return !schemaVerlopen(x); }).length;
    standEl.textContent = welkTeam(lopend === 1 ? '1 speler met een eigen schema.'
      : lopend ? lopend + ' spelers met een eigen schema.'
      : eigen.length ? 'geen eigen schema dat nog loopt.' : 'nog niemand heeft een eigen schema.');

    teams.forEach(function (t) {
      var sch = teamSchemaVan(t);
      var blok = maak('div', { class: 'ov-schema' });
      blok.append(maak('p', { class: 'ov-schema-kop' },
        maak('b', null, 'Teamschema', ov.bteam === 'beide' ? teamLabel(t) : null),
        maak('small', { tekst: sch ? (sch.door ? 'gemaakt door ' + sch.door : 'gemaakt in de app') : 'het schema dat in de app staat' })));
      if (sch && sch.noot) blok.append(maak('p', { class: 'ov-schema-noot', tekst: sch.noot }));
      blok.append(maak('p', { class: 'ov-schema-dag', tekst: dagenKort(dagenVanTeam(t)) }));
      blok.append(maak('button', { type: 'button', class: 'knop smal licht', tekst: 'Teamschema wijzigen',
        onclick: function () { openSchemaMaker('team', '', t); } }));
      vak.append(blok);
    });

    vak.append(maak('h3', { class: 'dagkop', tekst: 'Eigen schema’s' }));
    eigen.forEach(function (sch) {
      var onder = [schemaVerlopen(sch) ? 'verlopen op ' + kortDatum(sch.tot) : sch.tot ? 'tot en met ' + kortDatum(sch.tot) : '',
        sch.regels.length ? dagenKort(schemaDagen(sch)) : 'alleen een opmerking'].filter(Boolean).join(' · ');
      vak.append(maak('button', { type: 'button', class: 'ov-wie', onclick: function () { openSchemaMaker('speler', sch.speler, sch.team); } },
        maak('span', { class: 'pn' }, sch.speler, ov.bteam === 'beide' ? teamLabel(sch.team) : null, maak('span', { class: 'pp', tekst: onder })),
        maak('span', { class: 'ov-wijzig', tekst: 'Wijzigen' })));
    });
    vak.append(maak('button', { type: 'button', class: 'link ov-nieuw', tekst: 'Schema voor een speler',
      onclick: function () { openSchemaMaker('speler', '', ''); } }));
  }

  // ---------- Beheer ----------
  //
  // Wat een begeleider buiten de schema's om kan aanpassen: de wedstrijden in de opslag
  // (weghalen), de teksten van de voedingsgids (een moment herschrijven, een tekstvak erbij) en
  // de opslag zelf (zien hoeveel er staat, oude rijen opruimen). De voedingsgids en het opruimen
  // gelden voor iedereen en zijn er daarom alleen voor wie beide teams begeleidt.
  // bhForm = null (de lijst) of het formulier dat openstaat:
  //   { soort: 'stap', tak, stap, als, dan, waarom }
  //   { soort: 'vak', id, bestond, plek, titel, tekst }
  //   { soort: 'ruim', voor, wat: { agenda, logboek, testen }, geteld }
  //   { soort: 'vast', lijst: [{ dag, tijd, naam, team }] }   de vaste trainingen van de week
  //   { soort: 'naam', van, naar, geteld }       de naam van een speler herstellen (vanuit Spelers)
  //   { soort: 'toegang', data }                 de lijst van begeleiders en codes
  //   { soort: 'tgcode', data, welke, was, waarde }
  //   { soort: 'tgwie', data, rij, was, naam, rol, team, waarde, heeftCode, zelf }
  // met daarbij fout en bezig.

  function bhMeervoud(n, een, meer) { return n + ' ' + (n === 1 ? een : meer); }

  function bhOpen(form) {
    form.fout = '';
    form.bezig = false;
    bhForm = form;
    tekenOv();
    $('#k-overzicht').scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' });
  }
  function bhSluit() { bhForm = null; tekenOv(); }

  function tekenOvBeheer() {
    var vak = $('#ov-uit'), standEl = $('#ov-stand');
    var BH = B.beheer || {};
    $('#ov-noot').textContent = '';
    standEl.textContent = '';
    if (!ov.beheer) { standEl.textContent = BH.oud || 'Beheer kan nog niet.'; return; }
    var alles = ov.bteam === 'beide';

    // Wedstrijden
    vak.append(maak('h3', { class: 'dagkop', tekst: 'Wedstrijden' }));
    ov.beheer.wedstrijden.forEach(function (x) {
      var onder = [x.datum ? kortDatum(x.datum) : '', x.door ? 'ingestuurd door ' + x.door : ''].filter(Boolean).join(' · ');
      var blok = maak('div', { class: 'ov-schema' },
        maak('p', { class: 'ov-schema-kop' }, maak('b', null, x.titel, alles ? teamLabel(x.team) : null), onder ? maak('small', { tekst: onder }) : null));
      blok.append(maak('button', { type: 'button', class: 'knop smal licht', tekst: 'Weghalen',
        onclick: function () {
          if (!window.confirm('De wedstrijd ' + x.titel + ' weghalen voor team ' + x.team + '? De spelers zien hem dan niet meer.')) return;
          vraag({ soort: 'wedstrijd-weg', id: x.id, team: x.team }).then(function (a) {
            if (a.beheer) ov.beheer = a.beheer;
            wdGehaald = 0;
            haalWedstrijden();
            tekenOv();
            meld('Wedstrijd weggehaald');
          }).catch(function (f) { meld('Niet gelukt. ' + foutTekst(f)); });
        } }));
      vak.append(blok);
    });
    if (!ov.beheer.wedstrijden.length) vak.append(maak('p', { class: 'klein', tekst: 'Er staat nog geen wedstrijd in de opslag.' }));
    if (BH.wedstrijdNoot) vak.append(maak('p', { class: 'klein', tekst: BH.wedstrijdNoot }));

    if (!alles) {
      if (BH.alleenAlles) vak.append(maak('p', { class: 'klein', tekst: BH.alleenAlles }));
      return;
    }

    // Vaste trainingen: de dagen die de kalender licht kleurt.
    if (ov.vastKan) {
      var vaste = ov.vast || B.agenda.vast || [];
      vak.append(maak('h3', { class: 'dagkop', tekst: 'Vaste trainingen' }));
      if (vaste.length) {
        var vasteLijst = maak('ul', { class: 'bh-opslag' });
        vaste.forEach(function (v) {
          vasteLijst.append(maak('li', null, maak('b', { tekst: v.dag + ' ' + v.tijd }),
            maak('span', { tekst: v.naam + (v.team ? ' · team ' + v.team : '') })));
        });
        vak.append(vasteLijst);
      } else {
        vak.append(maak('p', { class: 'klein', tekst: 'Er zijn geen vaste trainingen ingesteld.' }));
      }
      if (vaste.length && BH.vastNoot) vak.append(maak('p', { class: 'klein', tekst: BH.vastNoot }));
      vak.append(maak('button', { type: 'button', class: 'knop smal licht', tekst: 'Wijzigen',
        onclick: function () {
          bhOpen({ soort: 'vast', lijst: vaste.map(function (v) { return { dag: v.dag, tijd: v.tijd || '', naam: v.naam || '', team: v.team || '' }; }) });
        } }));
    }

    // Begeleiders en codes: de codes worden pas opgehaald als iemand dit opent.
    vak.append(maak('h3', { class: 'dagkop', tekst: 'Begeleiders en codes' }));
    if (BH.toegangNoot) vak.append(maak('p', { class: 'klein', tekst: BH.toegangNoot }));
    vak.append(maak('button', { type: 'button', class: 'knop smal licht', tekst: 'Openen', onclick: function () { tgLijst(null); } }));

    // Voedingsgids: per dag de momenten en de tekstvakken
    var takken = alleTakken();
    var tak = takken.filter(function (t) { return t.id === bhTak; })[0] || takken[0];
    bhTak = tak.id;
    vak.append(maak('h3', { class: 'dagkop', tekst: 'Voedingsgids' }));
    var dagen = maak('div', { class: 'teamkeus bh-dagen', role: 'group', 'aria-label': 'Welke dag' });
    takken.forEach(function (t) {
      dagen.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(t === tak), tekst: t.naam,
        onclick: function () { bhTak = t.id; tekenOv(); } }));
    });
    vak.append(dagen);
    tak.stappen.forEach(function (stap) {
      var anders = ['als', 'dan', 'waarom'].some(function (v) { return !!aangepast(tak.id, stap.id, v); });
      vak.append(maak('button', { type: 'button', class: 'ov-wie',
        onclick: function () {
          bhOpen({ soort: 'stap', tak: tak, stap: stap, als: stapTekst(tak.id, stap, 'als'), dan: stapTekst(tak.id, stap, 'dan'),
            waarom: stapTekst(tak.id, stap, 'waarom') || '' });
        } },
        maak('span', { class: 'pn' }, stap.wanneer, maak('span', { class: 'pp', tekst: anders ? 'aangepast' : 'de tekst uit de app' })),
        maak('span', { class: 'ov-wijzig', tekst: 'Wijzigen' })));
    });
    tekstvakken(tak.id).forEach(function (t) {
      vak.append(maak('button', { type: 'button', class: 'ov-wie',
        onclick: function () { bhOpen({ soort: 'vak', id: t.id, bestond: true, plek: t.plek, titel: t.titel || '', tekst: t.tekst }); } },
        maak('span', { class: 'pn' }, t.titel || t.tekst.slice(0, 40),
          maak('span', { class: 'pp', tekst: 'tekstvak · ' + (t.plek === 'alle' ? 'bij alle dagen' : 'alleen bij deze dag') })),
        maak('span', { class: 'ov-wijzig', tekst: 'Wijzigen' })));
    });
    vak.append(maak('button', { type: 'button', class: 'link ov-nieuw', tekst: 'Tekstvak toevoegen',
      onclick: function () {
        var id = 'vak-' + (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/g, '');
        bhOpen({ soort: 'vak', id: id, bestond: false, plek: tak.id, titel: '', tekst: '' });
      } }));

    // Opslag: hoeveel er staat, en opruimen
    if (ov.beheer.opslag) {
      vak.append(maak('h3', { class: 'dagkop', tekst: 'Opslag' }));
      var lijst = maak('ul', { class: 'bh-opslag' });
      ov.beheer.opslag.forEach(function (o) {
        lijst.append(maak('li', null, maak('b', { tekst: o.blad }),
          maak('span', { tekst: bhMeervoud(o.rijen, 'rij', 'rijen') + (o.oudste ? ' · oudste ' + kortDatum(o.oudste) + ' ' + o.oudste.slice(0, 4) : '') })));
      });
      vak.append(lijst);
      vak.append(maak('button', { type: 'button', class: 'knop smal licht', tekst: 'Opruimen',
        onclick: function () {
          bhOpen({ soort: 'ruim', voor: iso(plus(new Date(), -365)), wat: { agenda: true, logboek: true, testen: false }, geteld: null });
        } }));
    }
  }

  // Een tekstvak met meer regels dat bijhoudt wat er staat.
  function bhTekst(id, label, doel, sleutel, max, rijen) {
    var e = maak('textarea', { id: id, rows: rijen, maxlength: max });
    e.value = doel[sleutel] || '';
    e.addEventListener('input', function () { doel[sleutel] = e.value; });
    return [maak('label', { class: 'veld', for: id, tekst: label }), e];
  }

  function tekenBhForm() {
    var w = bhForm, vak = $('#ov-uit');
    var BH = B.beheer || {};
    $('#ov-team').hidden = true;
    $('#ov-weergave').hidden = true;
    $('#ov-noot').textContent = '';
    $('#ov-stand').textContent = '';
    vak.textContent = '';
    var form = maak('form', { class: 'sm', novalidate: true });
    // Vanuit een formulier voor één begeleider of één code gaat 'terug' naar die lijst.
    var onderToegang = w.soort === 'tgcode' || w.soort === 'tgwie';
    form.append(maak('button', { type: 'button', class: 'link sm-terug',
      tekst: onderToegang ? '‹ Terug naar begeleiders en codes' : w.soort === 'naam' ? '‹ Terug naar de spelers' : '‹ Terug naar beheer',
      onclick: onderToegang ? function () { tgLijst(w.data); } : bhSluit }));
    function fout() { return maak('p', { class: 'wie-fout', role: 'alert', hidden: !w.fout, tekst: w.fout }); }
    function opslaan(tekst) { return maak('button', { type: 'submit', class: 'knop vol', disabled: w.bezig, tekst: w.bezig ? 'Even opslaan…' : tekst || 'Opslaan' }); }
    function voegToe(paar) { form.append(paar[0], paar[1]); }

    if (w.soort === 'stap') {
      var heeftDoel = String(w.stap.dan || '').indexOf('{doel}') >= 0;
      form.append(maak('h3', { class: 'sm-titel', tekst: w.tak.naam + ' · ' + w.stap.wanneer }));
      voegToe(bhTekst('bh-als', 'Als', w, 'als', 500, 2));
      voegToe(bhTekst('bh-dan', 'Dan', w, 'dan', 500, 4));
      if (heeftDoel && BH.doelHulp) form.append(maak('p', { class: 'hulp', tekst: BH.doelHulp }));
      voegToe(bhTekst('bh-waarom', 'Waarom?', w, 'waarom', 500, 6));
      if (BH.stapLet) form.append(maak('p', { class: 'klein', tekst: BH.stapLet }));
      form.append(fout(), opslaan());
      if (['als', 'dan', 'waarom'].some(function (v) { return !!aangepast(w.tak.id, w.stap.id, v); })) {
        form.append(maak('button', { type: 'button', class: 'knop tekst vol', disabled: w.bezig, tekst: 'Terug naar de tekst uit de app',
          onclick: function () {
            if (window.confirm('De eigen tekst bij dit moment weghalen? Dan staat de tekst uit de app er weer.')) bewaarStap(true);
          } }));
      }
      form.addEventListener('submit', function (ev) { ev.preventDefault(); bewaarStap(false); });
    } else if (w.soort === 'vak') {
      form.append(maak('h3', { class: 'sm-titel', tekst: w.bestond ? 'Tekstvak wijzigen' : 'Tekstvak toevoegen' }));
      var titel = maak('input', { type: 'text', id: 'bh-titel', maxlength: 60, autocomplete: 'off', value: w.titel });
      titel.addEventListener('input', function () { w.titel = titel.value; });
      form.append(maak('label', { class: 'veld', for: 'bh-titel', tekst: 'Titel (mag leeg blijven)' }), titel);
      voegToe(bhTekst('bh-tekst', 'Tekst', w, 'tekst', 600, 6));
      form.append(maak('p', { class: 'veld', id: 'bh-plek-label', tekst: 'Bij welke dag' }));
      var plekken = maak('div', { class: 'teamkeus', role: 'group', 'aria-labelledby': 'bh-plek-label' });
      [{ id: 'alle', naam: 'Alle dagen' }].concat(alleTakken()).forEach(function (t) {
        plekken.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(w.plek === t.id), tekst: t.naam,
          onclick: function () { w.plek = t.id; tekenBhForm(); } }));
      });
      form.append(plekken);
      if (BH.vakLet) form.append(maak('p', { class: 'klein', tekst: BH.vakLet }));
      form.append(fout(), opslaan());
      if (w.bestond) {
        form.append(maak('button', { type: 'button', class: 'knop tekst vol', disabled: w.bezig, tekst: 'Tekstvak weghalen',
          onclick: function () { if (window.confirm('Dit tekstvak weghalen?')) bewaarVak(true); } }));
      }
      form.addEventListener('submit', function (ev) { ev.preventDefault(); bewaarVak(false); });
    } else if (w.soort === 'vast') {
      form.append(maak('h3', { class: 'sm-titel', tekst: 'Vaste trainingen' }));
      w.lijst.forEach(function (v, i) {
        var nr = i + 1;
        var blok = maak('div', { class: 'sm-dag bh-vast' });
        var dagen = maak('div', { class: 'teamkeus bh-week', role: 'group', 'aria-label': 'Dag van training ' + nr });
        DAGEN.forEach(function (d) {
          dagen.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(v.dag === d), tekst: d,
            onclick: function () { v.dag = d; tekenBhForm(); } }));
        });
        var tijd = maak('input', { type: 'time', id: 'bh-vt-' + i, value: v.tijd });
        tijd.addEventListener('change', function () { v.tijd = tijd.value; });
        var wat = maak('input', { type: 'text', id: 'bh-vn-' + i, maxlength: 30, autocomplete: 'off', value: v.naam });
        wat.addEventListener('input', function () { v.naam = wat.value; });
        var teams = maak('div', { class: 'teamkeus', role: 'group', 'aria-label': 'Team van training ' + nr });
        [['', 'Beide teams'], ['1', 'Team 1'], ['2', 'Team 2']].forEach(function (k) {
          teams.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(v.team === k[0]), tekst: k[1],
            onclick: function () { v.team = k[0]; tekenBhForm(); } }));
        });
        blok.append(dagen,
          maak('label', { class: 'veld', for: 'bh-vt-' + i, tekst: 'Begint om' }), tijd,
          maak('label', { class: 'veld', for: 'bh-vn-' + i, tekst: 'Wat' }), wat,
          teams,
          maak('button', { type: 'button', class: 'link sm-weg', tekst: 'Weghalen',
            onclick: function () { w.lijst.splice(i, 1); tekenBhForm(); } }));
        form.append(blok);
      });
      if (!w.lijst.length) form.append(maak('p', { class: 'klein', tekst: 'Er staan geen vaste trainingen.' }));
      if (w.lijst.length < 14) {
        form.append(maak('button', { type: 'button', class: 'link sm-erbij', tekst: '+ Training',
          onclick: function () { w.lijst.push({ dag: '', tijd: '20:30', naam: 'Teamtraining', team: '' }); tekenBhForm(); } }));
      }
      if (BH.vastLet) form.append(maak('p', { class: 'klein', tekst: BH.vastLet }));
      form.append(fout(), opslaan());
      form.addEventListener('submit', function (ev) { ev.preventDefault(); bewaarVast(); });
    } else if (w.soort === 'naam') {
      form.append(maak('h3', { class: 'sm-titel', tekst: 'Naam herstellen' }));
      form.append(maak('p', { class: 'klein' }, 'Staat nu als ', maak('b', { tekst: w.van }), '.'));
      // De namen die er al staan als voorstel: kiezen is samenvoegen.
      var namenLijst = maak('datalist', { id: 'bh-namen' });
      nmAnderen(w.van).forEach(function (n) { namenLijst.append(maak('option', { value: n })); });
      var goed = maak('input', { type: 'text', id: 'bh-naar', maxlength: 30, autocomplete: 'off', list: 'bh-namen', value: w.naar });
      goed.addEventListener('input', function () {
        w.naar = goed.value;
        if (!w.geteld) return;
        // Een andere naam: wat er geteld is klopt niet meer.
        w.geteld = null;
        tekenBhForm();
        var veld = $('#bh-naar');
        veld.focus();
        veld.setSelectionRange(veld.value.length, veld.value.length);
      });
      form.append(maak('label', { class: 'veld', for: 'bh-naar', tekst: 'Goede naam' }), goed, namenLijst);
      if (BH.naamHulp) form.append(maak('p', { class: 'hulp', tekst: BH.naamHulp }));
      if (BH.naamLet) form.append(maak('p', { class: 'klein', tekst: BH.naamLet }));
      form.append(fout());
      if (w.geteld) {
        var nm = w.geteld, naarNaam = nettoNaam(w.naar || '');
        var mee = [];
        if (nm.logboek) mee.push(bhMeervoud(nm.logboek, 'logregel', 'logregels'));
        if (nm.testen) mee.push(bhMeervoud(nm.testen, 'testuitslag', 'testuitslagen'));
        if (nm.reacties) mee.push(bhMeervoud(nm.reacties, 'aanmelding', 'aanmeldingen'));
        if (nm.agenda) mee.push(bhMeervoud(nm.agenda, 'voorgesteld moment', 'voorgestelde momenten'));
        if (nm.schema) mee.push('een eigen schema');
        var iets = mee.length > 0 || nm.schemaWeg > 0;
        var zinnen = [mee.length ? 'Dit komt onder ' + naarNaam + ': ' + mee.join(', ') + '.' : iets ? '' : 'Onder ' + w.van + ' staat niets om over te zetten.'];
        if (iets && nm.bestaat) zinnen.push(naarNaam + ' staat er al: de twee worden één speler. Dat is niet terug te draaien.');
        if (nm.dubbel) zinnen.push('Bij ' + bhMeervoud(nm.dubbel, 'moment', 'momenten') + ' staan ze allebei: de laatste aanmelding blijft.');
        if (nm.schemaWeg) zinnen.push('Beide hebben een eigen schema: dat van ' + naarNaam + ' blijft, dat van ' + w.van + ' vervalt.');
        form.append(maak('p', { class: 'bh-tel', role: 'status', tekst: zinnen.filter(Boolean).join(' ') }));
        if (iets) {
          form.append(maak('button', { type: 'button', class: 'knop vol', disabled: w.bezig,
            tekst: w.bezig ? 'Even opslaan…' : nm.bestaat ? 'Nu samenvoegen' : 'Nu wijzigen',
            onclick: function () {
              if (!nm.bestaat || window.confirm(w.van + ' en ' + naarNaam + ' samenvoegen tot één speler? Dit kan niet ongedaan worden gemaakt.')) bewaarNaam(true);
            } }));
        }
      } else {
        form.append(opslaan('Tel wat er meegaat'));
      }
      form.addEventListener('submit', function (ev) { ev.preventDefault(); if (!w.geteld) bewaarNaam(false); });
    } else if (w.soort === 'toegang') {
      form.append(maak('h3', { class: 'sm-titel', tekst: 'Begeleiders en codes' }));
      form.append(fout());
      if (!w.data) {
        if (!w.fout) form.append(maak('p', { class: 'klein', role: 'status', tekst: 'De codes worden opgehaald.' }));
      } else {
        form.append(maak('h3', { class: 'dagkop', tekst: 'Begeleiders met een eigen code' }));
        w.data.begeleiders.forEach(function (p) {
          var onder = [p.rol, p.team ? 'team ' + p.team : 'beide teams', p.code ? '' : 'nog geen code', p.zelf ? 'dit ben jij' : ''].filter(Boolean).join(' · ');
          form.append(maak('button', { type: 'button', class: 'ov-wie', onclick: function () { tgWie(p); } },
            maak('span', { class: 'pn' }, p.naam || 'Zonder naam', maak('span', { class: 'pp', tekst: onder })),
            maak('span', { class: 'ov-wijzig', tekst: 'Wijzigen' })));
        });
        if (!w.data.begeleiders.length) form.append(maak('p', { class: 'klein', tekst: 'Nog niemand heeft een eigen code.' }));
        form.append(maak('button', { type: 'button', class: 'link ov-nieuw', tekst: 'Begeleider toevoegen', onclick: function () { tgWie(null); } }));
        form.append(maak('h3', { class: 'dagkop', tekst: 'Codes' }));
        w.data.codes.forEach(function (c) {
          if (!TGCODES[c.id]) return;
          form.append(maak('button', { type: 'button', class: 'ov-wie',
            onclick: function () { bhOpen({ soort: 'tgcode', data: w.data, welke: c.id, was: c.waarde, waarde: c.waarde }); } },
            maak('span', { class: 'pn' }, TGCODES[c.id].kop, maak('span', { class: 'pp' + (c.waarde ? ' bh-code' : ''), tekst: c.waarde || 'niet in gebruik' })),
            maak('span', { class: 'ov-wijzig', tekst: 'Wijzigen' })));
        });
      }
      form.addEventListener('submit', function (ev) { ev.preventDefault(); });
    } else if (w.soort === 'tgcode') {
      var soortCode = TGCODES[w.welke];
      form.append(maak('h3', { class: 'sm-titel', tekst: soortCode.kop }));
      var code = maak('input', { type: 'text', id: 'bh-code', maxlength: 40, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: w.waarde });
      code.addEventListener('input', function () { w.waarde = code.value; });
      form.append(maak('label', { class: 'veld', for: 'bh-code', tekst: 'Code' }), code);
      var codeLet = soortCode.team ? BH.teamcodeLet : BH.gedeeldLet;
      if (codeLet) form.append(maak('p', { class: 'klein', tekst: codeLet }));
      if (w.welke === 'begeleider' && BH.algemeenLet) form.append(maak('p', { class: 'klein', tekst: BH.algemeenLet }));
      form.append(fout(), opslaan());
      form.addEventListener('submit', function (ev) { ev.preventDefault(); bewaarTgCode(); });
    } else if (w.soort === 'tgwie') {
      form.append(maak('h3', { class: 'sm-titel', tekst: w.rij ? 'Begeleider wijzigen' : 'Begeleider toevoegen' }));
      var wieNaam = maak('input', { type: 'text', id: 'bh-wie', maxlength: 30, autocomplete: 'off', value: w.naam });
      wieNaam.addEventListener('input', function () { w.naam = wieNaam.value; });
      form.append(maak('label', { class: 'veld', for: 'bh-wie', tekst: 'Naam' }), wieNaam);
      var wieRol = maak('input', { type: 'text', id: 'bh-rol', maxlength: 30, autocomplete: 'off', placeholder: 'bijvoorbeeld fysio', value: w.rol });
      wieRol.addEventListener('input', function () { w.rol = wieRol.value; });
      form.append(maak('label', { class: 'veld', for: 'bh-rol', tekst: 'Rol (mag leeg blijven)' }), wieRol);
      form.append(maak('p', { class: 'veld', id: 'bh-wieteam-label', tekst: 'Welk team' }));
      var wieTeams = maak('div', { class: 'teamkeus', role: 'group', 'aria-labelledby': 'bh-wieteam-label' });
      [['1', 'Team 1'], ['2', 'Team 2'], ['', 'Beide teams']].forEach(function (k) {
        wieTeams.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(w.team === k[0]), tekst: k[1],
          onclick: function () { w.team = k[0]; tekenBhForm(); } }));
      });
      form.append(wieTeams);
      var wieCode = maak('input', { type: 'text', id: 'bh-wiecode', maxlength: 40, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
        'aria-describedby': 'bh-wiecode-hulp', value: w.waarde });
      wieCode.addEventListener('input', function () { w.waarde = wieCode.value; });
      form.append(maak('label', { class: 'veld', for: 'bh-wiecode', tekst: w.heeftCode ? 'Nieuwe code (leeg = de code blijft)' : 'Eigen code' }), wieCode);
      form.append(maak('p', { class: 'hulp', id: 'bh-wiecode-hulp', tekst: BH.wieCode || '' }));
      if (BH.wieLet) form.append(maak('p', { class: 'klein', tekst: BH.wieLet }));
      form.append(fout(), opslaan());
      if (w.rij && !w.zelf) {
        form.append(maak('button', { type: 'button', class: 'knop tekst vol', disabled: w.bezig, tekst: 'Begeleider weghalen',
          onclick: function () {
            if (window.confirm((w.was || 'Deze begeleider') + ' weghalen? Die code werkt daarna niet meer.')) bewaarTgWie(true);
          } }));
      }
      form.addEventListener('submit', function (ev) { ev.preventDefault(); bewaarTgWie(false); });
    } else {
      form.append(maak('h3', { class: 'sm-titel', tekst: 'Opruimen' }));
      // Wat korter dan dertig dagen geleden is, neemt de opslag niet aan (zie OPRUIMEN_VANAF in Code.gs).
      var datum = maak('input', { type: 'date', id: 'bh-voor', max: iso(plus(new Date(), -30)), value: w.voor });
      datum.addEventListener('change', function () { w.voor = datum.value; w.geteld = null; tekenBhForm(); });
      form.append(maak('label', { class: 'veld', for: 'bh-voor', tekst: 'Alles van voor' }), datum);
      [['agenda', 'Agenda: momenten en aanmeldingen'], ['logboek', 'Logboek'], ['testen', 'Testen']].forEach(function (k) {
        var vink = maak('input', { type: 'checkbox' });
        vink.checked = !!w.wat[k[0]];
        vink.addEventListener('change', function () { w.wat[k[0]] = vink.checked; w.geteld = null; tekenBhForm(); });
        form.append(maak('label', { class: 'vink' }, vink, k[1]));
      });
      if (BH.ruimLet) form.append(maak('p', { class: 'klein', tekst: BH.ruimLet }));
      form.append(fout());
      if (w.geteld) {
        var g = w.geteld, totaal = g.agenda + g.reacties + g.logboek + g.testen;
        var delen = [];
        if (w.wat.agenda) delen.push(bhMeervoud(g.agenda, 'moment', 'momenten') + ' met ' + bhMeervoud(g.reacties, 'aanmelding', 'aanmeldingen'));
        if (w.wat.logboek) delen.push(bhMeervoud(g.logboek, 'logregel', 'logregels'));
        if (w.wat.testen) delen.push(bhMeervoud(g.testen, 'testuitslag', 'testuitslagen'));
        form.append(maak('p', { class: 'bh-tel', role: 'status', tekst: totaal ? 'Dit gaat weg: ' + delen.join(', ') + '.' : 'Er is niets van voor die datum.' }));
        if (totaal) {
          form.append(maak('button', { type: 'button', class: 'knop vol', disabled: w.bezig, tekst: w.bezig ? 'Even opruimen…' : 'Nu weghalen',
            onclick: function () {
              if (window.confirm('Weghalen wat ouder is dan ' + kortDatum(w.voor) + ' ' + w.voor.slice(0, 4) + '? Dit kan niet ongedaan worden gemaakt.')) ruimOp(true);
            } }));
        }
      } else {
        form.append(opslaan('Tel wat er weggaat'));
      }
      form.addEventListener('submit', function (ev) { ev.preventDefault(); if (!w.geteld) ruimOp(false); });
    }
    vak.append(form);
  }

  function bhFout(tekst) {
    bhForm.bezig = false;
    bhForm.fout = tekst;
    tekenBhForm();
  }
  function bhBezig() {
    bhForm.bezig = true;
    bhForm.fout = '';
    tekenBhForm();
  }

  // ---------- Beheer: de vaste trainingen van de week ----------

  function bewaarVast() {
    var w = bhForm, lijst = [];
    for (var i = 0; i < w.lijst.length; i++) {
      var v = w.lijst[i];
      if (!v.dag) { bhFout('Kies bij elke training een dag.'); return; }
      if (!/^\d{2}:\d{2}$/.test(v.tijd)) { bhFout('Vul bij elke training een tijd in.'); return; }
      lijst.push({ dag: v.dag, tijd: v.tijd, naam: String(v.naam || '').trim(), team: v.team || '' });
    }
    if (!lijst.length && !window.confirm('Alle vaste trainingen weghalen? De kalender kleurt dan geen dagen meer.')) return;
    bhBezig();
    vraag({ soort: 'vast-zet', vast: lijst }).then(function (a) {
      // Het antwoord is de agenda met de nieuwe vaste trainingen: de kalender gaat meteen mee.
      var stand = onthoud(a);
      ov.vast = stand.vast;
      tekenAlles(stand);
      if (bhForm !== w) return;
      bhForm = null;
      tekenOv();
      meld('Opgeslagen');
    }).catch(function (f) {
      if (bhForm === w) bhFout(f && f.fout === 'invoer' ? (B.beheer || {}).oud || foutTekst(f) : foutTekst(f));
    });
  }

  // ---------- De naam van een speler herstellen ----------
  //
  // Vanuit de lijst met spelers. Spelers worden aan hun naam herkend: een tikfout geeft een
  // tweede speler. De begeleider zet alles van de ene naam onder de andere; de opslag onthoudt
  // de oude naam, zodat de telefoon van de speler de goede overneemt (zie vraag hierboven).

  // De andere spelers die deze begeleider ziet, op alfabet.
  function nmAnderen(van) {
    var gezien = {}, uit = [];
    Object.keys(ov.regels).concat(Object.keys(ov.testen), ov.spelers.map(function (x) { return x.naam; })).forEach(function (n) {
      if (n === van || gezien[n] === true) return;
      gezien[n] = true;
      uit.push(n);
    });
    return uit.sort(function (x, y) { return x.localeCompare(y, 'nl'); });
  }

  // echt = false: alleen tellen wat er meegaat.
  function bewaarNaam(echt) {
    var w = bhForm, naar = nettoNaam(w.naar || '');
    if (!naar || naar in {}) { bhFout('Vul de goede naam in.'); return; }
    if (naar === w.van) { bhFout('Dat is de naam die er al staat.'); return; }
    if (naar.toLowerCase() === 'hele team') { bhFout('Die naam kan niet.'); return; }
    bhBezig();
    vraag({ soort: 'speler-naam', van: w.van, naar: naar, echt: echt }).then(function (a) {
      if (bhForm !== w) return;
      if (!echt) {
        w.bezig = false;
        w.geteld = a.hernoemd || {};
        tekenBhForm();
        return;
      }
      // Het overzicht komt uit dezelfde rijen: opnieuw ophalen, met de speler open onder zijn goede naam.
      bhForm = null;
      delete ovOpen[w.van];
      ovOpen[naar] = true;
      meld('Naam hersteld');
      tekenOverzicht();
    }).catch(function (f) {
      // Een script van voor december 2026 kent deze vraag niet.
      if (bhForm === w) bhFout(f && f.fout === 'invoer' ? (B.beheer || {}).oud || foutTekst(f) : foutTekst(f));
    });
  }

  // ---------- Beheer: begeleiders en codes ----------
  //
  // Voor wie beide teams begeleidt. De lijst komt pas uit de opslag als iemand hem opent en
  // staat alleen in het geheugen van dit scherm, niet op het toestel. De eigen code van een
  // begeleider komt nooit terug uit de opslag: je kunt alleen een nieuwe geven.

  var TGCODES = {
    team1: { kop: 'Teamcode team 1', team: '1' },
    team2: { kop: 'Teamcode team 2', team: '2' },
    begeleider: { kop: 'Begeleiderscode voor beide teams' },
    begeleider1: { kop: 'Begeleiderscode team 1' },
    begeleider2: { kop: 'Begeleiderscode team 2' }
  };

  // De lijst tonen; zonder gegevens (de eerste keer, of als de lijst niet meer klopt) eerst ophalen.
  function tgLijst(data) {
    var w = { soort: 'toegang', data: data || null };
    bhOpen(w);
    if (w.data) return;
    vraag({ soort: 'toegang' }).then(function (a) {
      if (bhForm !== w) return;
      w.data = a.toegang || { codes: [], begeleiders: [] };
      tekenBhForm();
    }).catch(function (f) {
      // Een script van voor december 2026 kent deze vraag niet.
      if (bhForm === w) bhFout(f && f.fout === 'invoer' ? (B.beheer || {}).oud || foutTekst(f) : foutTekst(f));
    });
  }

  // p = de begeleider uit de lijst, of null voor een nieuwe. Bij een nieuwe is er nog geen
  // team gekozen: 'beide teams' geeft ook het beheer en hoort geen voorkeuze te zijn.
  function tgWie(p) {
    var data = bhForm.data;
    bhOpen(p ? { soort: 'tgwie', data: data, rij: p.rij, was: p.naam, naam: p.naam, rol: p.rol, team: p.team, waarde: '', heeftCode: p.code, zelf: p.zelf }
      : { soort: 'tgwie', data: data, rij: 0, was: '', naam: '', rol: '', team: null, waarde: '', heeftCode: false, zelf: false });
  }

  // Dezelfde regels als codeVan in koppeling/Code.gs.
  function tgCodeMis(s, min) {
    return s.length < min || s.length > 40 || /^[=+\-@]/.test(s) || /[\u0000-\u001f\u007f]/.test(s);
  }
  function tgCodeFout(min) { return ((B.beheer || {}).codeFout || 'Die code kan niet.').replace('{min}', min); }

  function tgFout(f) {
    var BH = B.beheer || {}, soort = f && f.fout;
    return soort === 'dubbel' ? BH.dubbelFout || 'Die code is al in gebruik.'
      : soort === 'zelf' ? BH.zelfFout || 'Dit kan niet.'
      : soort === 'veranderd' ? BH.veranderdFout || 'De lijst is intussen veranderd.'
      : foutTekst(f);
  }

  function tgKlaar(w, a, tekst) {
    // Wie zijn eigen teamcode of begeleiderscode wijzigde, gaat verder met de nieuwe.
    if (ik && (a.code || a.bcode)) {
      if (a.code) ik.code = a.code;
      if (a.bcode) ik.bcode = a.bcode;
      bewaar(WSLEUTEL, ik);
    }
    if (bhForm !== w) return;
    tgLijst(a.toegang || null);
    meld(tekst);
  }
  function tgMislukt(w, f) {
    if (bhForm !== w) return;
    // De lijst klopt niet meer: 'terug' haalt hem opnieuw op.
    if (f && f.fout === 'veranderd') w.data = null;
    bhFout(tgFout(f));
  }

  function bewaarTgCode() {
    var w = bhForm, soortCode = TGCODES[w.welke];
    var waarde = String(w.waarde || '').trim(), min = soortCode.team ? 4 : 6;
    if (waarde === w.was) { tgLijst(w.data); return; }
    if (!waarde && soortCode.team) { bhFout('Vul een code in.'); return; }
    if (waarde && tgCodeMis(waarde, min)) { bhFout(tgCodeFout(min)); return; }
    // Een code die al in gebruik is: eerst vragen, want anderen moeten daarna de nieuwe invullen.
    var vraagTekst = soortCode.team ? 'De teamcode van team ' + soortCode.team + ' wijzigen? Alle spelers van dat team moeten daarna de nieuwe code invullen.'
      : waarde ? soortCode.kop + ' wijzigen? Wie de oude code gebruikt, moet daarna de nieuwe invullen.'
      : soortCode.kop + ' uitzetten? Wie deze code gebruikt, kan daarna niet meer bij het overzicht.';
    if (w.was && !window.confirm(vraagTekst)) return;
    bhBezig();
    vraag({ soort: 'toegang-zet', wat: 'code', welke: w.welke, waarde: waarde })
      .then(function (a) { tgKlaar(w, a, waarde ? 'Code opgeslagen' : 'Code uitgezet'); })
      .catch(function (f) { tgMislukt(w, f); });
  }

  function bewaarTgWie(weg) {
    var w = bhForm;
    // De naam van de begeleider gaat mee als 'wie': 'naam' is in elk bericht de afzender.
    var bericht = { soort: 'toegang-zet', wat: weg ? 'begeleider-weg' : 'begeleider', was: w.was };
    if (w.rij) bericht.rij = w.rij;
    if (!weg) {
      var naam = nettoNaam(w.naam || ''), waarde = String(w.waarde || '').trim();
      if (!naam) { bhFout('Vul een naam in.'); return; }
      if (w.team == null) { bhFout('Kies een team.'); return; }
      if (!waarde && !w.heeftCode) { bhFout('Vul een code in.'); return; }
      if (waarde && tgCodeMis(waarde, 6)) { bhFout(tgCodeFout(6)); return; }
      bericht.wie = naam;
      bericht.rol = String(w.rol || '').trim();
      bericht.team = w.team;
      bericht.waarde = waarde;
    }
    bhBezig();
    vraag(bericht)
      .then(function (a) { tgKlaar(w, a, weg ? 'Begeleider weggehaald' : w.rij ? 'Opgeslagen' : 'Begeleider toegevoegd'); })
      .catch(function (f) { tgMislukt(w, f); });
  }

  // De drie teksten van een moment: alleen wat anders is dan de tekst uit de app wordt bewaard.
  function bewaarStap(weg) {
    var w = bhForm, BH = B.beheer || {};
    var velden = ['als', 'dan', 'waarom'], werk = [];
    for (var i = 0; i < velden.length; i++) {
      var v = velden[i];
      var nieuw = weg ? '' : String(w[v] || '').replace(/\s+/g, ' ').trim();
      var uitApp = String(w.stap[v] || '');
      if (!weg && v !== 'waarom' && !nieuw) { bhFout('Vul bij ‘' + v + '’ een tekst in.'); return; }
      if (!weg && v === 'dan' && uitApp.indexOf('{doel}') >= 0 && nieuw.indexOf('{doel}') < 0) { bhFout(BH.doelFout || 'Laat {doel} staan.'); return; }
      // Gelijk aan de tekst uit de app (of leeg): dan hoeft er niets eigens te staan.
      var bewaar_ = nieuw === uitApp ? '' : nieuw;
      if (bewaar_ !== aangepast(w.tak.id, w.stap.id, v)) werk.push({ id: 'stap/' + w.tak.id + '/' + w.stap.id + '/' + v, tekst: bewaar_ });
    }
    if (!werk.length) { bhSluit(); return; }
    bhBezig();
    var laatste = null;
    werk.reduce(function (keten, t) {
      return keten.then(function () { return vraag({ soort: 'tekst-zet', tekstsoort: 'stap', id: t.id, tekst: t.tekst }); })
        .then(function (a) { laatste = a; });
    }, Promise.resolve()).then(function () {
      if (bhForm !== w) return;
      bhForm = null;
      if (laatste) zetTeksten(laatste.teksten);
      tekenOv();
      meld(weg ? 'De tekst uit de app staat er weer' : 'Opgeslagen');
    }).catch(function (f) {
      // Een deel kan al bewaard zijn: de laatste stand ophalen, zodat het scherm klopt.
      if (laatste) zetTeksten(laatste.teksten);
      if (bhForm === w) bhFout(foutTekst(f));
    });
  }

  function bewaarVak(weg) {
    var w = bhForm;
    var tekst = weg ? '' : String(w.tekst || '').trim();
    if (!weg && !tekst) { bhFout('Typ een tekst.'); return; }
    bhBezig();
    vraag({ soort: 'tekst-zet', tekstsoort: 'vak', id: w.id, plek: w.plek, titel: String(w.titel || '').trim(), tekst: tekst }).then(function (a) {
      if (bhForm !== w) return;
      bhForm = null;
      if (w.plek !== 'alle') bhTak = w.plek;
      zetTeksten(a.teksten);
      tekenOv();
      meld(weg ? 'Tekstvak weggehaald' : 'Opgeslagen');
    }).catch(function (f) { if (bhForm === w) bhFout(foutTekst(f)); });
  }

  // echt = false: alleen tellen wat er weg zou gaan.
  function ruimOp(echt) {
    var w = bhForm;
    var wat = Object.keys(w.wat).filter(function (k) { return w.wat[k]; });
    if (!w.voor) { bhFout('Kies een datum.'); return; }
    if (!wat.length) { bhFout('Vink aan wat er opgeruimd moet worden.'); return; }
    bhBezig();
    vraag({ soort: 'opruimen', voor: w.voor, wat: wat, echt: echt }).then(function (a) {
      if (bhForm !== w) return;
      if (a.beheer) ov.beheer = a.beheer;
      if (!echt) {
        w.bezig = false;
        w.geteld = a.opgeruimd || { agenda: 0, reacties: 0, logboek: 0, testen: 0 };
        tekenBhForm();
        return;
      }
      // Het overzicht van spelers en trainingen komt uit dezelfde rijen: opnieuw ophalen.
      bhForm = null;
      meld('Opgeruimd');
      tekenOverzicht();
    }).catch(function (f) {
      if (bhForm === w) bhFout(f && f.fout === 'invoer' ? 'Kies een datum van minstens dertig dagen geleden.' : foutTekst(f));
    });
  }

  // ---------- Het formulier ----------
  //
  // ovBewerk = { voor: 'team' of 'speler', speler, team ('1', '2' of bij een teamschema ook
  // 'beide'), nieuw, bestond, noot, tot, dagen: [{ id, naam, oefeningen: [{ id, naam,
  // dosering, opmerking }] }], terug, fout, bezig }. De velden schrijven wat er getypt wordt
  // meteen in ovBewerk, zodat opnieuw tekenen niets kwijtraakt.

  var smNr = 0;
  function smId() { return 'sm' + (smNr++); }
  function smOefening(o) { return { id: smId(), naam: (o && o.naam) || '', dosering: (o && o.dosering) || '', opmerking: (o && o.opmerking) || '' }; }
  function smDagen(dagen) {
    return dagen.map(function (d) { return { id: smId(), naam: d.naam, oefeningen: d.oefeningen.map(smOefening) }; });
  }
  function smTeams(w) { return w.team === 'beide' ? ['1', '2'] : [w.team]; }

  // voor = 'team': het schema van dat team, om te beginnen zoals het er nu staat.
  // voor = 'speler': een eigen schema, om te beginnen leeg; zonder naam vraagt het formulier
  // ook de naam en het team.
  function openSchemaMaker(voor, naam, team) {
    var vast = ov.bteam === '1' || ov.bteam === '2' ? ov.bteam : '';
    team = vast || team || ovTeam || '';
    var sch = voor === 'team' ? teamSchemaVan(team) : naam ? schemaVanSpeler(naam, team) : null;
    var dagen = sch && sch.regels.length ? smDagen(schemaDagen(sch))
      : voor === 'team' ? smDagen(appDagen())
      : [{ id: smId(), naam: 'Dag 1', oefeningen: [smOefening()] }];
    ovBewerk = { voor: voor, speler: naam || '', team: team, nieuw: voor === 'speler' && !naam, bestond: !!sch,
      noot: sch ? sch.noot || '' : '', tot: sch && !schemaVerlopen(sch) ? sch.tot || '' : '',
      dagen: dagen, terug: ovWeergave, fout: '', bezig: false };
    tekenOv();
    $('#k-overzicht').scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' });
  }

  function sluitSchemaMaker() {
    ovBewerk = null;
    tekenOv();
  }

  // Een tekstveld dat bijhoudt wat er staat.
  function smVeld(label, doel, sleutel, max, tip, klas) {
    var e = maak('input', { type: 'text', class: klas || null, maxlength: max, placeholder: tip || null, 'aria-label': label, autocomplete: 'off', value: doel[sleutel] || '' });
    e.addEventListener('input', function () { doel[sleutel] = e.value; });
    return e;
  }

  function tekenSchemaMaker() {
    var w = ovBewerk, vak = $('#ov-uit');
    var T2 = B.eigenSchema || {};
    var team = w.voor === 'team';
    $('#ov-team').hidden = true;
    $('#ov-weergave').hidden = true;
    $('#ov-noot').textContent = '';
    $('#ov-stand').textContent = '';
    vak.textContent = '';

    function opnieuw(focusOp) {
      tekenSchemaMaker();
      var e = focusOp ? $(focusOp) : null;
      if (e) { e.focus(); if (e.select && /^Dag \d+$/.test(e.value)) e.select(); }
    }

    var form = maak('form', { class: 'sm', novalidate: true });
    form.addEventListener('submit', function (ev) { ev.preventDefault(); bewaarSchema(false); });
    // Enter in een tekstveld gaat naar het volgende veld, niet naar opslaan.
    form.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' || !ev.target || ev.target.tagName !== 'INPUT' || ev.target.type !== 'text') return;
      ev.preventDefault();
      var velden = Array.prototype.slice.call(form.querySelectorAll('input[type="text"]'));
      var volgende = velden[velden.indexOf(ev.target) + 1];
      if (volgende) volgende.focus();
    });
    form.append(maak('button', { type: 'button', class: 'link sm-terug', tekst: '‹ Terug naar het overzicht', onclick: sluitSchemaMaker }));
    form.append(maak('h3', { class: 'sm-titel' }, team ? 'Teamschema' : w.nieuw ? 'Schema voor een speler' : 'Schema van ' + w.speler,
      (team ? ov.bteam !== 'beide' : !w.nieuw && ov.bteam === 'beide') && w.team ? teamLabel(w.team) : null));

    if (team && ov.bteam === 'beide') {
      var voorWie = maak('div', { class: 'teamkeus', role: 'group', 'aria-label': 'Voor welk team' });
      [['1', 'Team 1'], ['2', 'Team 2'], ['beide', 'Beide teams']].forEach(function (k) {
        voorWie.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(w.team === k[0]), tekst: k[1],
          onclick: function () {
            w.team = k[0];
            w.bestond = smTeams(w).some(function (t) { return !!teamSchemaVan(t); });
            opnieuw();
          } }));
      });
      form.append(voorWie);
    }
    if (w.nieuw) {
      var naamVeld = maak('input', { type: 'text', id: 'sm-speler', maxlength: 30, autocomplete: 'off', value: w.speler });
      naamVeld.addEventListener('input', function () { w.speler = naamVeld.value; });
      form.append(maak('label', { class: 'veld', for: 'sm-speler', tekst: 'Voornaam van de speler, zoals in de app' }), naamVeld);
      if (ov.bteam === 'beide') {
        var teams = maak('div', { class: 'teamkeus', role: 'group', 'aria-label': 'Team van de speler' });
        ['1', '2'].forEach(function (t) {
          teams.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(w.team === t), tekst: 'Team ' + t,
            onclick: function () { w.team = t; opnieuw(); } }));
        });
        form.append(teams);
      }
    }

    var noot = maak('input', { type: 'text', id: 'sm-noot', maxlength: 200, autocomplete: 'off', value: w.noot,
      placeholder: team ? null : T2.nootTip || null });
    noot.addEventListener('input', function () { w.noot = noot.value; });
    form.append(maak('label', { class: 'veld', for: 'sm-noot',
      tekst: team ? T2.teamNootVraag || 'Opmerking bij het schema (mag leeg blijven)' : T2.nootVraag || 'Waar moet de speler op letten?' }), noot);

    if (!team) {
      var tot = maak('input', { type: 'date', id: 'sm-tot', min: iso(new Date()), value: w.tot });
      tot.addEventListener('change', function () { w.tot = tot.value; });
      form.append(maak('label', { class: 'veld', for: 'sm-tot', tekst: 'Geldig tot en met (mag leeg blijven)' }), tot);
    }

    // Namen die de app al kent, als suggestie bij het typen. Een eigen naam mag altijd.
    var bekend = {}, suggesties = maak('datalist', { id: 'sm-namen' });
    alleOefeningen.forEach(function (o) { bekend[o.naam.toLowerCase()] = o.naam; });
    (ov.schemas || []).forEach(function (s) { s.regels.forEach(function (r) { if (r.naam && !bekend[r.naam.toLowerCase()]) bekend[r.naam.toLowerCase()] = r.naam; }); });
    Object.keys(bekend).sort().forEach(function (k) { suggesties.append(maak('option', { value: bekend[k] })); });
    form.append(suggesties);

    var leeg = w.dagen.every(function (d) { return d.oefeningen.every(function (o) { return !o.naam.trim(); }); });
    if (!team && leeg) {
      form.append(maak('button', { type: 'button', class: 'link sm-erbij', tekst: 'Begin met het teamschema',
        onclick: function () { w.dagen = smDagen(dagenVanTeam(w.team)); opnieuw(); } }));
    }

    w.dagen.forEach(function (d, di) {
      var blok = maak('div', { class: 'sm-dag', 'data-id': d.id });
      blok.append(maak('div', { class: 'sm-dagkop' },
        smVeld('Naam van dag ' + (di + 1), d, 'naam', 30, 'Naam van de dag', 'sm-dagnaam'),
        w.dagen.length > 1 ? maak('button', { type: 'button', class: 'link sm-weg', tekst: 'Dag weghalen',
          onclick: function () {
            var gevuld = d.oefeningen.some(function (o) { return o.naam.trim(); });
            if (gevuld && !window.confirm((d.naam.trim() || 'Deze dag') + ' weghalen, met de oefeningen erin?')) return;
            w.dagen = w.dagen.filter(function (x) { return x !== d; });
            opnieuw();
          } }) : null));

      var lijst = maak('ol', { class: 'sm-lijst' });
      d.oefeningen.forEach(function (o, oi) {
        var basis = uitBieb(o.naam);
        var dos = smVeld('Sets en aantal bij oefening ' + (oi + 1), o, 'dosering', 40, basis ? doseringTekst(basis) : 'Sets × aantal');
        var naam = smVeld('Oefening ' + (oi + 1) + ' van ' + (d.naam.trim() || 'dag ' + (di + 1)), o, 'naam', 40, 'Oefening', 'sm-oef');
        naam.setAttribute('list', 'sm-namen');
        // Kent de app de oefening, dan staat in het veld ernaast wat het schema van de app zegt.
        naam.addEventListener('input', function () {
          var b = uitBieb(o.naam);
          dos.placeholder = b ? doseringTekst(b) : 'Sets × aantal';
        });
        lijst.append(maak('li', { class: 'sm-rij', 'data-id': o.id },
          maak('span', { class: 'oef-nr', tekst: String(oi + 1) }),
          naam,
          maak('button', { type: 'button', class: 'sm-knop', 'aria-label': 'Oefening ' + (oi + 1) + ' weghalen', tekst: '×',
            onclick: function () {
              if (d.oefeningen.length > 1) d.oefeningen.splice(oi, 1);
              else d.oefeningen = [smOefening()];
              opnieuw();
            } }),
          maak('button', { type: 'button', class: 'sm-knop sm-op', disabled: oi === 0, 'aria-label': 'Oefening ' + (oi + 1) + ' een plek omhoog', tekst: '↑',
            onclick: function () {
              d.oefeningen.splice(oi - 1, 0, d.oefeningen.splice(oi, 1)[0]);
              opnieuw('.sm-rij[data-id="' + o.id + '"] .sm-op:not([disabled]), .sm-rij[data-id="' + o.id + '"] .sm-oef');
            } }),
          maak('div', { class: 'sm-velden' }, dos, smVeld('Opmerking bij oefening ' + (oi + 1), o, 'opmerking', 160, 'Opmerking'))));
      });
      blok.append(lijst, maak('button', { type: 'button', class: 'link sm-erbij', tekst: '+ Oefening',
        onclick: function () {
          var erbij = smOefening();
          d.oefeningen.push(erbij);
          opnieuw('.sm-rij[data-id="' + erbij.id + '"] .sm-oef');
        } }));
      form.append(blok);
    });

    form.append(maak('button', { type: 'button', class: 'knop smal licht sm-dag-erbij', tekst: '+ Dag',
      onclick: function () {
        var n = w.dagen.length + 1;
        function bestaat(naam) { return w.dagen.some(function (x) { return x.naam.trim().toLowerCase() === naam.toLowerCase(); }); }
        while (bestaat('Dag ' + n)) n++;
        var erbij = { id: smId(), naam: 'Dag ' + n, oefeningen: [smOefening()] };
        w.dagen.push(erbij);
        opnieuw('.sm-dag[data-id="' + erbij.id + '"] .sm-dagnaam');
      } }));

    var letOp = team ? T2.teamLet : T2.let;
    if (letOp) form.append(maak('p', { class: 'klein', tekst: letOp }));
    form.append(maak('p', { class: 'wie-fout', id: 'sm-fout', role: 'alert', hidden: !w.fout, tekst: w.fout }));
    form.append(maak('button', { type: 'submit', class: 'knop vol', disabled: w.bezig, tekst: w.bezig ? 'Even opslaan…' : 'Opslaan' }));
    if (w.bestond) {
      var wie = team ? (w.team === 'beide' ? 'beide teams' : 'team ' + w.team) : w.speler;
      form.append(maak('button', { type: 'button', class: 'knop tekst vol', disabled: w.bezig,
        tekst: team ? 'Terug naar het schema uit de app' : 'Terug naar het teamschema',
        onclick: function () {
          var vraagTekst = team
            ? 'Het teamschema van ' + wie + ' weghalen? Het team volgt dan weer het schema dat in de app staat.'
            : 'Het eigen schema van ' + wie + ' weghalen? ' + wie + ' volgt dan weer het teamschema.';
          if (window.confirm(vraagTekst)) bewaarSchema(true);
        } }));
    }
    vak.append(form);
  }

  // Het formulier naar de opslag. weg = dit schema weghalen.
  function bewaarSchema(weg) {
    var w = ovBewerk;
    if (!w || w.bezig) return;
    var team = w.voor === 'team';
    function fout(tekst) { w.fout = tekst; tekenSchemaMaker(); var f = $('#sm-fout'); if (f) f.scrollIntoView({ block: 'center' }); }
    function net(x) { return String(x || '').replace(/\s+/g, ' ').trim(); }

    var speler = team ? '' : nettoNaam(w.speler);
    if (!team && (!speler || speler in {})) { fout('Vul de voornaam van de speler in.'); return; }
    if (w.team !== '1' && w.team !== '2' && !(team && w.team === 'beide' && ov.bteam === 'beide')) {
      fout(team ? 'Kies voor welk team het schema is.' : 'Kies het team van de speler.');
      return;
    }

    var regels = [], gezien = {}, mis = '';
    if (!weg) {
      w.dagen.forEach(function (d) {
        var dag = net(d.naam);
        var gevuld = d.oefeningen.filter(function (o) { return net(o.naam) || net(o.dosering) || net(o.opmerking); });
        if (!gevuld.length) return;   // een lege dag telt niet mee
        if (!dag) { mis = mis || 'Geef elke dag een naam.'; return; }
        if (gezien[dag.toLowerCase()]) { mis = mis || 'Twee dagen heten ' + dag + '. Geef ze elk een eigen naam.'; return; }
        gezien[dag.toLowerCase()] = true;
        gevuld.forEach(function (o) {
          var naam = net(o.naam), basis = uitBieb(naam);
          if (!naam) { mis = mis || 'Geef elke oefening een naam (' + dag + ').'; return; }
          regels.push({ dag: dag, oefening: basis ? basis.id : '', naam: naam, dosering: net(o.dosering), opmerking: net(o.opmerking) });
        });
      });
      if (mis) { fout(mis); return; }
      if (!regels.length && team) { fout('Vul minstens één oefening in.'); return; }
      if (!regels.length && !net(w.noot)) { fout('Vul een oefening in, of schrijf waar de speler op moet letten.'); return; }
      if (regels.length > 60) { fout('Dat zijn te veel oefeningen voor één schema (hoogstens 60).'); return; }
    }

    w.bezig = true;
    w.fout = '';
    tekenSchemaMaker();
    vraag({ soort: 'schema-zet', voor: w.voor, speler: speler, team: w.team, noot: weg ? '' : net(w.noot), tot: weg || team ? '' : w.tot, regels: regels }).then(function (a) {
      ov.schemas = Array.isArray(a.schemas) ? a.schemas : [];
      ovWeergave = w.terug || 'spelers';
      if (!team) {
        if (!ov.spelers.some(function (x) { return x.naam.toLowerCase() === speler.toLowerCase() && x.team === w.team; })) {
          ov.spelers.push({ naam: speler, team: w.team });
        }
        var gezet = schemaVanSpeler(speler, w.team);
        ovOpen[gezet ? gezet.speler : speler] = true;
      }
      ovBewerk = null;
      eigenGehaald = 0;   // voor wie zelf ook traint: bij Training meteen het nieuwe schema
      tekenOv();
      meld(team ? (weg ? 'Het team volgt weer het schema uit de app' : 'Teamschema opgeslagen')
        : weg ? speler + ' volgt weer het teamschema' : 'Schema van ' + speler + ' opgeslagen');
    }).catch(function (f) {
      w.bezig = false;
      fout(foutTekst(f));
    });
  }

  // Een klein label met het team achter een naam.
  function teamLabel(team) {
    return maak('span', { class: 'teamlabel t' + team, tekst: 'team ' + team });
  }

  // ---------- Het krachtschema ----------
  //
  // De oefeningen staan per dag (A, B) in inhoud.js. Uit de dosering ('3 x 8 per been')
  // komen de getallen die vooraf zijn ingevuld en het 'per been' dat mee het logboek in gaat.

  var KR = B.kracht;
  var alleOefeningen = [];

  // Zet bij een oefening de getallen uit zijn dosering: sets, aantal en 'per been'.
  function leesDosering(o) {
    var dos = String(o.dosering || '');
    var m = dos.match(/(\d+)(?:\s*[–-]\s*\d+)?\s*[x×]\s*(\d+)/i);
    var per = dos.match(/\bper\s+(.+)$/i);
    o.eenheid = o.eenheid || 'herhalingen';
    o.sets = m ? Number(m[1]) : 3;
    o.aantal = m ? Number(m[2]) : 10;
    o.per = per ? per[1].trim() : '';
    return o;
  }

  KR.dagen.forEach(function (d) {
    d.oefeningen.forEach(function (o) {
      o.dag = d.id;
      alleOefeningen.push(leesDosering(o));
    });
  });

  // De oefening uit inhoud.js met deze naam (hoofdletters maken niet uit): daar komen de
  // uitleg, de video en het soort gewicht vandaan als een begeleider die naam intikt.
  function uitBieb(naam) {
    var n = String(naam || '').trim().toLowerCase();
    return (n && alleOefeningen.filter(function (x) { return x.naam.toLowerCase() === n; })[0]) || null;
  }
  function zelfdeDosering(a, b) {
    function plat(x) { return String(x || '').toLowerCase().replace(/×/g, 'x').replace(/\s+/g, ''); }
    return plat(a) === plat(b);
  }

  // ---------- Welk schema de speler volgt ----------
  //
  // Drie lagen. Het eigen schema van de speler (een begeleider heeft het voor hem gemaakt,
  // bijvoorbeeld bij een blessure) gaat voor. Anders geldt het teamschema dat een begeleider
  // in de app heeft gezet, en staat ook dat er niet, dan het schema uit inhoud.js. De eerste
  // twee staan in het Sheet (tabblad Schema): dagen en oefeningen zoals de begeleider ze
  // heeft ingetikt, { noot, tot, door, regels: [{ dag, naam, dosering, opmerking }] }. De app
  // haalt ze op onder de naam en de teamcode van de speler en onthoudt ze, zodat het ook
  // zonder bereik klopt: { wie, schema, team }.

  var ESLEUTEL = 'teamgids.schema.v1';
  var eigen = lees(ESLEUTEL, null);
  var eigenGehaald = 0;

  function wieNu() { return ik && ik.naam ? ik.naam.toLowerCase() + '|' + (ik.code || '') : ''; }
  function bruikbaarSchema(s) {
    if (!s || !Array.isArray(s.regels)) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s.tot || '') && s.tot < iso(new Date())) return null;
    return s;
  }
  // Het eigen schema van deze speler. Het kan ook alleen een opmerking zijn: dan volgt hij
  // de oefeningen van het team en staat de opmerking erboven.
  function geldigSchema() { return eigen && eigen.wie === wieNu() ? bruikbaarSchema(eigen.schema) : null; }
  function teamSchema() {
    var s = eigen && eigen.wie === wieNu() ? bruikbaarSchema(eigen.team) : null;
    return s && s.regels.length ? s : null;
  }

  // Hoogstens één keer per minuut; lukt het niet (geen bereik, of een Sheet met een ouder
  // script), dan blijft staan wat de app al wist.
  function haalEigenSchema() {
    if (!ADRES || opSlot() || Date.now() - eigenGehaald < 60000) return;
    eigenGehaald = Date.now();
    var wie = wieNu();
    vraag({ soort: 'schema' }).then(function (a) {
      if (!('schema' in a) || wieNu() !== wie) return;
      var voor = JSON.stringify([geldigSchema(), teamSchema()]);
      eigen = { wie: wie, schema: a.schema || null, team: a.teamschema || null };
      bewaar(ESLEUTEL, eigen);
      if (JSON.stringify([geldigSchema(), teamSchema()]) === voor) return;
      openId = null;
      if (!dagenNu().some(function (d) { return d.id === krachtDag; })) krachtDag = beginDag();
      if (!$('#deel-training').hidden || !$('#deel-voortgang').hidden) tekenLogboek();
    }).catch(function () { /* de volgende keer opnieuw */ });
  }

  // Een regel uit het Sheet als oefening van dag d. Staat de naam ook in inhoud.js, dan
  // horen de uitleg, de video en het gewicht van daar erbij. Intensiteit, tempo en rust
  // alleen in een teamschema en als de sets en het aantal nog hetzelfde zijn: in een eigen
  // schema (vanEen) telt wat de begeleider erbij schreef. Een andere naam is een vrije
  // oefening: daarbij mag de speler een gewicht invullen.
  function schemaOefening(r, d, vanEen) {
    var naam = String(r.naam || '').trim();
    var basis = uitBieb(naam);
    var o = {}, k;
    if (basis) {
      for (k in basis) o[k] = basis[k];
    } else {
      var slug = naam.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
      o = { id: 'e-' + (slug || 'oefening'), gewicht: 'mag leeg blijven', vrijGewicht: true };
    }
    o.naam = naam;
    o.dag = d.id;
    var anders = !basis || (!!r.dosering && !zelfdeDosering(r.dosering, basis.dosering));
    if (anders) {
      o.dosering = r.dosering || '';
      // 3 x 30 s, 3 x 5 min of 3 x 20 m: seconden, minuten of meters; anders herhalingen.
      var maat = String(o.dosering).match(/[x×]\s*\d+(?:\s*[–-]\s*\d+)?\s*(s|sec|seconden|min|minuten|m|meter)\b/i);
      var m = maat ? maat[1].toLowerCase() : '';
      o.eenheid = !m ? '' : m.charAt(0) === 's' ? 'seconden' : m.slice(0, 3) === 'min' ? 'minuten' : 'meter';
      leesDosering(o);
    }
    if (anders || vanEen) {
      delete o.intensiteit;
      delete o.tempo;
      delete o.rust;
    }
    o.eigenNoot = r.opmerking || '';
    o.nr = String(d.oefeningen.length + 1);
    // Twee keer dezelfde oefening op één dag: elk zijn eigen regel in het logboek.
    var id = o.id, n = 2;
    while (d.oefeningen.some(function (x) { return x.id === o.id; })) o.id = id + '-' + (n++);
    return o;
  }

  // De regels van een schema uit het Sheet als dagen, in de volgorde waarin ze er staan.
  // Een dag die net zo heet als een dag uit inhoud.js ('Dag A') houdt diens id, zodat wat
  // al gelogd is bij die dag blijft horen.
  function dagenUit(regels, vanEen) {
    var dagen = [], per = {}, ids = {};
    (regels || []).forEach(function (r) {
      if (!r || !String(r.naam || '').trim()) return;
      var naam = String(r.dag || '').trim() || 'Training';
      var sleutel = naam.toLowerCase();
      var d = per[sleutel];
      if (!d) {
        var vast = KR.dagen.filter(function (x) { return x.naam.toLowerCase() === sleutel; })[0];
        var id = vast ? vast.id : naam;
        while (ids[id]) id += ' ';
        ids[id] = true;
        d = per[sleutel] = { id: id, naam: naam, thema: '', noot: '', oefeningen: [] };
        dagen.push(d);
      }
      d.oefeningen.push(schemaOefening(r, d, vanEen));
    });
    return dagen;
  }

  // De dagen die deze speler nu volgt.
  var dagenStand = { sleutel: null, dagen: null };
  function dagenNu() {
    var e = geldigSchema();
    var bron = e && e.regels.length ? e : teamSchema();
    if (!bron) return KR.dagen;
    var sleutel = (bron === e ? 'speler' : 'team') + JSON.stringify(bron.regels);
    if (dagenStand.sleutel !== sleutel) dagenStand = { sleutel: sleutel, dagen: dagenUit(bron.regels, bron === e) };
    return dagenStand.dagen.length ? dagenStand.dagen : KR.dagen;
  }

  // Een oefening op zijn id: eerst uit het schema van nu, anders uit inhoud.js (voor wat
  // eerder gelogd is en niet meer in het schema staat).
  function oefening(id) {
    var o = null;
    dagenNu().some(function (d) {
      o = d.oefeningen.filter(function (x) { return x.id === id; })[0] || null;
      return !!o;
    });
    return o || alleOefeningen.filter(function (x) { return x.id === id; })[0];
  }

  // Boven het schema, bij een eigen schema: door wie, tot wanneer en waar je op let.
  function tekenEigen() {
    var s = geldigSchema(), vak = $('#k-eigen'), T2 = B.eigenSchema || {};
    vak.textContent = '';
    vak.hidden = !s;
    if (!s) return;
    var onder = [s.door ? 'door ' + s.door : '', s.tot ? 'tot en met ' + kortDatum(s.tot) : ''].filter(Boolean).join(' · ');
    vak.append(maak('b', { tekst: s.regels.length ? T2.titel || 'Jouw eigen schema' : T2.titelNoot || 'Van je begeleider' }),
      onder ? maak('small', { tekst: onder }) : null,
      s.noot ? maak('p', { tekst: s.noot }) : null);
  }

  // De keuze van de dag, bij Training en boven de afvinklijst. Met één dag staat hij er niet.
  function tekenDagKnoppen(waar, gekozen) {
    var vak = $(waar), dagen = dagenNu();
    var hadFocus = vak.contains(doc.activeElement);
    vak.textContent = '';
    vak.hidden = dagen.length < 2;
    vak.classList.toggle('veel', dagen.length > 3 || dagen.some(function (d) { return d.naam.length > 10; }));
    dagen.forEach(function (d) {
      var knop = maak('button', { type: 'button', 'aria-pressed': String(d.id === gekozen), tekst: d.naam,
        onclick: function () { kiesKrachtDag(d.id); } });
      vak.append(knop);
      if (hadFocus && d.id === gekozen) knop.focus({ preventScroll: true });
    });
  }

  function dagVan(id) {
    var dagen = dagenNu();
    return dagen.filter(function (d) { return d.id === id; })[0] || dagen[0];
  }
  function doseringTekst(o) { return String(o.dosering || '').replace(/\s*x\s*/i, ' × '); }
  function hoofdletter(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function opVolgorde(a, b) { return a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : (a.id < b.id ? -1 : 1); }
  function kg(x) { return komma(Math.round(x * 100) / 100) + ' kg'; }
  function kortDatum(s) { var d = vanIso(s); return d.getDate() + ' ' + MAANDEN[d.getMonth()]; }

  // Een logregel in woorden: '3 × 8 herh. per been · 20 kg · zwaarte 7'.
  function logTekst(r) {
    return hoeveel(r) + (r.gewicht > 0 ? ' · ' + kg(r.gewicht) : '') + ' · zwaarte ' + r.zwaarte;
  }

  // Welke dag staat open als de speler het logboek opent: de dag waarmee hij vandaag al
  // bezig is, anders de dag na de laatst gelogde (de eerste, dan de tweede, dan weer de eerste).
  function beginDag() {
    var lijst = leesLog().filter(function (r) { return r.dag; }).sort(opVolgorde);
    var vandaag = iso(new Date());
    var laatste = lijst[lijst.length - 1];
    var dagen = dagenNu();
    var i = laatste ? dagen.map(function (d) { return d.id; }).indexOf(laatste.dag) : -1;
    if (i < 0) return dagen[0].id;   // nog niets gelogd, of die dag staat niet meer in het schema
    if (laatste.datum === vandaag) return laatste.dag;
    return dagen[(i + 1) % dagen.length].id;
  }

  var zwaarte = 5;        // de schuif onder de afvinklijst: hoe zwaar de training voelde
  var krachtDag = null;   // de dag die getoond wordt, bij Training en in de afvinklijst
  var openId = null;      // de oefening die bij Training openstaat (daaronder staat de uitleg)

  function laatsteVan(id, lijst) {
    var gevonden = null;
    (lijst || leesLog()).forEach(function (r) {
      if (r.oefening === id && (!gevonden || opVolgorde(r, gevonden) > 0)) gevonden = r;
    });
    return gevonden;
  }

  // De regel van een oefening op één dag (de laatste, als het er meer zijn); null als die er niet is.
  function regelOp(datum, id, lijst) {
    var gevonden = null;
    (lijst || leesLog()).forEach(function (r) {
      if (r.datum === datum && r.oefening === id && (!gevonden || opVolgorde(r, gevonden) > 0)) gevonden = r;
    });
    return gevonden;
  }

  function datumKeus() {
    var v = $('#datum').value, vandaag = iso(new Date());
    return /^\d{4}-\d{2}-\d{2}$/.test(v) && v <= vandaag ? v : vandaag;
  }

  // Training en de afvinklijst tonen altijd dezelfde dag. (kiesDag is van de agenda.)
  function kiesKrachtDag(id) {
    krachtDag = id;
    openId = null;
    tekenSchema();
    tekenLoggen();
  }

  // ---------- Training: het schema van de gekozen dag ----------
  //
  // De oefening die open is toont wat het schema zegt, de uitleg en de video. Loggen gebeurt
  // in de afvinklijst bij Logboek.

  function tekenSchema() {
    var d = dagVan(krachtDag);
    krachtDag = d.id;
    tekenDagKnoppen('#k-dagen', d.id);
    $('#k-thema').textContent = d.thema || '';
    $('#k-thema').hidden = !d.thema;
    // Onder de lijst: de opmerking bij het teamschema uit de app, anders die uit inhoud.js.
    var uitSheet = dagenNu() !== KR.dagen;
    var team = teamSchema();
    var noot = (uitSheet ? [team && team.noot] : [d.noot, KR.noot]).filter(Boolean).join(' ');
    $('#k-noot').textContent = noot;
    $('#k-noot').hidden = !noot;

    tekenEigen();
    var lijst = $('#k-lijst');
    lijst.textContent = '';
    d.oefeningen.forEach(function (o, nr) {
      var open = o.id === openId;
      var id = 'k-detail-' + nr;
      var knop = maak('button', {
        type: 'button', class: 'oef-kop', 'aria-expanded': String(open), 'aria-controls': id,
        onclick: function () { openId = open ? null : o.id; tekenSchema(); }
      },
        maak('span', { class: 'oef-nr', tekst: o.nr }),
        maak('span', { class: 'oef-naam', tekst: o.naam }),
        maak('span', { class: 'oef-dos', tekst: doseringTekst(o) }),
        maak('span', { class: 'pijl', 'aria-hidden': 'true' }));
      lijst.append(maak('li', { class: 'oef' + (open ? ' open' : '') }, knop,
        maak('div', { class: 'oef-detail', id: id, hidden: !open }, open ? voorschrift(o) : null)));
    });
  }

  // Wat het schema zegt bij de open oefening, met welk gewicht je noteert en je vorige keer.
  function voorschrift(o) {
    var vorige = laatsteVan(o.id);
    var dl = maak('dl', { class: 'voorschrift' });
    [['Opmerking', o.eigenNoot],
      ['Intensiteit', o.intensiteit], ['Tempo', o.tempo], ['Rust', o.rust], ['Doel', o.doel],
      ['Gewicht', o.gewicht && !o.vrijGewicht ? hoofdletter(o.gewicht) : ''],
      ['Vorige keer', vorige ? hoeveel(vorige) + (vorige.gewicht > 0 ? ' · ' + kg(vorige.gewicht) : '') + ' (' + kortDatum(vorige.datum) + ')' : '']
    ].forEach(function (p) {
      if (p[1]) dl.append(maak('div', null, maak('dt', { tekst: p[0] }), maak('dd', { tekst: p[1] })));
    });
    var video = videoKnop(o.video, o.naam);
    return [dl, o.uitleg ? maak('p', { class: 'k-uitleg', tekst: o.uitleg }) : null, video ? maak('div', { class: 'k-video' }, video) : null];
  }

  // ---------- Loggen: de hele training in één lijst ----------
  //
  // Per oefening van de gekozen dag één regel met wat je deed: kilo's, sets en aantal, vooraf
  // ingevuld met je vorige keer en anders met het schema. Afvinken bewaart de regel op de
  // gekozen datum; nog een keer tikken haalt hem weer weg. Verander je een getal bij een regel
  // die al is afgevinkt, dan wordt die bijgewerkt. De zwaarte geldt voor de hele training.

  var concept = {};      // per oefening wat er is ingevuld maar nog niet afgevinkt
  var regelNr = 0;

  // Het gewicht: '62,5' of '62.5'. Leeg is zonder gewicht.
  function leesGewicht(s) {
    var n = parseFloat(String(s).replace(',', '.'));
    return n > 0 && n <= 500 ? Math.round(n * 100) / 100 : null;
  }
  function leesAantal(s, max) {
    var n = /^\s*\d+\s*$/.test(String(s)) ? parseInt(s, 10) : 0;
    return n >= 1 && n <= max ? n : null;
  }

  // Wat er bij een oefening staat: de regel van die dag, anders wat er is ingevuld, anders de
  // vorige keer, anders het schema.
  function invulling(o, datum, lijst) {
    var r = regelOp(datum, o.id, lijst);
    if (r) return { sets: r.sets, aantal: r.aantal, gewicht: r.gewicht > 0 ? r.gewicht : null, regel: r };
    if (concept[o.id]) return concept[o.id];
    var vorige = laatsteVan(o.id, lijst);
    return { sets: vorige ? vorige.sets : o.sets, aantal: vorige ? vorige.aantal : o.aantal, gewicht: vorige && vorige.gewicht > 0 ? vorige.gewicht : null };
  }

  // Naam, eenheid en dag gaan mee in de regel, zodat het logboek blijft kloppen als het schema later verandert.
  function nieuweRegel(o, datum, s) {
    return { id: Date.now().toString(36) + (regelNr++ % 36).toString(36) + Math.random().toString(36).slice(2, 5),
      datum: datum, oefening: o.id, dag: o.dag, naam: o.naam, eenheid: o.eenheid, per: o.per,
      sets: s.sets, aantal: s.aantal, gewicht: o.gewicht && s.gewicht ? s.gewicht : null, zwaarte: zwaarte };
  }

  // Een regel die al in het logboek staat aanpassen; hij gaat daarna opnieuw naar de begeleider.
  function pasRegelsAan(welke, wat) {
    var raak = false;
    var lijst = leesLog().map(function (r) {
      if (!welke(r)) return r;
      var anders = false;
      Object.keys(wat).forEach(function (k) { if (r[k] !== wat[k]) { r[k] = wat[k]; anders = true; } });
      if (anders) { delete r.gedeeld; raak = true; }
      return r;
    });
    if (raak) bewaar(LSLEUTEL, lijst);
    return raak;
  }

  // Na een wijziging vanuit een veld of de schuif: alles bijwerken behalve de lijst zelf,
  // anders verdwijnt het veld waar je net in tikt.
  function naVeld() {
    var lijst = leesLog();
    tekenWeek(lijst);
    tekenVoortgang(lijst);
    tekenDelen();
    werkGedeeldLogBij();
  }

  function zetZwaarte(z) {
    zwaarte = Math.max(1, Math.min(10, Math.round(Number(z)) || 5));
    $('#zwaarte').value = zwaarte;
    var woorden = B.zwaarte || [];
    $('#zwaarte-uit').textContent = zwaarte + (woorden[zwaarte - 1] ? ' · ' + woorden[zwaarte - 1] : '');
  }

  // Eén regel van de afvinklijst.
  function logRij(o, datum, log) {
    var s = invulling(o, datum, log);
    var klaar = !!s.regel;

    // Een veld onthoudt wat er stond: een lege of onmogelijke invoer springt daarnaar terug
    // (alleen het gewicht mag leeg).
    function veld(naam, label, klas, lees, toon) {
      var e = maak('input', { type: 'text', inputmode: naam === 'gewicht' ? 'decimal' : 'numeric', class: 'lg-in' + klas,
        'aria-label': label + ' bij ' + o.naam, autocomplete: 'off', placeholder: naam === 'gewicht' ? '–' : null, value: toon(s[naam]) });
      e.addEventListener('focus', function () { e.select(); });
      e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') e.blur(); });
      e.addEventListener('change', function () {
        var nu = invulling(o, datum);
        var waarde = lees(e.value);
        if (waarde == null && (naam !== 'gewicht' || e.value.trim())) waarde = nu[naam];
        e.value = toon(waarde);
        if (waarde === nu[naam]) return;
        if (nu.regel) {
          var wat = {};
          wat[naam] = waarde;
          if (pasRegelsAan(function (r) { return r.id === nu.regel.id; }, wat)) { meld(o.naam + ' aangepast'); naVeld(); }
        } else {
          concept[o.id] = { sets: nu.sets, aantal: nu.aantal, gewicht: nu.gewicht };
          concept[o.id][naam] = waarde;
        }
      });
      return e;
    }

    var eenheid = o.eenheid === 'seconden' ? 's' : o.eenheid === 'minuten' ? 'min' : o.eenheid === 'meter' ? 'm' : '';
    return maak('li', { class: 'lg-rij' + (klaar ? ' klaar' : ''), 'data-id': o.id },
      maak('span', { class: 'oef-nr', tekst: o.nr }),
      maak('span', { class: 'lg-naam', tekst: o.naam }),
      maak('button', { type: 'button', class: 'lg-vink', 'aria-pressed': String(klaar),
        'aria-label': o.naam + (klaar ? ': gelogd. Tik om weg te halen.' : ': afvinken'),
        onclick: function () { vinkAf(o, datum); } }),
      maak('div', { class: 'lg-velden' },
        o.gewicht ? maak('span', { class: 'lg-groep' },
          veld('gewicht', 'Gewicht in kilo (' + o.gewicht + ')', ' kg', leesGewicht, function (x) { return x ? komma(x) : ''; }),
          maak('span', { 'aria-hidden': 'true', tekst: 'kg' })) : null,
        maak('span', { class: 'lg-groep' },
          veld('sets', 'Sets', '', function (x) { return leesAantal(x, 99); }, String),
          maak('span', { 'aria-hidden': 'true', tekst: '×' }),
          veld('aantal', hoofdletter(o.eenheid) + ' per set', '', function (x) { return leesAantal(x, 999); }, String),
          eenheid ? maak('span', { 'aria-hidden': 'true', tekst: eenheid }) : null)));
  }

  // Afvinken bewaart de regel; nog een keer tikken haalt hem weg (de getallen blijven staan).
  function vinkAf(o, datum) {
    var s = invulling(o, datum);
    if (s.regel) {
      ookDaarWeg([s.regel]);
      bewaar(LSLEUTEL, leesLog().filter(function (r) { return r.id !== s.regel.id; }));
      concept[o.id] = { sets: s.sets, aantal: s.aantal, gewicht: s.gewicht };
      meld(o.naam + ' weggehaald');
    } else {
      bewaar(LSLEUTEL, leesLog().concat([nieuweRegel(o, datum, s)]));
      delete concept[o.id];
      voorbeeldAan = false;
      meld(o.naam + ' gelogd');
    }
    tekenLogboek();
    var knop = $('#lg-lijst [data-id="' + o.id + '"] .lg-vink');
    if (knop) knop.focus({ preventScroll: true });
  }

  // Alles wat op deze datum nog niet is afgevinkt in één keer, met de getallen die er staan.
  function logAlles() {
    var d = dagVan(krachtDag), datum = datumKeus(), log = leesLog();
    var nieuw = d.oefeningen.filter(function (o) { return !regelOp(datum, o.id, log); }).map(function (o) {
      var r = nieuweRegel(o, datum, invulling(o, datum, log));
      delete concept[o.id];
      return r;
    });
    if (!nieuw.length) return;
    bewaar(LSLEUTEL, log.concat(nieuw));
    voorbeeldAan = false;
    meld(d.naam + ' gelogd');
    tekenLogboek();
  }

  function tekenLoggen() {
    var d = dagVan(krachtDag), datum = datumKeus(), log = leesLog();
    krachtDag = d.id;
    tekenDagKnoppen('#lg-dagen', d.id);
    var oefeningen = d.oefeningen;
    var gelogd = oefeningen.map(function (o) { return regelOp(datum, o.id, log); }).filter(Boolean).sort(opVolgorde);
    // De schuif staat op de zwaarte van deze training, als die al gelogd is.
    if (gelogd.length) zetZwaarte(gelogd[gelogd.length - 1].zwaarte);

    var lijst = $('#lg-lijst');
    lijst.textContent = '';
    oefeningen.forEach(function (o) { lijst.append(logRij(o, datum, log)); });

    var n = gelogd.length, alle = oefeningen.length;
    var knop = $('#lg-alles');
    knop.hidden = n === alle;
    knop.textContent = n ? 'De rest ook loggen' : 'Hele training loggen';
    var stand = $('#lg-stand');
    stand.textContent = n === alle ? d.naam + ' is gelogd op ' + dagTekst(datum) + '.' : n + ' van ' + alle + ' gelogd';
    stand.hidden = !n;
    stand.classList.toggle('klaar', n === alle);
  }

  // ---------- Uitlegvideo ----------
  //
  // Een YouTube- of Vimeo-link speelt in de app (YouTube zonder cookies); een eigen
  // filmpje (.mp4, .webm, .mov) ook. Een andere link opent in een nieuw tabblad.
  // De speler wordt pas geladen als iemand op de knop drukt.

  function videoBron(adres) {
    var s = String(adres || '').trim();
    if (!s) return null;
    var yt = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
    if (yt) return { soort: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?rel=0&playsinline=1', staand: /\/shorts\//.test(s) };
    var vm = s.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vm) return { soort: 'iframe', src: 'https://player.vimeo.com/video/' + vm[1] + '?dnt=1' };
    if (/\.(mp4|webm|m4v|mov)([?#]|$)/i.test(s)) return { soort: 'video', src: s };
    return { soort: 'link', src: s };
  }

  function videoKnop(adres, titel) {
    var bron = videoBron(adres);
    if (!bron) return null;
    var inhoud = [maak('span', { class: 'speel', 'aria-hidden': 'true' }), 'Uitlegvideo'];
    if (bron.soort === 'link') {
      return maak.apply(null, ['a', { class: 'videoknop', href: bron.src, target: '_blank', rel: 'noopener' }].concat(inhoud));
    }
    var vak = maak('div', { class: 'videovak' + (bron.staand ? ' staand' : ''), hidden: true });
    var knop = maak.apply(null, ['button', {
      type: 'button', class: 'videoknop', 'aria-expanded': 'false',
      onclick: function () {
        var open = vak.hidden;
        if (open) {
          vak.append(bron.soort === 'video'
            ? maak('video', { src: bron.src, controls: true, playsinline: true, preload: 'metadata' })
            : maak('iframe', { src: bron.src, title: 'Uitlegvideo: ' + titel, allow: 'encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true }));
        } else {
          vak.textContent = '';   // weghalen stopt ook het geluid
        }
        vak.hidden = !open;
        knop.setAttribute('aria-expanded', String(open));
      }
    }].concat(inhoud));
    var deel = doc.createDocumentFragment();
    deel.append(knop, vak);
    return deel;
  }

  // ---------- Verloop van één oefening ----------
  //
  // Een lijn van de laatste twaalf keer: het gewicht, of (zonder gewicht) het totaal van
  // alle sets samen. Tikken of schuiven over de grafiek toont die keer in de regel eronder.

  var SVG = 'http://www.w3.org/2000/svg';
  function svg(tag, eig) {
    var e = doc.createElementNS(SVG, tag);
    Object.keys(eig || {}).forEach(function (k) { e.setAttribute(k, eig[k]); });
    return e;
  }

  // Ronde streepjes op de as: 2 tot 4 lijnen met een stap van 1, 2, 2,5 of 5 (keer 10, 100 ...).
  function netteSchaal(min, max) {
    if (max - min < 1e-9) { min = Math.max(0, min - 1); max = max + 1; }
    var ruw = (max - min) / 3;
    var macht = Math.pow(10, Math.floor(Math.log(ruw) / Math.LN10));
    var stap = [1, 2, 2.5, 5, 10].map(function (f) { return f * macht; }).filter(function (s) { return s >= ruw; })[0];
    return { van: Math.floor(min / stap + 1e-9) * stap, tot: Math.ceil(max / stap - 1e-9) * stap, stap: stap };
  }

  // Met gewicht als de oefening een gewicht heeft (of niet in het schema staat) en er een is ingevuld.
  function metGewicht(regels, o) {
    return (!o || !!o.gewicht) && regels.some(function (r) { return r.gewicht > 0; });
  }

  // De grafiek van één oefening, met in 'uit' de keer die gekozen is (eerst de laatste).
  // regels: op volgorde van datum; o: de oefening uit het schema (ontbreekt bij een oude oefening).
  // Geeft niets terug bij minder dan twee punten; 'uit' is dan wel ingevuld.
  function grafiek(regels, o, uit, laatstWoord, breedte) {
    var laatste = regels[regels.length - 1];
    function regelUit(r) { return (r === laatste ? laatstWoord + ' (' + dagTekst(r.datum) + '): ' : dagTekst(r.datum) + ': ') + logTekst(r); }
    uit.textContent = regelUit(laatste);

    var metKg = metGewicht(regels, o);
    var punten = (metKg ? regels.filter(function (r) { return r.gewicht > 0; }) : regels).slice(-12);
    if (punten.length < 2) return null;

    var soort = (o && o.eenheid) || laatste.eenheid || 'herhalingen';
    function waardeVan(r) { return metKg ? r.gewicht : r.sets * r.aantal; }
    var waarden = punten.map(waardeVan);
    var eenheid = metKg ? 'kg' : eenheidKort(soort);
    var titel = metKg ? 'Gewicht per keer' : hoofdletter(soort) + ' per keer, alle sets samen';

    var W = Math.max(240, Math.round(breedte || 300)), H = 140;
    var L = 34, R = 58, T = 12, O = 24;
    var s = netteSchaal(Math.min.apply(null, waarden), Math.max.apply(null, waarden));
    var n = punten.length;
    function x(i) { return L + i * (W - L - R) / (n - 1); }
    function y(v) { return T + (s.tot - v) / (s.tot - s.van) * (H - T - O); }

    var eerste = punten[0];
    var tekening = svg('svg', {
      width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'verloop-svg', role: 'img', tabindex: '0',
      'aria-label': titel + ': ' + komma(waarden[0]) + ' ' + eenheid + ' op ' + dagTekst(eerste.datum) + ', nu ' +
        komma(waarden[n - 1]) + ' ' + eenheid + ' op ' + dagTekst(punten[n - 1].datum) + ', ' + n + ' keer. Pijltjestoetsen tonen een andere keer.'
    });

    for (var v = s.van; v <= s.tot + 1e-9; v += s.stap) {
      tekening.append(svg('line', { x1: L, x2: W - R + 14, y1: y(v), y2: y(v), class: 'raster' }));
      var label = svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'as' });
      label.textContent = komma(Math.round(v * 100) / 100);
      tekening.append(label);
    }
    [[0, 'start'], [n - 1, 'end']].forEach(function (p) {
      var t = svg('text', { x: x(p[0]), y: H - 6, 'text-anchor': p[1], class: 'as' });
      t.textContent = kortDatum(punten[p[0]].datum);
      tekening.append(t);
    });

    var richel = svg('line', { y1: T - 4, y2: H - O, class: 'richel', visibility: 'hidden' });
    tekening.append(richel);
    var baan = waarden.map(function (w, i) { return x(i) + ',' + y(w); }).join(' ');
    tekening.append(svg('polygon', { points: x(0) + ',' + y(s.van) + ' ' + baan + ' ' + x(n - 1) + ',' + y(s.van), class: 'vulling' }));
    tekening.append(svg('polyline', { points: baan, class: 'lijn' }));
    var stippen = waarden.map(function (w, i) {
      var c = svg('circle', { cx: x(i), cy: y(w), r: 4, class: 'stip' });
      tekening.append(c);
      return c;
    });
    var eind = svg('text', { x: x(n - 1) + 10, y: y(waarden[n - 1]) + 4, class: 'eind' });
    eind.textContent = komma(waarden[n - 1]) + ' ' + eenheid;
    tekening.append(eind);

    var gekozen = n - 1;
    function toon(i) {
      gekozen = i;
      stippen.forEach(function (c, j) { c.setAttribute('r', j === i ? 6 : 4); });
      richel.setAttribute('x1', x(i));
      richel.setAttribute('x2', x(i));
      richel.setAttribute('visibility', i === n - 1 ? 'hidden' : 'visible');
      uit.textContent = regelUit(punten[i]);
    }
    function dichtstbij(ev) {
      var vlak = tekening.getBoundingClientRect();
      var px = (ev.clientX - vlak.left) * W / vlak.width;
      var i = Math.round((px - L) / ((W - L - R) / (n - 1)));
      return Math.max(0, Math.min(n - 1, i));
    }
    tekening.addEventListener('pointerdown', function (ev) { toon(dichtstbij(ev)); });
    tekening.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'mouse' || ev.buttons) toon(dichtstbij(ev));
    });
    tekening.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') toon(n - 1); });
    tekening.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft' && gekozen > 0) { ev.preventDefault(); toon(gekozen - 1); }
      if (ev.key === 'ArrowRight' && gekozen < n - 1) { ev.preventDefault(); toon(gekozen + 1); }
    });

    var deel = doc.createDocumentFragment();
    deel.append(maak('p', { class: 'verloop-titel' }, maak('span', { tekst: titel }),
      groeiLabel(waarden[n - 1] - waarden[0], function (d) { return komma(Math.round(d * 100) / 100) + ' ' + eenheid; }, true, eerste.datum)), tekening);
    return deel;
  }

  // Rechts boven een grafiek: het verschil met de eerste keer, bijvoorbeeld '▲ 12,5 kg sinds 28 sep'.
  // Het pijltje wijst omhoog als het getal groter is; de kleur zegt of dat vooruitgang is.
  function groeiLabel(d, tekstVan, meerIsBeter, sinds) {
    var klein = Math.abs(d) < 1e-9;
    var beter = meerIsBeter ? d > 0 : d < 0;
    return maak('span', { class: 'groei' },
      klein ? null : maak('i', { class: beter ? 'beter' : 'minder', 'aria-hidden': 'true', tekst: d > 0 ? '▲' : '▼' }),
      (klein ? 'gelijk' : tekstVan(Math.abs(d))) + ' sinds ' + kortDatum(sinds));
  }

  // Het verloop in het klein, voor de lijsten per oefening en per test: de laatste keer is een stip.
  // Eén rij getallen, of (bij links en rechts) twee even lange rijen op dezelfde schaal; een
  // ontbrekende uitslag is null.
  function sparklijn(waarden) {
    var reeksen = Array.isArray(waarden[0]) ? waarden : [waarden];
    var W = 64, H = 26, n = reeksen[0].length;
    var alle = [];
    reeksen.forEach(function (rs) { rs.forEach(function (w) { if (w != null) alle.push(w); }); });
    var min = Math.min.apply(null, alle), max = Math.max.apply(null, alle);
    function x(i) { return n === 1 ? W - 4 : 4 + i * (W - 8) / (n - 1); }
    function y(w) { return max === min ? H / 2 : 4 + (max - w) / (max - min) * (H - 8); }
    var e = svg('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'spark', 'aria-hidden': 'true' });
    reeksen.forEach(function (rs, j) {
      var punten = [];
      rs.forEach(function (w, i) { if (w != null) punten.push([x(i), y(w)]); });
      if (!punten.length) return;
      var klas = j ? ' tst-r' : '';
      if (punten.length > 1) e.append(svg('polyline', { points: punten.map(function (p) { return p.join(','); }).join(' '), class: 'lijn' + klas }));
      var eind = punten[punten.length - 1];
      e.append(svg('circle', { cx: eind[0], cy: eind[1], r: 3, class: 'stip' + klas }));
    });
    return e;
  }

  // ---------- Warming-up en seizoen (om open te klappen) ----------

  function tekenWarming() {
    var w = KR.warmingup;
    if (!w) return;
    var lijst = maak('ul', { class: 'warming' });
    w.oefeningen.forEach(function (o) {
      lijst.append(maak('li', null,
        maak('span', { class: 'w-blok', tekst: o.blok }),
        maak('span', { class: 'w-naam', tekst: o.naam }),
        maak('span', { class: 'w-dos', tekst: o.dosering }),
        o.doel ? maak('span', { class: 'w-doel', tekst: o.doel }) : null,
        videoKnop(o.video, o.naam)));
    });
    $('#k-warming').append(uitklap(w.titel, 'k-warming-uit', maak('div', null,
      w.tekst ? maak('p', { class: 'tip', tekst: w.tekst }) : null, lijst)));
  }

  function tekenSeizoen() {
    var z = KR.seizoen;
    if (!z) return;
    var fasen = maak('ol', { class: 'fasen' });
    z.fasen.forEach(function (f) {
      fasen.append(maak('li', null,
        maak('span', { class: 'f-kop' }, maak('b', { tekst: f.naam }), maak('span', { class: 'f-week', tekst: f.perWeek + ' per week' })),
        maak('span', { class: 'f-wanneer', tekst: f.wanneer + ' · ' + f.duur }),
        maak('span', { class: 'f-focus', tekst: f.focus })));
    });
    var week = maak('dl', { class: 'voorbeeldweek' });
    z.week.forEach(function (d) { week.append(maak('div', null, maak('dt', { tekst: d[0] }), maak('dd', { tekst: d[1] }))); });
    $('#k-seizoen').append(uitklap(z.titel, 'k-seizoen-uit', maak('div', null,
      maak('p', { class: 'tip', tekst: z.tekst }), fasen,
      maak('p', { class: 'regel48', tekst: z.regel }),
      maak('h3', { class: 'dagkop', tekst: z.weekTitel }), week)));
  }

  // ---------- Opbouwen ----------

  function bouwLogboek() {
    tekenWarming();
    tekenSeizoen();
    krachtDag = beginDag();

    // De zwaarte geldt voor de hele training: schuiven past ook aan wat er die dag al gelogd is.
    var schuif = $('#zwaarte');
    schuif.addEventListener('input', function () { zetZwaarte(schuif.value); });
    schuif.addEventListener('change', function () {
      var d = dagVan(krachtDag), datum = datumKeus();
      var raak = pasRegelsAan(function (r) {
        return r.datum === datum && d.oefeningen.some(function (o) { return o.id === r.oefening; });
      }, { zwaarte: zwaarte });
      if (raak) naVeld();
    });
    zetZwaarte(zwaarte);

    var datum = $('#datum');
    datum.value = datum.max = iso(new Date());
    datum.addEventListener('change', tekenLoggen);

    $('#lg-alles').addEventListener('click', logAlles);
    $('#k-naar-log').addEventListener('click', function () {
      toonDeel('voortgang');
      $('#b-wissel').scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' });
    });

    $('#download').addEventListener('click', function () {
      var regels = ['datum;dag;oefening;sets;aantal;eenheid;gewicht_kg;zwaarte'];
      leesLog().slice().sort(opVolgorde).forEach(function (r) {
        regels.push([r.datum, r.dag || '', '"' + String(r.naam).replace(/"/g, '""') + '"', r.sets, r.aantal,
          r.eenheid + (r.per ? ' per ' + r.per : ''), r.gewicht > 0 ? komma(r.gewicht) : '', r.zwaarte].join(';'));
      });
      var url = URL.createObjectURL(new Blob(['﻿' + regels.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      var a = maak('a', { href: url, download: 'logboek-' + iso(new Date()) + '.csv' });
      doc.body.append(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });

    $('#v-toon-voorbeeld').addEventListener('click', function () { toonVoorbeeld(true); });
    $('#v-sluit-voorbeeld').addEventListener('click', function () { toonVoorbeeld(false); });

    $('#wis').addEventListener('click', function () {
      if (window.confirm('Je hele logboek wissen? Dit kan niet ongedaan worden gemaakt.')) {
        ookDaarWeg(leesLog());
        bewaar(LSLEUTEL, []);
        tekenLogboek();
        meld('Logboek gewist');
      }
    });
  }

  function verwijder(id) {
    ookDaarWeg(leesLog().filter(function (r) { return r.id === id; }));
    bewaar(LSLEUTEL, leesLog().filter(function (r) { return r.id !== id; }));
    tekenLogboek();
    meld('Regel verwijderd');
  }

  // ---------- Start ----------

  $('#b-titel').textContent = B.titel;
  $('#b-intro').textContent = B.intro;
  tekenVoeding();
  bouwZoek();
  bouwWelkom();
  bouwAgenda();
  bouwLogboek();
  bouwDelen();
  bouwTesten();
  bouwOverzicht();
  tekenIkKnoppen();
  toonWedstrijden();
  haalWedstrijden();
  haalTeksten();
  if (moetWelkom()) openWelkom(false);
  else toon(location.hash.slice(1), false);
  window.addEventListener('load', bouwPad);

  // Offline gebruik: alleen als de gids op een website staat (niet als los bestand).
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
