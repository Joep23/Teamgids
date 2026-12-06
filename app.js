// Teamgids: het voedingsschema per dagtype, de productzoeker, de agenda en het logboek.
// Teksten en instellingen staan in inhoud.js, de voedingswaarden in producten.js.
// Wat een speler invult (gewicht, logboek) blijft op het eigen toestel (localStorage).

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
    for (var i = 2; i < arguments.length; i++) if (arguments[i] != null) e.append(arguments[i]);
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
  var tabs = doc.querySelectorAll('.tabs button');

  function toon(naam, naarBoven) {
    if (!schermen[naam]) naam = 'voeding';
    Object.keys(schermen).forEach(function (n) { schermen[n].hidden = n !== naam; });
    tabs.forEach(function (t) {
      if (t.dataset.scherm === naam) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
    if (location.hash !== '#' + naam) history.replaceState(null, '', '#' + naam);
    if (naarBoven !== false) window.scrollTo(0, 0);
    if (naam === 'voeding') toonVDeel(vdeel); else toonDeel(deel);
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

    if (stap.waarom) kaart.append(uitklap('Waarom?', basis + '-w', maak('p', { class: 'tip', tekst: stap.waarom })));
    if (stap.doel && stap.producten) {
      var b = bouwer(stap);
      verversers.push(b.ververs);
      kaart.append(uitklap('Welke producten dekken dit?', basis + '-p', b.el));
    } else if (stap.pakken) {
      var lijst = maak('ul', { class: 'pakken' });
      stap.pakken.forEach(function (p) { lijst.append(maak('li', { tekst: p })); });
      kaart.append(uitklap('Wat kun je pakken?', basis + '-p', lijst));
    }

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
      dagdoelEl.append(maak('li', {}, maak('b', { tekst: doelTekst(d) }), 'over de hele dag'));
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
    kop.append(dagdoelEl);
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

  // ---------- Bewegen: agenda of logboek ----------

  var B = INHOUD.bewegen;
  var DSLEUTEL = 'teamgids.deel.v1';
  var deel = lees(DSLEUTEL, 'agenda') === 'logboek' ? 'logboek' : 'agenda';
  var deelKnoppen = doc.querySelectorAll('#b-wissel button');

  // ---------- De gedeelde opslag ----------
  //
  // Staat er in inhoud.js een adres bij 'koppeling', dan gaan de agenda en (als de speler
  // dat aanzet) het logboek naar het Google Sheet van de club. Elk bericht krijgt de naam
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

  // De agenda en het logboek delen kan pas als naam en teamcode bekend zijn.
  function opSlot() { return !!ADRES && !(ik && ik.naam && ik.code); }
  function magOverzicht() { return !!(ADRES && ik && ik.naam && ik.code && ik.begeleider && ik.bcode); }

  function toonDeel(naam) {
    if (naam === 'overzicht' && !magOverzicht()) naam = 'agenda';
    deel = naam;
    bewaar(DSLEUTEL, naam);
    ['agenda', 'logboek', 'overzicht'].forEach(function (d) { $('#deel-' + d).hidden = d !== naam; });
    deelKnoppen.forEach(function (k) {
      if (k.dataset.deel === 'overzicht') k.hidden = !magOverzicht();
      k.setAttribute('aria-pressed', String(k.dataset.deel === naam));
    });
    if (naam === 'agenda') tekenAgenda(); else if (naam === 'logboek') tekenLogboek(); else tekenOverzicht();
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
    tekenAgenda();
    meld('De teamcode klopt niet meer. Vul hem opnieuw in.');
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

  // Zet in het formulier wat al bekend is.
  function vulWieForm() {
    if (ik) {
      $('#wie-naam').value = ik.naam || '';
      $('#wie-begeleider').checked = !!ik.begeleider;
      $('#wie-code').value = ik.code || '';
      $('#wie-bcode').value = ik.bcode || '';
    }
    $('#wie-code-vak').hidden = !ADRES;
    $('#wie-bcode-vak').hidden = !(ADRES && $('#wie-begeleider').checked);
  }

  function tekenWie() {
    var bekend = !!(ik && ik.naam) && !opSlot();
    $('#wie-form').hidden = bekend;
    $('#k-wie').textContent = bekend ? 'Jij' : 'Wie ben je?';
    if (!bekend) vulWieForm();
    var nu = $('#wie-nu');
    nu.hidden = !bekend;
    nu.textContent = '';
    if (bekend) {
      nu.append('Je doet mee als ', maak('b', { tekst: ik.naam }),
        ik.begeleider ? ' (begeleider). ' : ik.team ? ' (team ' + ik.team + '). ' : '. ',
        maak('button', { type: 'button', class: 'link', tekst: 'Wijzig', onclick: function () {
          $('#wie-form').hidden = false;
          vulWieForm();
          $('#wie-naam').focus();
        } }));
    }
  }

  function vraagNaam() {
    $('#wie-form').hidden = false;
    $('#wie-naam').focus();
    meld('Vul eerst je naam in');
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
    tekenWie();
    // Met een gedeelde opslag is de agenda pas te zien na naam en teamcode.
    var slot = opSlot();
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
    $('#wie-begeleider').addEventListener('change', function () {
      $('#wie-bcode-vak').hidden = !(ADRES && $('#wie-begeleider').checked);
    });

    $('#wie-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var naam = nettoNaam($('#wie-naam').value);
      // 'naam in {}': woorden als 'constructor' zou de app voor een reactie aanzien.
      if (!naam || naam in {}) { meld('Vul je voornaam in'); return; }
      var nieuw = { naam: naam, begeleider: $('#wie-begeleider').checked };
      if (!ADRES) {
        ik = nieuw;
        bewaar(WSLEUTEL, ik);
        tekenAgenda();
        return;
      }

      nieuw.code = $('#wie-code').value.trim();
      nieuw.bcode = nieuw.begeleider ? $('#wie-bcode').value.trim() : '';
      if (!nieuw.code) { meld('Vul de teamcode in'); return; }
      if (nieuw.begeleider && !nieuw.bcode) { meld('Vul de begeleiderscode in'); return; }
      var knop = $('#wie-knop');
      knop.disabled = true;
      // De codes worden eerst bij de opslag nagevraagd; pas als ze kloppen worden ze onthouden.
      vraag({ soort: 'haal', naam: nieuw.naam, code: nieuw.code, bcode: nieuw.bcode }).then(function (a) {
        if (nieuw.begeleider && !a.begeleider) { meld(foutTekst({ fout: 'begeleider' })); return; }
        nieuw.team = a.team || '';
        ik = nieuw;
        bewaar(WSLEUTEL, ik);
        onthoud(a);
        toonDeel('agenda');
      }).catch(function (f) { meld(foutTekst(f)); }).then(function () { knop.disabled = false; });
    });

    // Terug in de app (bijvoorbeeld na WhatsApp): haal op wat anderen intussen hebben gedaan.
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden || !ADRES) return;
      werkGedeeldLogBij();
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
      maak('li', {}, maak('span', { class: 'punt met', tekst: '4' }), 'komen, met begeleider'),
      maak('li', {}, maak('span', { class: 'punt zonder', tekst: '2' }), 'komen, nog geen begeleider'));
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
  function hoeveel(r) {
    return r.sets + ' × ' + r.aantal + ' ' + (r.eenheid === 'herhalingen' ? 'herh.' : r.eenheid === 'seconden' ? 'sec' : r.eenheid);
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

  function tekenHistorie(lijst) {
    var doel = B.weekdoel;
    var staven = $('#staven');
    staven.textContent = '';
    var band = maak('span', { class: 'band' });
    // Het tekenvlak is de hoogte min 16 px boven en 24 px onder (zie .staven in stijl.css).
    band.style.bottom = 'calc(24px + (100% - 40px) * ' + (doel.min / 7) + ')';
    band.style.height = 'calc((100% - 40px) * ' + ((doel.max - doel.min) / 7) + ')';
    staven.append(band);

    var dezeMa = maandag(new Date());
    for (var w = 3; w >= 0; w--) {
      var ma = plus(dezeMa, -7 * w);
      var n = Object.keys(dagenIn(lijst, ma)).length;
      var blok = maak('i');
      blok.style.height = (n / 7 * 100) + '%';
      staven.append(maak('div', { class: 'staaf ' + stand(n) + (w === 0 ? ' huidig' : ''), 'aria-label': 'week ' + weeknr(ma) + ': ' + n + ' dagen' },
        maak('b', { tekst: String(n) }), blok,
        maak('small', { tekst: w === 0 ? 'deze week' : 'week ' + weeknr(ma) })));
    }

    var vak = $('#lijst');
    vak.textContent = '';
    if (!lijst.length) {
      vak.append(maak('p', { class: 'leeg', tekst: 'Nog niets gelogd. Kies hierboven een oefening.' }));
    } else {
      var gesorteerd = lijst.slice().sort(function (a, b) { return a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : (a.id < b.id ? 1 : -1); });
      var laatste = '';
      gesorteerd.slice(0, 20).forEach(function (r) {
        if (r.datum !== laatste) { vak.append(maak('h3', { class: 'dagkop', tekst: dagTekst(r.datum) })); laatste = r.datum; }
        vak.append(maak('div', { class: 'logregel' },
          maak('span', { class: 'wat', tekst: r.naam }),
          maak('span', { class: 'hoe', tekst: hoeveel(r) + ' · zwaarte ' + r.zwaarte }),
          maak('button', { type: 'button', class: 'weg', 'aria-label': r.naam + ' van ' + dagTekst(r.datum) + ' verwijderen', tekst: '×',
            onclick: function () { verwijder(r.id); } })));
      });
      if (gesorteerd.length > 20) {
        vak.append(maak('p', { class: 'klein', tekst: 'En ' + (gesorteerd.length - 20) + ' eerdere. Die staan in de download.' }));
      }
    }
    $('#download').disabled = !lijst.length;
    $('#wis').hidden = !lijst.length;
    // Alleen als het toestel niets kan bewaren (bijvoorbeeld privé surfen) staat er een waarschuwing.
    $('#opslag-noot').hidden = opslagWerkt;
  }

  function tekenLogboek() {
    var lijst = leesLog();
    tekenWeek(lijst);
    tekenHistorie(lijst);
    toonVorige();
    tekenDelen();
    werkGedeeldLogBij();
  }

  // ---------- Logboek delen met de begeleider ----------
  //
  // Alleen met een gedeelde opslag, en alleen als de speler het zelf aanzet. Een regel
  // krijgt 'gedeeld: true' zodra de opslag hem heeft bevestigd; wat nog niet verstuurd is
  // (geen bereik) gaat de volgende keer mee. 'weg' is de lijst van regels die bij de
  // opslag nog verwijderd moeten worden.

  var LDSLEUTEL = 'teamgids.logdelen.v1';
  var logDelen = lees(LDSLEUTEL, null) || {};
  logDelen = { aan: !!logDelen.aan, weg: Array.isArray(logDelen.weg) ? logDelen.weg : [] };
  var delenBezig = false, delenFout = '';

  function nogTeDelen() {
    return logDelen.aan ? leesLog().filter(function (r) { return !r.gedeeld; }) : [];
  }

  function tekenDelen() {
    $('#log-deel').hidden = !ADRES;
    if (!ADRES) return;
    var open = nogTeDelen().length;
    $('#log-delen').checked = logDelen.aan;
    $('#log-delen-stand').textContent = delenFout ? delenFout
      : logDelen.aan ? (open ? 'Nog ' + open + (open === 1 ? ' regel' : ' regels') + ' te versturen.' : 'De begeleider ziet wat je logt.')
      : logDelen.weg.length ? 'Wat je deelde wordt weggehaald.' : '';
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
          return { id: r.id, datum: r.datum, oefening: r.naam, sets: r.sets, aantal: r.aantal, eenheid: r.eenheid, zwaarte: r.zwaarte };
        }) });
      }).then(function () {
        var klaar = open.map(function (r) { return r.id; });
        bewaar(LSLEUTEL, leesLog().map(function (r) {
          if (klaar.indexOf(r.id) >= 0) r.gedeeld = true;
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
    $('#log-delen').addEventListener('change', function () {
      var aan = $('#log-delen').checked;
      var lijst = leesLog();
      if (aan && opSlot()) {
        $('#log-delen').checked = false;
        meld('Vul eerst je naam en de teamcode in bij Agenda');
        return;
      }
      if (aan) {
        // Wat nog op het toestel staat wordt (opnieuw) verstuurd en hoeft dus niet meer weg.
        var hier = lijst.map(function (r) { return r.id; });
        logDelen.weg = logDelen.weg.filter(function (id) { return hier.indexOf(id) < 0; });
        logDelen.aan = true;
        bewaar(LDSLEUTEL, logDelen);
      } else {
        // Stoppen met delen haalt ook weg wat de begeleider al kon zien.
        ookDaarWeg(lijst);
        logDelen.aan = false;
        bewaar(LDSLEUTEL, logDelen);
        bewaar(LSLEUTEL, lijst.map(function (r) { r.gedeeld = false; return r; }));
      }
      delenFout = '';
      tekenDelen();
      werkGedeeldLogBij();
    });
  }

  // ---------- Overzicht voor de begeleider ----------

  function tekenOverzicht() {
    var vak = $('#ov-uit'), standEl = $('#ov-stand');
    var dezeMa = maandag(new Date());
    var weken = [3, 2, 1, 0].map(function (w) { return plus(dezeMa, -7 * w); });
    vak.textContent = '';
    standEl.textContent = 'Het overzicht wordt opgehaald.';

    $('#ov-team').hidden = true;
    vraag({ soort: 'overzicht', sinds: iso(weken[0]) }).then(function (a) {
      var perNaam = {};
      (a.regels || []).forEach(function (r) {
        if (!r.naam || r.naam in {}) return;
        (perNaam[r.naam] = perNaam[r.naam] || []).push(r);
      });
      ovRegels = perNaam;
      tekenOvLijst(weken);
    }).catch(function (f) { standEl.textContent = foutTekst(f); });
  }

  // De keuze 'Beide teams', 'Team 1' of 'Team 2' boven het overzicht.
  var ovTeam = '', ovRegels = {};

  // Het team van een speler: dat van zijn laatst gedeelde regel.
  function teamVanSpeler(regels) {
    var laatste = regels.slice().sort(function (x, y) { return x.datum < y.datum ? 1 : -1; })[0];
    return (laatste && laatste.team) || '';
  }

  function tekenOvLijst(weken) {
    var vak = $('#ov-uit'), standEl = $('#ov-stand'), keus = $('#ov-team');
    var alleNamen = Object.keys(ovRegels).sort(function (x, y) { return x.localeCompare(y, 'nl'); });
    var teams = {};
    alleNamen.forEach(function (n) { var t = teamVanSpeler(ovRegels[n]); if (t) teams[t] = true; });
    if (!teams[ovTeam]) ovTeam = '';

    // De keuze staat er alleen als er spelers van beide teams delen.
    keus.textContent = '';
    keus.hidden = !(teams['1'] && teams['2']);
    [['', 'Beide teams'], ['1', 'Team 1'], ['2', 'Team 2']].forEach(function (k) {
      keus.append(maak('button', { type: 'button', class: 'chip', 'aria-pressed': String(ovTeam === k[0]), tekst: k[1],
        onclick: function () { ovTeam = k[0]; tekenOvLijst(weken); } }));
    });

    var namen = alleNamen.filter(function (n) { return !ovTeam || teamVanSpeler(ovRegels[n]) === ovTeam; });
    vak.textContent = '';
    if (!namen.length) {
      standEl.textContent = 'In de laatste vier weken heeft nog niemand een logboek gedeeld.';
      return;
    }
    standEl.textContent = (namen.length === 1 ? '1 speler deelt' : namen.length + ' spelers delen') + ' een logboek' +
      (ovTeam ? ' in team ' + ovTeam : '') + '.';
    var perNaam = ovRegels;

    var kop = maak('div', { class: 'ov-rij ov-kop', 'aria-hidden': 'true' }, maak('span'));
    weken.forEach(function (ma, i) { kop.append(maak('span', { tekst: i === 3 ? 'nu' : 'wk ' + weeknr(ma) })); });
    vak.append(kop);

    namen.forEach(function (naam, nr) {
      var regels = perNaam[naam].sort(function (x, y) { return x.datum < y.datum ? 1 : -1; });
      var id = 'ov-' + nr;
      var detail = maak('div', { class: 'extra', id: id, hidden: true });
      var knop = maak('button', { type: 'button', class: 'ov-naam', 'aria-expanded': 'false', 'aria-controls': id,
        onclick: function () {
          var open = detail.hidden;
          detail.hidden = !open;
          knop.setAttribute('aria-expanded', String(open));
        } },
        maak('span', { class: 'pn' }, naam, teamVanSpeler(regels) ? teamLabel(teamVanSpeler(regels)) : null,
          maak('span', { class: 'pp', tekst: 'laatst ' + dagTekst(regels[0].datum) })));
      var rij = maak('div', { class: 'ov-rij' }, knop);
      weken.forEach(function (ma, i) {
        var n = Object.keys(dagenIn(regels, ma)).length;
        rij.append(maak('span', { class: 'ov-cel ' + stand(n), 'aria-label': (i === 3 ? 'deze week' : 'week ' + weeknr(ma)) + ': ' + n + (n === 1 ? ' dag' : ' dagen'), tekst: String(n) }));
      });

      var laatste = '';
      regels.forEach(function (r) {
        if (r.datum !== laatste) { detail.append(maak('h3', { class: 'dagkop', tekst: dagTekst(r.datum) })); laatste = r.datum; }
        detail.append(maak('div', { class: 'logregel' },
          maak('span', { class: 'wat', tekst: r.oefening }),
          maak('span', { class: 'hoe', tekst: hoeveel(r) + ' · zwaarte ' + r.zwaarte })));
      });
      vak.append(rij, detail);
    });
  }

  // Een klein label met het team achter een naam.
  function teamLabel(team) {
    return maak('span', { class: 'teamlabel t' + team, tekst: 'team ' + team });
  }

  // Het formulier

  var keuze = { oefening: null, sets: 3, aantal: 10, zwaarte: 5 };
  var uitvoer = {};

  function oefening(id) {
    return B.oefeningen.filter(function (o) { return o.id === id; })[0];
  }

  function laatsteVan(id) {
    var gevonden = null;
    leesLog().forEach(function (r) {
      if (r.oefening === id && (!gevonden || r.datum > gevonden.datum || (r.datum === gevonden.datum && r.id > gevonden.id))) gevonden = r;
    });
    return gevonden;
  }

  function toonVorige() {
    var v = keuze.oefening && laatsteVan(keuze.oefening);
    var p = $('#vorige');
    p.hidden = !v;
    if (v) p.textContent = 'Vorige keer (' + dagTekst(v.datum) + '): ' + hoeveel(v) + ' · zwaarte ' + v.zwaarte;
  }

  function kies(id) {
    var o = oefening(id), v = laatsteVan(id);
    keuze.oefening = id;
    keuze.sets = v ? v.sets : o.sets;
    keuze.aantal = v ? v.aantal : o.aantal;
    uitvoer.sets.textContent = keuze.sets;
    uitvoer.aantal.textContent = keuze.aantal;
    uitvoer.aantalNaam.textContent = o.eenheid.charAt(0).toUpperCase() + o.eenheid.slice(1);
    toonVorige();
  }

  function teller(naam, veld, label) {
    function stap(richting) {
      var o = oefening(keuze.oefening);
      var grootte = veld === 'aantal' ? (o.stap || 1) : 1;
      keuze[veld] = Math.max(1, Math.min(999, keuze[veld] + richting * grootte));
      uit.textContent = keuze[veld];
    }
    var uit = maak('output', { 'aria-live': 'polite', tekst: String(keuze[veld]) });
    var kop = maak('span', { class: 'naam', tekst: naam });
    uitvoer[veld] = uit;
    if (veld === 'aantal') uitvoer.aantalNaam = kop;
    return maak('div', { class: 'teller', role: 'group', 'aria-label': label },
      kop,
      maak('div', { class: 'rij' },
        maak('button', { type: 'button', 'aria-label': label + ' omlaag', tekst: '−', onclick: function () { stap(-1); } }),
        uit,
        maak('button', { type: 'button', 'aria-label': label + ' omhoog', tekst: '+', onclick: function () { stap(1); } })));
  }

  function zwaarteTekst() {
    var w = B.zwaarte || [];
    $('#zwaarte-uit').textContent = keuze.zwaarte + (w[keuze.zwaarte - 1] ? ' · ' + w[keuze.zwaarte - 1] : '');
  }

  function bouwLogboek() {
    $('#tellers').append(teller('Sets', 'sets', 'Sets'), teller('Herhalingen', 'aantal', 'Aantal per set'));

    B.oefeningen.forEach(function (o, i) {
      var invoer = maak('input', { type: 'radio', name: 'oefening', value: o.id, checked: i === 0 });
      invoer.addEventListener('change', function () { kies(o.id); });
      $('#oefeningen').append(maak('label', { class: 'optie' }, invoer, maak('span', { tekst: o.naam })));
    });
    kies(B.oefeningen[0].id);

    var schuif = $('#zwaarte');
    schuif.addEventListener('input', function () { keuze.zwaarte = Number(schuif.value); zwaarteTekst(); });
    zwaarteTekst();

    var datum = $('#datum');
    datum.value = datum.max = iso(new Date());

    $('#logform').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var vandaag = iso(new Date());
      var dag = /^\d{4}-\d{2}-\d{2}$/.test(datum.value) && datum.value <= vandaag ? datum.value : vandaag;
      var o = oefening(keuze.oefening);
      var lijst = leesLog();
      // Naam en eenheid gaan mee in de regel, zodat het logboek blijft kloppen als de oefeningenlijst later verandert.
      lijst.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), datum: dag, oefening: o.id, naam: o.naam, eenheid: o.eenheid,
        sets: keuze.sets, aantal: keuze.aantal, zwaarte: keuze.zwaarte });
      bewaar(LSLEUTEL, lijst);
      tekenLogboek();
      meld(o.naam + ' gelogd');
    });

    $('#download').addEventListener('click', function () {
      var regels = ['datum;oefening;sets;aantal;eenheid;zwaarte'];
      leesLog().slice().sort(function (a, b) { return a.datum < b.datum ? -1 : 1; }).forEach(function (r) {
        regels.push([r.datum, '"' + String(r.naam).replace(/"/g, '""') + '"', r.sets, r.aantal, r.eenheid, r.zwaarte].join(';'));
      });
      var url = URL.createObjectURL(new Blob(['﻿' + regels.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      var a = maak('a', { href: url, download: 'logboek-' + iso(new Date()) + '.csv' });
      doc.body.append(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });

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
  bouwAgenda();
  bouwLogboek();
  bouwDelen();
  toon(location.hash === '#bewegen' ? 'bewegen' : 'voeding', false);
  window.addEventListener('load', bouwPad);

  // Offline gebruik: alleen als de gids op een website staat (niet als los bestand).
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
