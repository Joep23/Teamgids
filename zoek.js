// De zoeker van de Teamgids. Werkt op het toestel zelf: geen internet, geen taalmodel.
//
// De opzet is afgekeken van zoekmachines als Meilisearch, Algolia en Typesense:
//   - een woordindex (elk woord wijst naar de producten waarin het staat);
//   - tikfouten: één letter verschil vanaf 5 letters, twee vanaf 9; bij één letter moet de
//     eerste letter kloppen; twee verwisselde letters tellen als één fout;
//   - alleen het laatste zoekwoord mag een begin van een woord zijn (je bent nog aan het typen);
//   - losse woorden worden ook aaneen geprobeerd ('pinda kaas') en andersom ('zilvervliesrijst');
//   - worden niet alle woorden gevonden, dan volgen de producten waarin er één ontbreekt;
//   - de volgorde hangt af van: hoe goed de woorden passen, de bron, hoe dicht de woorden bij
//     elkaar staan, hoe kort de naam is, en als laatste hoe vaak een product gescand is.
//
// Hoe goed één woord past (lager is beter):
//   0     precies het woord, ook als enkelvoud, meervoud of buiging ('bananen', 'magere')
//   0,5   het laatste deel van een samenstelling ('volkorenBROOD'), behalve bij geenSoort
//   0,75  een verbeterde tikfout: het getypte woord komt (bijna) niet voor, een woord dat er
//         één letter van afwijkt wel ('spagetti' -> 'spaghetti')
//   1     het begin van een woord, bij het laatste zoekwoord dat zelf nog geen woord is ('kwar' -> 'kwark')
//   1,5   het begin van een samenstelling ('kip' in 'kipfilet')
//   3     ergens midden in een woord, of een samenstelling uit geenSoort ('aardAPPEL')
//   3,5   een tikfout zonder duidelijke verbetering; 3,75 een tikfout in een half getypt woord
// Erbij komt 0,5 voor een synoniem, 0,25 voor een woord uit een andere naam van hetzelfde
// product, en 1,5 voor een woord dat niet het product zelf is: het merk, of een voorvoegsel
// met een streepje ('appel-' in 'Cake, appel-').
//
// De score van een product = 2 x de som hiervan
//   + 8 per zoekwoord dat ontbreekt
//   + de rang van de bron (dagboek 0, NEVO 1, Open Food Facts 2)
//   + bijsturing: bereid -0,5; babyvoeding +1,5; glutenvrij +0,5; 'zonder X' +2; 'met X' +1,5;
//     woorden ver uit elkaar tot +1; 0,1 per extra woord in de naam (hooguit 0,5);
//     0,1 per voorvoegsel met een streepje; in een NEVO-naam niet vooraan +0,75;
//     de hele naam is precies de zoekopdracht -0,25.
// Een product uit de basis kan ook namen hebben waaronder het team het kent (p.namen, zoals
// 'Volkorenbrood' bij 'Tarwebrood volkoren gem v fijn en grof'). Die tellen als de naam zelf:
// de plek, de lengte en 'zonder/met' gaan dan over de naam die het best past. Getoond wordt
// altijd p.naam.
//
// Instellingen (inhoud.js, voeding.zoeken): synoniemen, geenSoort, bovenaan.
// Testen: node tests/test_zoeker.js

(function (wereld) {
  'use strict';

  // Kleine letters, zonder accenten, apostrofs en leestekens: 'Knäckebröd' wordt 'knackebrod',
  // "pinda's" wordt 'pindas'.
  function kaal(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  var BEREID = /\b(gekookte?|bereide?|gebakken|gegrilde?|gestoomde?|gepocheerde?|geroosterde?)\b/;
  var NICHE = /\b(zuigelingenvoeding|opvolgmelk|babyvoeding|baby|sondevoeding|orisel|nutrilon)\b/;
  var STOP = ['met', 'en', 'van', 'de', 'het', 'een', 'in', 'op', 'voor', 'of', 'per'];
  // Staat een van deze woorden kort voor het gevonden woord, dan gaat de naam er niet over
  // ('zonder zout', 'nasi met ei', 'tonijn in water', 'zalm en komkommer').
  var VOORZETSEL = ['zonder', 'z', 'met', 'm', 'in', 'en'];
  var BIJVOEGLIJK = ['mager', 'halfvol', 'vol', 'wit', 'bruin', 'rood', 'groen', 'geel', 'zwart', 'zoet', 'zuur',
    'licht', 'vers', 'rauw', 'jong', 'oud', 'belegen', 'gekookt', 'gebakken', 'gerookt', 'gegrild', 'gedroogd',
    'gezouten', 'ongezouten', 'plantaardig', 'griek', 'turks', 'frans', 'mild', 'pittig', 'puur', 'krokant', 'zacht', 'hard'];

  // Een woord met een streepje erachter is een voorvoegsel van het hoofdwoord (het eerste woord):
  // 'Rijst zilvervlies- gekookt' is zilvervliesrijst, 'Cake, appel- met roomboter' is appelcake.
  var STREEPJE = /((?:[a-z0-9À-ɏ]+-)+)(?=[\s,;)\/]|$)/g;
  // Woorden met een streepje ertussen, verderop in de naam, zijn ook voorvoegsels:
  // 'Taart appel-noten' is een taart, 'Tosti ham-kaas' een tosti.
  var KOPPEL = /[a-z0-9À-ɏ]+(?:-[a-z0-9À-ɏ]+)+/g;

  // Enkelvoud, meervoud en buiging van een woord.
  function vormen(woord) {
    var uit = [], n = woord.length;
    function erbij(x) { if (x && x.length > 1 && x !== woord && uit.indexOf(x) < 0) uit.push(x); }
    // Een enkelvoud met zijn andere meervoud erbij: 'aardappels' vindt ook 'aardappelen'.
    function enkelvoud(x) { erbij(x); if (x.length > 3) { erbij(x + 'en'); erbij(x + 's'); } }
    if (/en$/.test(woord) && n > 4) {
      var stam = woord.slice(0, -2);
      enkelvoud(stam);                                            // aardappelen -> aardappel
      enkelvoud(stam.replace(/([aeou])([^aeiou])$/, '$1$1$2'));   // bananen -> banaan
      enkelvoud(stam.replace(/([^aeiou])\1$/, '$1'));             // bollen -> bol
      if (/eren$/.test(woord)) erbij(woord.slice(0, -4));         // eieren -> ei
    }
    if (/jes$/.test(woord) && n > 5) erbij(woord.slice(0, -3));        // broodjes -> brood
    if (/s$/.test(woord) && n > 3) enkelvoud(woord.slice(0, -1));      // appels -> appel
    if (/e$/.test(woord) && n > 3) {                                    // magere -> mager, witte -> wit, rode -> rood
      erbij(woord.slice(0, -1));
      if (/([^aeiou])\1e$/.test(woord)) erbij(woord.slice(0, -2));
      erbij(woord.slice(0, -1).replace(/([aeou])([^aeiou])$/, '$1$1$2'));
    }
    if (n > 3 && !/(en|s|e)$/.test(woord)) { erbij(woord + 'en'); erbij(woord + 's'); }   // aardappel -> aardappelen
    // Buiging alleen bij bijvoeglijke naamwoorden; anders wordt 'banaan' ook 'banane'.
    if (BIJVOEGLIJK.indexOf(woord) >= 0) {
      erbij(woord + 'e');                                                 // mager -> magere
      if (/[^aeiou][aeiou][^aeiouwy]$/.test(woord)) erbij(woord + woord.slice(-1) + 'e');   // wit -> witte
      erbij(woord.replace(/([aeou])\1([^aeiou])$/, '$1$2e'));             // rood -> rode
    }
    return uit;
  }

  // Scheelt a hooguit 'max' letters met b (weglaten, toevoegen, vervangen of omwisselen)?
  function bijna(a, b, max) {
    var la = a.length, lb = b.length, i, j;
    if (Math.abs(la - lb) > max) return false;
    var twee = null, een = [], nu;
    for (j = 0; j <= lb; j++) een[j] = j;
    for (i = 1; i <= la; i++) {
      nu = [i];
      var laagste = i;
      for (j = 1; j <= lb; j++) {
        var x = Math.min(een[j] + 1, nu[j - 1] + 1, een[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (twee && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) x = Math.min(x, twee[j - 2] + 1);
        nu[j] = x;
        if (x < laagste) laagste = x;
      }
      if (laagste > max) return false;
      twee = een;
      een = nu;
    }
    return een[lb] <= max;
  }

  function maak(inst) {
    inst = inst || {};
    var DB = [];
    var WOORDEN = new Map();   // woord -> { naam: [...], bij: [...], ook: [...], vast: waar als het in dagboek of NEVO staat }
    var WOORDLIJST = [];

    // Synoniemen: elk woord uit een groep wijst naar de andere woorden in die groep.
    var SYN = {};
    (inst.synoniemen || []).forEach(function (groep) {
      var woorden = groep.map(kaal);
      woorden.forEach(function (w) {
        SYN[w] = (SYN[w] || []).concat(woorden.filter(function (x) { return x !== w; }));
      });
    });

    // NEVO kort 'zonder' af tot 'z': wie 'zonder' typt, vindt die namen ook.
    SYN.zonder = (SYN.zonder || []).concat(['z']);

    // geenSoort: samenstellingen die géén soort van het laatste woord zijn ('aardappel' is geen appel).
    var GEEN = {};
    Object.keys(inst.geenSoort || {}).forEach(function (kop) {
      GEEN[kaal(kop)] = (inst.geenSoort[kop] || []).map(kaal);
    });

    function registreer(woord, p, soort, vast) {
      var e = WOORDEN.get(woord);
      if (!e) { e = { naam: [], bij: [], anders: [], ook: [], vast: false }; WOORDEN.set(woord, e); WOORDLIJST.push(woord); }
      e[soort].push(p);
      if (vast && soort !== 'ook') e.vast = true;
    }

    // In hoeveel productnamen staat dit woord?
    function aantalMet(woord) {
      var e = WOORDEN.get(woord);
      return e ? e.naam.length + e.bij.length + e.anders.length : 0;
    }

    // Zet een product klaar om te doorzoeken. rang 0 = dagboek, 1 = NEVO, 2 = Open Food Facts.
    function voegToe(p, rang) {
      var naam = kaal(p.naam);
      var vast = rang <= 1;
      p.id = DB.length;
      p.rang = rang;
      p.woorden = naam.split(' ').filter(Boolean);
      p.bereid = BEREID.test(naam);
      p.niche = (NICHE.test(naam) ? 1.5 : 0) + (/glutenvrij/.test(naam) ? 0.5 : 0);

      // Voorvoegsels met een streepje (alleen in dagboek en NEVO, daar is het een vaste schrijfwijze).
      var bij = {}, hoofd = p.woorden[0], m;
      p.samen = null;
      if (vast && p.naam.indexOf('-') >= 0) {
        STREEPJE.lastIndex = 0;
        var ruw = String(p.naam).toLowerCase();
        while ((m = STREEPJE.exec(ruw))) {
          kaal(m[1]).split(' ').forEach(function (deel) {
            if (!deel || deel === hoofd) return;
            bij[deel] = true;
            // De samenstelling zelf wordt ook vindbaar: 'bloem-' bij 'Kool' geeft 'bloemkool'.
            var samen = deel + hoofd;
            if (!p.samen) p.samen = {};
            if (!p.samen[samen]) { p.samen[samen] = true; registreer(samen, p, 'naam', vast); }
          });
        }
        KOPPEL.lastIndex = 0;
        while ((m = KOPPEL.exec(ruw))) {
          if (m.index === 0) continue;   // 'Kip-kerriesalade': het eerste woord blijft het hoofdwoord
          kaal(m[0]).split(' ').forEach(function (deel) { if (deel && deel !== hoofd) bij[deel] = true; });
        }
      }

      p.soorten = Object.keys(bij).length;   // hoeveel voorvoegsels: 'Pinda's suiker-' is een bijzondere soort pinda
      p.woorden.forEach(function (w, i) {
        if (p.woorden.indexOf(w) === i) registreer(w, p, bij[w] ? 'bij' : 'naam', vast);
      });
      // Namen waaronder het team het product kent, tellen als de naam zelf; andere namen van
      // hetzelfde product ('Bananen' bij 'Banaan') bijna; het merk telt minder zwaar.
      p.varianten = [p.woorden];
      (p.namen || []).forEach(function (naam) {
        ookBekendAls(p, naam, true);
        var v = kaal(naam).split(' ').filter(Boolean);
        if (v.length) p.varianten.push(v);
      });
      (p.ook || []).forEach(function (naam) { ookBekendAls(p, naam); });
      kaal(p.merk || '').split(' ').forEach(function (w, i, alle) {
        if (w && p.woorden.indexOf(w) < 0 && alle.indexOf(w) === i) registreer(w, p, 'ook', false);
      });
      DB.push(p);
      SLEUTELS.set(sleutelVan(p), p);
    }

    // Een vaste sleutel per product, om het later terug te vinden (bijvoorbeeld 'laatst bekeken').
    // Een id kan veranderen als de databank opnieuw wordt gebouwd; bron, code, naam en merk niet.
    var SLEUTELS = new Map();
    function sleutelVan(p) {
      return [p.herkomst || 'basis', p.code || '', p.naam, p.merk || ''].join('|');
    }
    function vind(sleutel) { return SLEUTELS.get(sleutel) || null; }

    // Een andere naam voor een product dat er al in staat: de NEVO-naam 'Kwark volle' bij het
    // dagboekproduct 'Kwark', zodat 'volle kwark' het ook vindt.
    // Ook hier geldt: een woord met een streepje is een voorvoegsel ('rijst-' in 'Wafel rijst-
    // naturel z zout' maakt van een rijstwafel geen rijst), en wat na 'z', 'm' of 'in' komt hoort
    // niet bij het product zelf (de rijstwafel is geen zout).
    function ookBekendAls(p, naam, alsNaam) {
      var bij = {}, m, ruw = String(naam).toLowerCase();
      if (ruw.indexOf('-') >= 0) {
        STREEPJE.lastIndex = 0;
        while ((m = STREEPJE.exec(ruw))) kaal(m[1]).split(' ').forEach(function (deel) { bij[deel] = true; });
        KOPPEL.lastIndex = 0;
        while ((m = KOPPEL.exec(ruw))) if (m.index > 0) kaal(m[0]).split(' ').forEach(function (deel) { bij[deel] = true; });
      }
      var woorden = kaal(naam).split(' ');
      for (var i = 0; i < woorden.length; i++) {
        var w = woorden[i];
        if (VOORZETSEL.indexOf(w) >= 0) break;
        if (!w || woorden.indexOf(w) !== i || p.woorden.indexOf(w) >= 0) continue;
        var soort = bij[w] && i > 0 ? 'bij' : alsNaam ? 'naam' : 'anders';
        var e = WOORDEN.get(w);
        if (e && e[soort].indexOf(p) >= 0) continue;
        registreer(w, p, soort, p.rang <= 1);
      }
    }

    // Alle woorden uit de index die bij één zoekwoord passen, met hun score.
    // laatste: het laatste zoekwoord (mag een begin van een woord zijn); meer: er zijn meer zoekwoorden.
    function woordTreffers(q, laatste, meer) {
      var vormenVan = [{ v: q, plus: 0, alles: true, basis: q }];
      vormen(q).forEach(function (v) { vormenVan.push({ v: v, plus: 0, alles: false, basis: q }); });
      (SYN[q] || []).forEach(function (s) {
        vormenVan.push({ v: s, plus: 0.5, alles: true, basis: s });
        vormen(s).forEach(function (v) { vormenVan.push({ v: v, plus: 0.5, alles: false, basis: s }); });
      });
      // Alleen een bestaand woord kan het hoofd van een samenstelling zijn: 'brood' wel, het
      // half getypte 'bana' niet (anders vindt het 'guanabana').
      vormenVan.forEach(function (k) { k.woord = WOORDEN.has(k.v); });

      // Is w een samenstelling die geen soort van het zoekwoord is ('aardappelen' bij 'appel' of 'appels')?
      function geenSoort(k, w) {
        return Object.keys(GEEN).some(function (kop) {
          return (k.v.startsWith(kop) || k.basis.startsWith(kop)) && GEEN[kop].some(function (x) { return w.startsWith(x); });
        });
      }

      // Is dit het voorste deel van een samenstelling? Zelf een woord, eventueel met een tussenletter
      // ('komijne' in 'komijnekaas', 'kippen' in 'kippenei').
      function isDeel(x) {
        return WOORDEN.has(x) || (x.length > 3 && /[esn]$/.test(x) && WOORDEN.has(x.slice(0, -1))) ||
          (x.length > 4 && /en$/.test(x) && WOORDEN.has(x.slice(0, -2)));
      }

      var uit = new Map();
      function zet(w, s) { var o = uit.get(w); if (o === undefined || s < o) uit.set(w, s); }

      vormenVan.forEach(function (k) { if (k.woord) zet(k.v, k.plus); });
      var direct = uit.size > 0;
      var begin = false;   // is het zoekwoord het begin van een gangbaar woord (nog aan het typen)?
      var minBegin = laatste && meer ? 2 : 3;
      var eq = WOORDEN.get(q);
      var afgemaakt = !!eq && (eq.vast || eq.naam.length + eq.bij.length >= 20);   // q is zelf een gangbaar woord
      var vaag = q.length >= 9 ? 2 : q.length >= 5 ? 1 : 0;
      var buren = [];

      for (var i = 0; i < WOORDLIJST.length; i++) {
        var w = WOORDLIJST[i];
        for (var j = 0; j < vormenVan.length; j++) {
          var k = vormenVan[j], v = k.v, s = -1;
          if (w.length <= v.length) continue;
          if (k.woord && w.length - v.length >= 3 && v.length >= 2 && w.endsWith(v) &&
              (v.length >= 5 || isDeel(w.slice(0, w.length - v.length)))) {
            s = geenSoort(k, w) ? 3 : 0.5;                                              // volkorenBROOD
          } else if (k.alles && v.length >= minBegin && w.startsWith(v)) {
            s = laatste && !(afgemaakt && v === q) ? 1 : (laatste || WOORDEN.has(w.slice(v.length))) ? 1.5 : 3;   // KWARk, KIPfilet
            if (v === q && !begin) { var eb = WOORDEN.get(w); begin = eb.vast || eb.naam.length + eb.bij.length >= 5; }
          } else if (k.alles && v.length >= 3 && w.indexOf(v) > 0) s = 3;
          if (s >= 0) zet(w, s + k.plus);
        }
        // Een tikfout. Bij één letter verschil moet de eerste letter kloppen.
        if (vaag && w !== q && Math.abs(w.length - q.length) <= vaag && (vaag > 1 || w[0] === q[0])) {
          var nu = uit.get(w);
          if ((nu === undefined || nu > 0.75) && bijna(q, w, vaag)) buren.push(w);
        }
      }
      if (uit.size > 0) direct = true;

      // Verbeteren: komt het getypte woord (bijna) niet voor en een buurwoord ruim wel, dan is dat
      // waarschijnlijk bedoeld ('spagetti' -> 'spaghetti'). Anders blijft het een gewone tikfout,
      // en die telt alleen mee als het woord zelf niets oplevert.
      // Is het zoekwoord het begin van een bestaand woord ('volkorenbr'), dan ben je waarschijnlijk
      // nog aan het typen: de verbetering telt dan net iets minder dan het afmaken van het woord.
      var eigen = aantalMet(q);
      var verbeterd = [];
      buren.forEach(function (w) {
        var e = WOORDEN.get(w), n = e.naam.length + e.bij.length;
        if ((e.vast || n >= 5) && n >= 10 * Math.max(eigen, 0.5) && eigen <= 10 && (eigen === 0 || bijna(q, w, 1))) {
          zet(w, laatste && begin ? 1.25 : 0.75);
          if (!(laatste && begin)) verbeterd.push(w);
        } else if (!direct) zet(w, 3.5);
      });

      // Nog niets gevonden bij een half getypt woord: een tikfout in het begin van een woord.
      if (laatste && !uit.size && q.length >= 5) {
        for (i = 0; i < WOORDLIJST.length; i++) {
          w = WOORDLIJST[i];
          if (w.length <= q.length || w[0] !== q[0]) continue;
          if (bijna(q, w.slice(0, q.length), 1) || bijna(q, w.slice(0, q.length - 1), 1) || bijna(q, w.slice(0, q.length + 1), 1)) zet(w, 3.75);
        }
      }
      return { treffers: uit, direct: direct, verbeterd: verbeterd };
    }

    // Is het product met dit hoofdwoord door een voorvoegsel met een streepje iets anders geworden?
    // ('Pasta noten-' is notenpasta, en die staat bij pasta in geenSoort.)
    function geenSoortNaam(p, w) {
      if (!p.samen || !GEEN[w] || p.woorden[0] !== w) return false;
      return Object.keys(p.samen).some(function (sam) {
        return GEEN[w].some(function (x) { return sam.startsWith(x); });
      });
    }

    // Per product: hoeveel zoekwoorden erin voorkomen, hoe goed, en met welk woord.
    function zoekWoorden(woorden) {
      var acc = new Map();          // id -> { n, som, w: [woord per zoekwoord] }
      var alleDirect = true, verbeterd = [], treffersPerWoord = [];
      woorden.forEach(function (q, nr) {
        var r = woordTreffers(q, nr === woorden.length - 1, woorden.length > 1);
        treffersPerWoord.push(r.treffers);
        if (!r.direct) alleDirect = false;
        verbeterd = verbeterd.concat(r.verbeterd);
        var best = new Map();       // id -> [score, woord]
        function neem(p, s, w) { var o = best.get(p.id); if (o === undefined || s < o[0]) best.set(p.id, [s, w]); }
        r.treffers.forEach(function (s, w) {
          var e = WOORDEN.get(w);
          // 'Pasta duo- m chocolade' heet wel 'Pasta', maar duopasta is geen pasta (geenSoort).
          e.naam.forEach(function (p) { neem(p, s < 3 && geenSoortNaam(p, w) ? 3 : s, w); });
          e.anders.forEach(function (p) { neem(p, s + (s <= 0.5 ? 0.25 : 1), w); });
          e.bij.forEach(function (p) { neem(p, s + 1.5, w); });
          e.ook.forEach(function (p) { neem(p, s + 1.5, w); });
        });
        best.forEach(function (sw, id) {
          var a = acc.get(id);
          if (!a) { a = { n: 0, som: 0, w: [] }; acc.set(id, a); }
          a.n++;
          a.som += sw[0];
          a.w[nr] = sw[1];
        });
      });
      return { acc: acc, aantal: woorden.length, alleDirect: alleDirect, verbeterd: verbeterd, treffers: treffersPerWoord };
    }

    // Een samenstelling in twee woorden die allebei in de index staan, elk minstens 4 letters
    // ('zilvervliesrijst' -> 'zilvervlies' + 'rijst'). Bij meer mogelijkheden de meest gelijke verdeling.
    function splits(woord) {
      var beste = null;
      for (var i = 4; i <= woord.length - 4; i++) {
        var a = woord.slice(0, i), b = woord.slice(i);
        if (WOORDEN.has(a) && WOORDEN.has(b) && (!beste || Math.min(a.length, b.length) > Math.min(beste[0].length, beste[1].length))) {
          beste = [a, b];
        }
      }
      return beste;
    }

    // Waar in de naam staat dit woord? Een samenstelling uit een streepje telt als het hoofdwoord (plek 0).
    function plek(p, w) {
      var i = p.woorden.indexOf(w);
      return i < 0 && p.samen && p.samen[w] ? 0 : i;
    }

    // Alle producten die bij de zoekterm passen, de beste eerst.
    // Geeft { lijst, vaag, deels, verbeterd, treft(woord), uitleg }.
    function zoek(term, opties) {
      var leeg = { lijst: [], vaag: false, deels: false, verbeterd: [], treft: function () { return false; } };
      var alle = kaal(term).split(' ').filter(Boolean);
      var woorden = alle.filter(function (w) { return STOP.indexOf(w) < 0; });
      if (!woorden.length) woorden = alle;
      if (!woorden.length) return leeg;

      var kandidaten = new Map();   // id -> { basis, k (aantal gevonden woorden), w: [woorden], mis, som }
      // Neemt de producten over waarin minstens 'minimaal' zoekwoorden staan; geeft terug hoeveel dat er zijn.
      function neemOver(r, plus, minimaal) {
        var aantal = 0;
        r.acc.forEach(function (a, id) {
          if (a.n < minimaal) return;
          aantal++;
          var mis = r.aantal - a.n;
          var basis = 2 * a.som + 8 * mis + plus;
          var o = kandidaten.get(id);
          if (!o || basis < o.basis) kandidaten.set(id, { basis: basis, k: a.n, w: a.w, mis: mis, som: a.som });
        });
        return aantal;
      }

      var hoofd = zoekWoorden(woorden);
      var alleTreffers = hoofd.treffers.slice();
      var vol = neemOver(hoofd, 0, woorden.length);
      var alleDirect = hoofd.alleDirect, verbeterd = hoofd.verbeterd;
      // Losgeschreven samenstelling: 'pinda kaas' ook als 'pindakaas', 'volkoren brood' als 'volkorenbrood'.
      if (woorden.length > 1 && woorden.length <= 3) {
        var aaneenVormen = [woorden.join('')];
        if (woorden.length === 2) aaneenVormen.push(woorden[1] + woorden[0]);   // 'brood volkoren' -> 'volkorenbrood'
        aaneenVormen.forEach(function (vorm, nr) {
          var aaneen = zoekWoorden([vorm]);
          // De omgekeerde vorm alleen als het een bestaand woord is, niet als begin van iets.
          if (nr === 1 && !WOORDEN.has(vorm)) return;
          var nAaneen = neemOver(aaneen, nr ? 0.5 : 0, 1);
          if (nAaneen) {
            vol += nAaneen;
            alleTreffers = alleTreffers.concat(aaneen.treffers);
            if (aaneen.alleDirect) alleDirect = true;
          }
        });
      }
      // Andersom: 'zilvervliesrijst' ook als 'zilvervlies' + 'rijst'.
      if (woorden.length === 1) {
        var delen = splits(woorden[0]);
        if (delen) {
          var los = zoekWoorden(delen);
          var nLos = neemOver(los, 1, 2);
          if (nLos) {
            vol += nLos;
            alleTreffers = alleTreffers.concat(los.treffers);
            if (los.alleDirect) alleDirect = true;
          }
        }
      }
      // Te weinig producten met alle woorden: dan ook de producten waarin er één ontbreekt.
      if (vol < 5 && woorden.length > 1) neemOver(hoofd, 0, woorden.length - 1);

      var uitleg = opties && opties.uitleg ? new Map() : null;
      var gevonden = [];
      kandidaten.forEach(function (c, id) {
        var p = DB[id];
        // De naam die het best past: de naam zelf, of (basis) een naam waaronder het team het
        // product kent, als alle gevonden woorden daarin staan. De kortste wint.
        var naamW = p.woorden, eigenNaam = true, plekken = [], pos0 = -1;
        for (var i = 0; i < c.w.length; i++) {
          if (c.w[i] === undefined) continue;
          var x = plek(p, c.w[i]);
          if (x >= 0) plekken.push(x);
          if (pos0 < 0 && x >= 0) pos0 = x;
        }
        for (var nv = 1; nv < p.varianten.length; nv++) {
          var v = p.varianten[nv], vp = [], alles = true;
          for (i = 0; i < c.w.length && alles; i++) {
            if (c.w[i] === undefined) continue;
            var y = v.indexOf(c.w[i]);
            // Ook een andere vorm van hetzelfde woord ('gekookt' en 'Gekookte aardappelen').
            for (var vi = 0; y < 0 && vi < v.length; vi++) {
              if (vormen(c.w[i]).indexOf(v[vi]) >= 0 || vormen(v[vi]).indexOf(c.w[i]) >= 0) y = vi;
            }
            if (y < 0) alles = false; else vp.push(y);
          }
          if (alles && vp.length && v.length < naamW.length) { naamW = v; eigenNaam = false; plekken = vp; pos0 = vp[0]; }
        }
        var voor = '';
        for (var terug = pos0 - 1; terug >= 0 && terug >= pos0 - 3 && !voor; terug--) {
          if (VOORZETSEL.indexOf(naamW[terug]) >= 0) voor = naamW[terug];
        }
        var extra = Math.max(0, naamW.length - c.k);
        var plus = p.rang + p.niche + 0.1 * Math.min(5, extra) + 0.1 * Math.min(2, eigenNaam ? p.soorten : 0);
        // Bereid gaat voor op rauw, maar alleen bij het product zelf, niet bij een gerecht waar het in zit.
        var bereid = eigenNaam ? p.bereid : BEREID.test(naamW.join(' '));
        if (bereid && ((pos0 === 0 && naamW.length <= 5) || naamW.length <= 3)) plus -= 0.5;
        // 'zonder zout' is juist geen zout; 'nasi met ei' en 'tonijn in water' gaan niet over ei of water.
        if (voor === 'zonder' || voor === 'z') plus += 2;
        else if (voor === 'met' || voor === 'm' || voor === 'in' || voor === 'en') plus += 1.5;
        // Plek in de naam. NEVO zet het product zelf vooraan ('Koekje PiM's sinaasappel' is een koekje);
        // bij merkproducten is dat minder vast, daar telt het licht mee.
        var vooraan = plekken.length ? Math.min.apply(null, plekken) : 0;
        if ((p.rang === 1 || (p.herkomst === 'nevo' && eigenNaam)) && vooraan > 0) plus += 0.75;
        else if (p.rang >= 2) plus += 0.1 * Math.min(3, vooraan);
        // Woorden die ver uit elkaar staan passen minder goed dan woorden naast elkaar.
        if (plekken.length > 1) {
          var span = Math.max.apply(null, plekken) - Math.min.apply(null, plekken);
          plus += Math.min(1, 0.25 * Math.max(0, span - (plekken.length - 1)));
        }
        // De hele naam is precies wat er gezocht werd.
        if (extra === 0 && c.som === 0 && c.mis === 0) plus -= 0.25;
        var score = Math.round((c.basis + plus) * 1000) / 1000;   // afgerond, zodat gelijke scores ook echt gelijk zijn
        if (uitleg) uitleg.set(id, { score: Math.round(score * 100) / 100, woorden: c.basis, rest: Math.round(plus * 100) / 100, via: c.w });
        gevonden.push({ p: p, score: score, eerst: pos0 === 0 ? 1 : 0 });
      });

      gevonden.sort(function (a, b) {
        return a.score - b.score || b.eerst - a.eerst || a.p.rang - b.p.rang || (b.p.nl || 0) - (a.p.nl || 0) ||
          (b.p.scans || 0) - (a.p.scans || 0) || a.p.naam.length - b.p.naam.length || a.p.naam.localeCompare(b.p.naam, 'nl');
      });
      var lijst = gevonden.map(function (g) { return g.p; });
      var scoreVan = new Map();
      gevonden.forEach(function (g) { scoreVan.set(g.p.id, g.score); });
      var besteScore = gevonden.length ? gevonden[0].score : 0;

      // Vaste voorrang uit inhoud.js (voeding.zoeken.bovenaan): bij dit zoekwoord deze producten eerst.
      var bovenaan = inst.bovenaan || {};
      var sleutel = alle.join(' ');
      Object.keys(bovenaan).forEach(function (woord) {
        if (kaal(woord) !== sleutel) return;
        var vooraan = [];
        bovenaan[woord].forEach(function (naam) {
          for (var i = 0; i < lijst.length; i++) {
            if (lijst[i].naam === naam) { vooraan.push(lijst.splice(i, 1)[0]); break; }
          }
        });
        lijst = vooraan.concat(lijst);
      });

      return {
        lijst: lijst,
        // Geen product met alle woorden: wat er staat, past bij een deel van de zoekopdracht.
        deels: lijst.length > 0 && vol === 0,
        // Een woord is alleen via een tikfout gevonden ('Bedoelde je ...?').
        vaag: lijst.length > 0 && vol > 0 && !alleDirect,
        // Woorden waar ook op gezocht is, omdat het getypte woord (bijna) niet voorkomt.
        verbeterd: verbeterd.filter(function (w, i) { return verbeterd.indexOf(w) === i; }),
        // Hoort dit woord uit een productnaam bij de zoekopdracht? (om het vet te zetten)
        treft: function (woord) {
          return kaal(woord).split(' ').some(function (w) {
            return w && alleTreffers.some(function (t) { return t.has(w); });
          });
        },
        uitleg: uitleg,
        // De score van een product in deze uitkomst (lager is beter), en de beste score.
        score: function (p) { return scoreVan.get(p.id); },
        beste: besteScore
      };
    }

    // ---------- Verfijnen ----------
    //
    // Bij een brede zoekopdracht ('kaas': ruim 2.600 producten) een paar woorden om hem preciezer
    // te maken, zoals webwinkels dat doen: de woorden die het vaakst in de namen van de beste
    // resultaten staan ('jong belegen', '30+', 'geiten'). Een tik zet het woord achter de zoekopdracht.
    //
    // Geteld over de beste 300 resultaten. Een woord telt mee als het in minstens 3% (en minstens 5)
    // en hooguit 65% van die namen staat: zeldzamer zegt te weinig, vaker zit bijna overal in. Twee woorden die
    // meestal samen staan ('jong belegen') worden één knop. Niet mee tellen: de zoekwoorden zelf,
    // het merk, verpakkingswoorden en de afkortingen van NEVO.

    var GEEN_VERFIJNING = ['gem', 'p', 'v', 'obv', 'toev', 'g', 'gr', 'gram', 'kg', 'ml', 'cl', 'l', 'liter', 'st', 'stuk',
      'stuks', 'x', 'ca', 'pak', 'zak', 'doos', 'fles', 'blik', 'glas', 'pot', 'beker', 'bak', 'per', 'voor', 'naar', 'uit',
      'aan', 'bij', 'op', 'tot', 'the', 'and', 'with', 'of', 'de', 'du', 'la', 'le', 'les', 'au', 'aux', 'et', 'mit', 'und',
      'ah', 'jumbo', 'lidl', 'aldi', 'plus', 'dirk', 'hoogvliet', 'picnic', 'spar', 'vomar', 'deen', 'coop', 'gwoon', 'nieuw',
      'new', 'original', 'origineel', 'classic', 'klassiek', 'lekker', 'heerlijk', 'smaak', 'flavour', 'flavor', 'bio',
      'biologisch', 'organic', 'naturel', 'nature', 'natural', 'premium', 'mini', 'maxi', 'mega', 'xl', 'xxl', 'edition',
      'limited', 'special', 'pack', 'multipack', 'family', 'party', 'lunch', 'borrel', 'huishoudelijk', 'onbereid',
      'kant', 'klaar', 'diepvries', 'koelvers', 'industrieel', 'gemiddeld', 'diverse', 'soorten', 'assorti', 'mix']
      .concat(STOP, ['m', 'z']);

    // De woorden van een naam zoals ze er staan, kaal gemaakt, maar met + en % erbij ('48+', '0%').
    function naamWoorden(naam) {
      return String(naam).split(/[\s,;()\/]+/).map(function (stuk) {
        var plus = /\d\s*[+%]$/.test(stuk) ? stuk.trim().slice(-1) : '';
        var w = kaal(stuk).replace(/ /g, '');
        return w ? w + plus : '';
      });
    }

    function bruikbaar(w, uit, merk) {
      if (!w || GEEN_VERFIJNING.indexOf(w) >= 0 || merk.indexOf(w) >= 0) return false;
      if (/^\d/.test(w)) return /^\d{1,3}[+%]$/.test(w);   // '48+' en '0%' wel, '250' of '6x' niet
      if (w.length < 3 || /\d/.test(w)) return false;
      return !uit.treft(w);                                  // het zoekwoord zelf, of een vorm of synoniem ervan
    }

    function verfijningen(uit, max) {
      max = max || 6;
      if (uit.lijst.length < 25 || uit.vaag || uit.deels) return [];
      // Alleen de goede treffers: een product dat er via een voorvoegsel of het merk bij kwam
      // ('Chocolade melk-' bij 'melk') zegt niets over wat je met 'melk' bedoelt.
      var grens = (uit.beste || 0) + 4;
      var lijst = uit.lijst.filter(function (p) { var s = uit.score ? uit.score(p) : 0; return s === undefined || s <= grens; }).slice(0, 300);
      if (lijst.length < 25) return [];
      var los = new Map(), paar = new Map();
      function tel(kaart, sleutel) { kaart.set(sleutel, (kaart.get(sleutel) || 0) + 1); }
      lijst.forEach(function (p) {
        var merk = kaal(p.merk || '').split(' ');
        var gezien = {}, vorige = '';
        naamWoorden(p.naam).forEach(function (w) {
          if (!bruikbaar(w, uit, merk)) { vorige = ''; return; }
          if (!gezien[w]) { gezien[w] = true; tel(los, w); }
          if (vorige && vorige !== w && !gezien[vorige + ' ' + w]) { gezien[vorige + ' ' + w] = true; tel(paar, vorige + ' ' + w); }
          vorige = w;
        });
      });
      // Minstens 5 producten per knop: dan vindt de preciezere zoekopdracht er ook minstens 5 met alle
      // woorden, en hoeft de zoeker niet terug te vallen op producten waarin een woord ontbreekt.
      var n = lijst.length, laag = Math.max(5, Math.ceil(0.03 * n)), hoog = 0.65 * n;

      // Vormen van hetzelfde woord tellen samen ('puur' en 'pure', 'tomaat' en 'tomaten');
      // de knop krijgt de vorm die het vaakst voorkomt.
      var groep = new Map();
      Array.from(los.keys()).sort(function (a, b) { return los.get(b) - los.get(a); }).forEach(function (w) {
        if (groep.has(w)) return;
        groep.set(w, w);
        vormen(w).forEach(function (v) {
          if (los.has(v) && !groep.has(v)) { groep.set(v, w); los.set(w, los.get(w) + los.get(v)); los.delete(v); }
        });
      });

      var kandidaten = [];
      paar.forEach(function (c, tw) {
        var d = tw.split(' ').map(function (x) { return groep.get(x) || x; });
        if (d[0] === d[1] || !los.has(d[0]) || !los.has(d[1])) return;
        // Twee woorden die meestal samen staan ('jong belegen', 'griekse stijl'), worden één knop.
        if (c >= laag && c >= 0.6 * Math.min(los.get(d[0]), los.get(d[1]))) kandidaten.push({ tekst: tw, n: c, delen: d });
      });
      var opgenomen = {};
      kandidaten.forEach(function (k) {
        k.delen.forEach(function (d) { if (los.get(d) <= 1.5 * k.n) opgenomen[d] = true; });
      });
      los.forEach(function (c, w) {
        if (!opgenomen[w]) kandidaten.push({ tekst: w, n: c, delen: [w] });
      });
      kandidaten = kandidaten.filter(function (k) { return k.n >= laag && k.n <= hoog; });
      kandidaten.sort(function (a, b) { return b.n - a.n || a.tekst.localeCompare(b.tekst); });

      var gekozen = [];
      kandidaten.forEach(function (k) {
        if (gekozen.length >= max) return;
        // Geen twee knoppen die op elkaar lijken ('plak' en 'plakken', 'belegen' en 'jong belegen').
        var lijkt = gekozen.some(function (g) {
          return g.delen.some(function (a) {
            return k.delen.some(function (b) {
              return a === b || vormen(a).indexOf(b) >= 0 || (a.length > 3 && b.length > 3 && (a.indexOf(b) === 0 || b.indexOf(a) === 0));
            });
          });
        });
        if (!lijkt) gekozen.push(k);
      });
      return gekozen.map(function (k) { return { tekst: k.tekst, aantal: k.n }; });
    }

    return {
      voegToe: voegToe,
      ookBekendAls: ookBekendAls,
      zoek: zoek,
      verfijningen: verfijningen,
      sleutelVan: sleutelVan,
      vind: vind,
      aantal: function () { return DB.length; },
      woorden: function () { return WOORDLIJST.length; }
    };
  }

  var Zoeker = { maak: maak, kaal: kaal, BEREID: BEREID };
  wereld.Zoeker = Zoeker;
  if (typeof module !== 'undefined' && module.exports) module.exports = Zoeker;
})(typeof window !== 'undefined' ? window : globalThis);
