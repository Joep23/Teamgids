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
  // De wedstrijdanalyse (wedstrijd.js) krijgt alleen een knop als er een wedstrijd in wedstrijden.js staat.
  var WEDSTRIJD = window.TeamgidsWedstrijd;
  if (WEDSTRIJD && WEDSTRIJD.heeft()) {
    schermen.wedstrijd = $('#wedstrijd');
    $('.tabs [data-scherm="wedstrijd"]').hidden = false;
    $('.tabs').classList.add('drie');
  }
  var tabs = doc.querySelectorAll('.tabs button');

  function toon(naam, naarBoven) {
    if (!Object.prototype.hasOwnProperty.call(schermen, naam)) naam = 'voeding';
    Object.keys(schermen).forEach(function (n) { schermen[n].hidden = n !== naam; });
    tabs.forEach(function (t) {
      if (t.dataset.scherm === naam) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
    if (location.hash !== '#' + naam) history.replaceState(null, '', '#' + naam);
    if (naarBoven !== false) window.scrollTo(0, 0);
    if (naam === 'voeding') toonVDeel(vdeel);
    else if (naam === 'bewegen') toonDeel(deel);
    else WEDSTRIJD.toon();
  }

  tabs.forEach(function (t) { t.addEventListener('click', function () { toon(t.dataset.scherm); }); });
  $('#naar-bewegen').addEventListener('click', function () { toon('bewegen'); });

  // ---------- Voeding: het schema ----------

  var V = INHOUD.voeding;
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
    var basis = 's-' + tak.id + '-' + stap.id;
    var knoop = maak('span', { class: 'knoop', 'aria-hidden': 'true', tekst: String(i + 1) });
    var klokEl = maak('p', { class: 'klok' });
    var danEl = maak('p', { class: 'dan-tekst' });
    var verversers = [];

    var kaart = maak('div', { class: 'kaart' },
      maak('div', { class: 'regel' }, maak('span', { class: 'label als', tekst: 'als' }), maak('p', { tekst: stap.als })),
      maak('div', { class: 'regel' }, maak('span', { class: 'label dan', tekst: 'dan' }), danEl));

    var vragen = [];
    if (stap.waarom) vragen.push({ label: 'Waarom?', id: basis + '-w', inhoud: maak('p', { class: 'tip', tekst: stap.waarom }) });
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
      var delen = stap.dan.split('{doel}');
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
        return a;
      });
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
    else if (naam === 'training' || naam === 'voortgang') tekenLogboek();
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
    var stand = { sessies: a.sessies || [] };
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

  function tekenAlles(stand) {
    agendaStand = stand;
    tekenProefnoot();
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
  function vastOp(datum) {
    var dag = weekdag(datum);
    return (B.agenda.vast || []).filter(function (v) { return v.dag === dag; });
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
      var label = dagVol(datum) + ': ' + (lijst.length
        ? (lijst.length === 1 ? '1 training' : lijst.length + ' trainingen') + ', ' + (n === 1 ? '1 komt' : n + ' komen') +
          (begeleid ? ', met begeleider' : ', nog geen begeleider')
        : 'niets gepland in de sportschool') +
        vast.map(function (v) { return '; ' + v.naam.toLowerCase(); }).join('');
      kal.append(maak('button', {
        type: 'button', 'data-datum': datum, 'aria-label': label, 'aria-pressed': String(datum === gekozenDag),
        class: 'dagcel' + (datum < vandaag ? ' voorbij' : '') + (datum === vandaag ? ' vandaag' : '') + (vast.length ? ' vast' : '')
      },
        maak('span', { class: 'mnd', tekst: d.getDate() === 1 || i === 0 ? MAANDEN[d.getMonth()] : '' }),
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
        sluitWelkom();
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
          maak('p', { class: 'sessie-tijd', tekst: s.tijd + ' · ' + s.plek }),
          maak('p', { class: 'sessie-door', tekst: 'Voorgesteld door ' + s.door }),
          s.opmerking ? maak('p', { class: 'sessie-noot', tekst: s.opmerking }) : null)),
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

    var vaste = (B.agenda.vast || []).map(function (v) { return v.naam.toLowerCase(); })
      .filter(function (naam, i, alle) { return alle.indexOf(naam) === i; });
    $('#legenda').append(
      // Alleen de kleur: het getal in een dag is het aantal aanmeldingen.
      maak('li', {}, maak('span', { class: 'punt met', 'aria-hidden': 'true' }), 'aanmeldingen, met begeleider'),
      maak('li', {}, maak('span', { class: 'punt zonder', 'aria-hidden': 'true' }), 'aanmeldingen, nog geen begeleider'));
    if (vaste.length) $('#legenda').append(maak('li', {}, maak('span', { class: 'vlak' }), vaste.join(', ')));

    formulier.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var datum = $('#vs-datum').value, tijd = $('#vs-tijd').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !/^\d{2}:\d{2}$/.test(tijd) || datum < iso(new Date())) {
        meld('Kies een dag vanaf vandaag en een tijd');
        return;
      }
      var reacties = {};
      reacties[ik.naam] = { komt: true, begeleider: !!ik.begeleider, team: ik.team || '' };
      // De kalender springt naar de weken van het nieuwe moment.
      toonPeriodeVan(datum);
      if (gekozenDag) gekozenDag = datum;
      doe({ soort: 'nieuw', sessie: {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        datum: datum, tijd: tijd, plek: B.agenda.plek, door: ik.naam,
        opmerking: $('#vs-noot').value.trim(), reacties: reacties
      } }, 'Moment voorgesteld');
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
    return String(e || '').replace(/^herhalingen\b/, 'herh.').replace(/^seconden\b/, 'sec').replace(/^meter\b/, 'm');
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
    var groepen = {}, volgorde = [];
    data.forEach(function (r) {
      var o = oefening(r.oefening);
      var sleutel = o ? o.id : 'naam:' + r.naam;
      if (!groepen[sleutel]) { groepen[sleutel] = { sleutel: sleutel, o: o, naam: o ? o.naam : r.naam, dag: o ? o.dag : 'overig', regels: [] }; volgorde.push(sleutel); }
      groepen[sleutel].regels.push(r);
    });
    var lijstAlle = volgorde.map(function (s) { return groepen[s]; });
    lijstAlle.forEach(function (g) { g.regels.sort(opVolgorde); });

    // Welke dagen er zijn (alleen dagen met iets gelogd), en welke er open staat.
    var dagIds = KR.dagen.map(function (d) { return d.id; }).filter(function (id) {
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
    dagIds.forEach(function (id) {
      keus.append(maak('button', {
        type: 'button', 'aria-pressed': String(id === vDag), tekst: id === 'overig' ? 'Overig' : dagVan(id).naam,
        onclick: function () { vDag = id; vOpen = null; vAlles = false; tekenPerOefening(data); }
      }));
    });

    // Schemavolgorde; oefeningen die niet (meer) in het schema staan op naam.
    var rijen = vDag === 'overig'
      ? lijstAlle.filter(function (g) { return g.dag === 'overig'; }).sort(function (a, b) { return a.naam.localeCompare(b.naam, 'nl'); })
      : dagVan(vDag).oefeningen.map(function (o) { return groepen[o.id]; }).filter(Boolean);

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
  // Drie weergaven: per speler, per training (dag) en de testen.

  var ov = { regels: {}, testen: {}, sessies: [], bteam: '', weken: [], geladen: false };
  var ovTeam = '';
  var ovWeergave = 'spelers';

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
    var dezeMa = maandag(new Date());
    var weken = [3, 2, 1, 0].map(function (w) { return plus(dezeMa, -7 * w); });
    vak.textContent = '';
    ov.geladen = false;
    $('#ov-noot').textContent = '';
    standEl.textContent = 'Het overzicht wordt opgehaald.';
    $('#ov-team').hidden = true;

    vraag({ soort: 'overzicht', sinds: iso(weken[0]) }).then(function (a) {
      function perNaam(lijst) {
        var uit = {};
        (lijst || []).forEach(function (r) {
          if (!r.naam || r.naam in {}) return;
          (uit[r.naam] = uit[r.naam] || []).push(r);
        });
        return uit;
      }
      // Een opslag met een oude versie van het script geeft geen testen, agenda of team mee.
      ov = { regels: perNaam(a.regels), testen: perNaam(a.testen), sessies: a.sessies || agendaStand.sessies || [],
        bteam: a.bteam || 'beide', weken: weken, geladen: true };
      tekenOv();
    }).catch(function (f) { standEl.textContent = foutTekst(f); });
  }

  // Het team van een speler: dat van zijn laatst gedeelde regel of uitslag.
  function teamVanSpeler(naam) {
    var alle = (ov.regels[naam] || []).concat(ov.testen[naam] || []);
    var laatste = alle.slice().sort(function (x, y) { return x.datum < y.datum ? 1 : -1; })[0];
    return (laatste && laatste.team) || '';
  }

  // De dag van het krachtschema bij een oefening (A of B), op naam.
  function dagVanOefening(naam) {
    var o = alleOefeningen.filter(function (x) { return x.naam === naam; })[0];
    return o ? o.dag : '';
  }
  function zwaarteGem(regels) {
    var z = regels.filter(function (r) { return r.zwaarte > 0; }).map(function (r) { return r.zwaarte; });
    return z.length ? z.reduce(function (a, b) { return a + b; }, 0) / z.length : 0;
  }
  function zwaartePil(z) {
    if (!z) return null;
    return maak('span', { class: 'ov-zw ' + (z >= 8 ? 'zwaar' : z >= 5 ? 'middel' : 'licht'), tekst: 'zwaarte ' + getal1(z) });
  }
  // 'Dag A · 6 oefeningen'
  function trainingTekst(regels) {
    var dagen = {};
    regels.forEach(function (r) { var d = dagVanOefening(r.oefening); if (d) dagen[d] = true; });
    var namen = KR.dagen.filter(function (d) { return dagen[d.id]; }).map(function (d) { return d.naam; });
    return (namen.length ? namen.join(' en ') + ' · ' : '') + regels.length + (regels.length === 1 ? ' oefening' : ' oefeningen');
  }

  function tekenOv() {
    var keus = $('#ov-team');
    var namen = Object.keys(ov.regels).concat(Object.keys(ov.testen).filter(function (n) { return !ov.regels[n]; }))
      .sort(function (x, y) { return x.localeCompare(y, 'nl'); });
    var teams = {};
    namen.forEach(function (n) { var t = teamVanSpeler(n); if (t) teams[t] = true; });
    if (ov.bteam !== 'beide') ovTeam = '';
    else if (!teams[ovTeam]) ovTeam = '';

    // De keuze staat er alleen voor wie beide teams ziet, en als er spelers van beide teams delen.
    keus.textContent = '';
    keus.hidden = !(ov.bteam === 'beide' && teams['1'] && teams['2']);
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
    else tekenOvSpelers(gekozen, welkTeam);
  }

  // Per speler: vier weken met het aantal dagen; tik op een naam voor zijn trainingen en testen.
  function tekenOvSpelers(namen, welkTeam) {
    var vak = $('#ov-uit'), standEl = $('#ov-stand'), weken = ov.weken;
    $('#ov-noot').textContent = 'Het getal is het aantal dagen met een gelogde oefening.';
    if (!namen.length) {
      standEl.textContent = welkTeam('nog niemand heeft iets gelogd of getest.');
      return;
    }
    standEl.textContent = welkTeam((namen.length === 1 ? '1 speler heeft' : namen.length + ' spelers hebben') + ' iets gelogd of getest.');

    var kop = maak('div', { class: 'ov-rij ov-kop', 'aria-hidden': 'true' }, maak('span'));
    weken.forEach(function (ma, i) { kop.append(maak('span', { tekst: i === 3 ? 'nu' : 'wk ' + weeknr(ma) })); });
    vak.append(kop);

    namen.forEach(function (naam, nr) {
      var regels = (ov.regels[naam] || []).slice().sort(function (x, y) { return x.datum < y.datum ? 1 : -1; });
      var team = teamVanSpeler(naam);
      var id = 'ov-' + nr;
      var detail = maak('div', { class: 'extra', id: id, hidden: true });
      var knop = maak('button', { type: 'button', class: 'ov-naam', 'aria-expanded': 'false', 'aria-controls': id,
        onclick: function () {
          var open = detail.hidden;
          if (open && !detail.childNodes.length) vulSpeler(detail, naam, regels);
          detail.hidden = !open;
          knop.setAttribute('aria-expanded', String(open));
        } },
        maak('span', { class: 'pn' }, naam, team && ov.bteam === 'beide' ? teamLabel(team) : null,
          maak('span', { class: 'pp', tekst: regels.length ? 'laatst ' + dagTekst(regels[0].datum) : 'alleen testen' })));
      var rij = maak('div', { class: 'ov-rij' }, knop);
      weken.forEach(function (ma, i) {
        var n = Object.keys(dagenIn(regels, ma)).length;
        rij.append(maak('span', { class: 'ov-cel ' + stand(n), 'aria-label': (i === 3 ? 'deze week' : 'week ' + weeknr(ma)) + ': ' + n + (n === 1 ? ' dag' : ' dagen'), tekst: String(n) }));
      });
      vak.append(rij, detail);
    });
  }

  // Wat er onder een speler openklapt: de laatste uitslag per test, dan per trainingsdag de oefeningen.
  function vulSpeler(detail, naam, regels) {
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
      detail.append(maak('h3', { class: 'dagkop ov-dagkop' }, dagTekst(datum) + ' · ' + trainingTekst(dag), zwaartePil(zwaarteGem(dag))));
      dag.forEach(function (r) {
        detail.append(maak('div', { class: 'logregel' },
          maak('span', { class: 'wat', tekst: r.oefening }),
          maak('span', { class: 'hoe', tekst: logTekst(r) })));
      });
    });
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
      var tijden = d.momenten.map(function (s) { return s.tijd + (s.plek ? ' ' + s.plek.toLowerCase() : ''); }).sort();
      vak.append(maak('h3', { class: 'dagkop ov-dag' }, dagTekst(d.datum) + (tijden.length ? ' · ' + tijden.join(', ') : '')));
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
            maak('span', { class: 'pp', tekst: trainingTekst(regels) })),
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
  KR.dagen.forEach(function (d) {
    d.oefeningen.forEach(function (o) {
      var dos = String(o.dosering || '');
      var m = dos.match(/(\d+)(?:\s*[–-]\s*\d+)?\s*[x×]\s*(\d+)/i);
      var per = dos.match(/\bper\s+(.+)$/i);
      o.dag = d.id;
      o.eenheid = o.eenheid || 'herhalingen';
      o.sets = m ? Number(m[1]) : 3;
      o.aantal = m ? Number(m[2]) : 10;
      o.per = per ? per[1].trim() : '';
      alleOefeningen.push(o);
    });
  });

  function oefening(id) {
    return alleOefeningen.filter(function (o) { return o.id === id; })[0];
  }
  function dagVan(id) {
    return KR.dagen.filter(function (d) { return d.id === id; })[0] || KR.dagen[0];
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
  // bezig is, anders de dag na de laatst gelogde (A, dan B, dan weer A).
  function beginDag() {
    var lijst = leesLog().filter(function (r) { return r.dag; }).sort(opVolgorde);
    var vandaag = iso(new Date());
    var laatste = lijst[lijst.length - 1];
    if (!laatste) return KR.dagen[0].id;
    if (laatste.datum === vandaag) return laatste.dag;
    var i = KR.dagen.indexOf(dagVan(laatste.dag));
    return KR.dagen[(i + 1) % KR.dagen.length].id;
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

  // Dag A of B: Training en de afvinklijst tonen altijd dezelfde dag.
  function kiesDag(id) {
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
    doc.querySelectorAll('#k-dagen button').forEach(function (k) {
      k.setAttribute('aria-pressed', String(k.dataset.dag === d.id));
    });
    $('#k-thema').textContent = d.thema || '';
    var noot = [d.noot, KR.noot].filter(Boolean).join(' ');
    $('#k-noot').textContent = noot;
    $('#k-noot').hidden = !noot;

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
    [['Intensiteit', o.intensiteit], ['Tempo', o.tempo], ['Rust', o.rust], ['Doel', o.doel],
      ['Gewicht', o.gewicht ? hoofdletter(o.gewicht) : ''],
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

    var eenheid = o.eenheid === 'seconden' ? 's' : o.eenheid === 'meter' ? 'm' : '';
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
    doc.querySelectorAll('#lg-dagen button').forEach(function (k) {
      k.setAttribute('aria-pressed', String(k.dataset.dag === d.id));
    });
    var gelogd = d.oefeningen.map(function (o) { return regelOp(datum, o.id, log); }).filter(Boolean).sort(opVolgorde);
    // De schuif staat op de zwaarte van deze training, als die al gelogd is.
    if (gelogd.length) zetZwaarte(gelogd[gelogd.length - 1].zwaarte);

    var lijst = $('#lg-lijst');
    lijst.textContent = '';
    d.oefeningen.forEach(function (o) { lijst.append(logRij(o, datum, log)); });

    var n = gelogd.length, alle = d.oefeningen.length;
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
    KR.dagen.forEach(function (d) {
      ['#k-dagen', '#lg-dagen'].forEach(function (waar) {
        $(waar).append(maak('button', { type: 'button', 'data-dag': d.id, tekst: d.naam, onclick: function () { kiesDag(d.id); } }));
      });
    });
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
  if (moetWelkom()) openWelkom(false);
  else toon(location.hash.slice(1), false);
  window.addEventListener('load', bouwPad);

  // Offline gebruik: alleen als de gids op een website staat (niet als los bestand).
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
