// Alle teksten en instellingen van de Teamgids staan in dit ene bestand.
// Iets aanpassen: verander de tekst tussen de aanhalingstekens, sla op en zet
// het bestand opnieuw online. De rest van de app hoef je niet aan te raken.
//
// Let op de leestekens: elke regel eindigt op een komma, tekst staat tussen
// 'enkele aanhalingstekens'. Een apostrof in de tekst schrijf je als \'.

window.INHOUD = {

  // true: de app toont 'concept' in de bovenbalk.
  // Zet op false als alle teksten door het team zijn nagekeken.
  concept: true,

  voeding: {
    titel: 'Jouw speelweek, pass voor pass',
    intro: 'Kies je dag en scrol mee met de bal. Bij elk moment staat wat je eet of drinkt, waarom, en met welke producten je dat haalt.',
    slot: 'Houd ook bij wat je aan oefeningen doet.',
    // Een regel onder het schema (mag leeg blijven; leeg = geen regel).
    // De hoeveelheden in het schema komen uit Thomas, Erdman & Burke (2016), Nutrition and
    // athletic performance (tabel 1). De bron van de productwaarden staat onder 'Producten'.
    bron: '',

    // De hoeveelheden worden uitgerekend met het gewicht dat de speler instelt.
    gewicht: { standaard: 70, min: 40, max: 130 },

    // Het scherm 'Producten': zoeken in de databank (producten.js).
    zoeken: {
      titel: 'Wat zit erin?',
      intro: 'Zoek een product en zie hoeveel koolhydraten en eiwit een portie je geeft.',
      voorbeelden: ['banaan', 'kwark', 'brood', 'pasta'],
      // Extra databanken, in volgorde van voorrang bij het zoeken:
      //   nevo.json     = NEVO-online van het RIVM, basisproducten (src/teamgids_nevo.py);
      //   databank.json = Open Food Facts, merkproducten (src/teamgids_off.py).
      // Leeg ([]) = alleen de basis uit producten.js.
      extra: ['nevo.json', 'databank.json'],
      // Bronvermelding onder het productenscherm. Op verzoek van het team leeg (5 december
      // 2026): de app is een test. Let op: NEVO en Portie-online vragen bron en versienummer
      // en Open Food Facts een vermelding van de licentie (ODbL) zodra de app openbaar wordt
      // gebruikt. Zet dan deze twee regels terug:
      //   bron: 'Productwaarden: NEVO-online versie 2025/9.0, RIVM, Bilthoven. Porties: Portie-online versie 2026/2.0, RIVM, Bilthoven. Merkproducten: bevat informatie uit Open Food Facts, beschikbaar gesteld onder de',
      //   licentie: { tekst: 'Open Database License (ODbL)', adres: 'https://opendatacommons.org/licenses/odbl/1-0/' },
      bron: '',
      // Bij deze zoekwoorden staan deze producten bovenaan, in deze volgorde.
      // Schrijf de productnaam precies zoals hij in de app staat.
      bovenaan: {
        brood: ['Tarwebrood volkoren gem v fijn en grof', 'Tarwebrood wit gem v melk- en waterwit'],
        boterham: ['Tarwebrood volkoren gem v fijn en grof', 'Tarwebrood wit gem v melk- en waterwit', 'Tarwebrood bruin'],
        kip: ['Kipfilet bereid', 'Kipfilet (vleeswaar)'],
        gehakt: ['Gehakt runder- rul gebakken'],
        kaas: ['Kaas Goudse 48+ jong belegen'],
      },
      // Woorden die bij het zoeken hetzelfde betekenen: zoek je op het ene, dan vind je ook het andere.
      // Er staan ook Engelse woorden in, omdat veel merkproducten een Engelse naam hebben.
      synoniemen: [
        ['eiwit', 'proteïne', 'protein'],
        ['yoghurt', 'yogurt', 'joghurt'],
        ['chocolademelk', 'chocomel', 'chocomelk'],
        ['patat', 'friet', 'frites'],
        ['ei', 'eieren', 'eitje', 'egg'],
        ['boterham', 'brood'],
        ['sportdrank', 'isotoon', 'isotone', 'isotonic', 'dorstlesser'],
        ['energiereep', 'sportreep', 'energybar'],
        ['energiegel', 'sportgel'],
        ['ontbijtkoek', 'peperkoek'],
        ['krentenbol', 'krentenbroodje'],
        ['aardappel', 'pieper'],
        ['muesli', 'müsli'],
        ['havermout', 'oats', 'oatmeal'],
        ['banaan', 'banana'],
        ['appel', 'apple'],
        ['rijst', 'rice'],
        ['kip', 'chicken'],
        ['melk', 'milk'],
        ['kaas', 'cheese'],
        ['tonijn', 'tuna'],
        ['zalm', 'salmon'],
        ['cola', 'coke'],
        ['wrap', 'tortilla'],
        ['pasta', 'macaroni', 'spaghetti', 'penne', 'fusilli', 'tagliatelle'],
        ['sojamelk', 'sojadrink'],
        ['havermelk', 'haverdrink'],
        ['amandelmelk', 'amandeldrink'],
      ],
      // Samenstellingen die géén soort van het laatste woord zijn. Zonder deze lijst vindt
      // 'appel' ook aardappelen en 'kaas' ook pindakaas. Woorden die hiermee beginnen tellen niet.
      geenSoort: {
        appel: ['aardappel'],
        kaas: ['pindakaas'],
        koek: ['pannenkoek'],
        boter: ['pindaboter', 'cacaoboter'],
        ei: ['aardbei', 'gelei'],
        zout: ['ongezout', 'gezout'],
        noot: ['kruidno', 'chocoladekruidno', 'peperno', 'muskaatno'],
        noten: ['kruidno', 'chocoladekruidno', 'peperno', 'muskaatno'],
        pasta: ['chocoladepasta', 'duopasta', 'notenpasta', 'hazelnootpasta', 'speculoospasta', 'sesampasta', 'kerriepasta', 'tandpasta'],
      },
    },

    // De keuzelijst voor 'Welke producten dekken dit?'.
    // De voedingswaarden staan niet hier maar in de databank (producten.js):
    //   uit    = de naam van het product, precies zoals het in de databank staat (de NEVO-naam);
    //   portie = de naam van de portie, precies zoals hij bij dat product staat (Portie-online);
    //   naam   = hoe het schema het product noemt.
    // Water telt alleen als vocht: ml = hoeveel milliliter één portie is.
    producten: {
      pasta: { uit: 'Pasta witte gem gekookt', portie: 'opscheplepel', naam: 'Pasta, gekookt' },
      rijst: { uit: 'Rijst witte gekookt', portie: 'opscheplepel', naam: 'Witte rijst, gekookt' },
      aardappel: { uit: 'Aardappelen z schil gekookt gem', portie: 'opscheplepel', naam: 'Gekookte aardappelen' },
      volkoren: { uit: 'Tarwebrood volkoren gem v fijn en grof', portie: 'snee', naam: 'Volkorenbrood' },
      krentenbol: { uit: 'Tarwekrentenbol wit', portie: 'broodje/bolletje', naam: 'Krentenbol' },
      jam: { uit: 'Jam', portie: 'voor 1 snee' },
      banaan: { uit: 'Banaan', portie: 'stuks middel (zonder schil)' },
      havermout: { uit: 'Vlokken haver-', portie: 'voor 1 diep bord', naam: 'Havermout' },
      ontbijtkoek: { uit: 'Koek ontbijt-', portie: 'plak(je) (1-1.5cm)', naam: 'Ontbijtkoek' },
      rijstwafel: { uit: 'Wafel rijst- naturel z zout', portie: 'stuks gemiddeld', naam: 'Rijstwafel' },
      dadel: { uit: 'Dadels gedroogd', portie: 'stuks (zonder pit)', naam: 'Gedroogde dadel' },
      sportdrank: { uit: 'Sportdrank AA-Drink Isotone', portie: 'plastic 1/2 liter flesje', naam: 'Sportdrank (isotoon)' },
      melk: { uit: 'Melk halfvolle', portie: 'glas', naam: 'Halfvolle melk' },
      chocomel: { uit: 'Melk chocolade- halfvolle', portie: 'beker/mok', naam: 'Chocolademelk' },
      kwark: { uit: 'Kwark magere', portie: 'dessertschaaltje', naam: 'Magere kwark' },
      yoghurt: { uit: 'Yoghurt halfvolle', portie: 'dessertschaaltje', naam: 'Halfvolle yoghurt' },
      kipbeleg: { uit: 'Kipfilet (vleeswaar)', portie: 'voor 1 snee', naam: 'Kipfilet als beleg' },
      kipfilet: { uit: 'Kipfilet bereid', portie: 'stuks enkel', naam: 'Kipfilet, bereid' },
      tonijn: { uit: 'Tonijn in water blik', portie: 'voor 1 snee', naam: 'Tonijn in water' },
      pindakaas: { uit: 'Pindakaas m stukjes pinda', portie: 'voor 1 snee', naam: 'Pindakaas' },
      water: { naam: 'Water', portie: 'glas', ml: 200 },
      bidon: { naam: 'Water', portie: 'bidon', ml: 500 },
    },

    // Een tak is een dagtype met zijn eigen schema.
    //   sport, tijdvraag, start, duurMin: alleen bij een dag met training of wedstrijd.
    //     start is de begintijd die vooraf is ingevuld (de speler kan hem aanpassen);
    //     duurMin is de duur in minuten, nodig voor de kloktijden na afloop.
    //   tijdhint: staat onder de begintijd zolang die nog niet is ingevuld.
    //   uitleg: een regel tekst boven de begintijd (mag ontbreken).
    //   dagdoel: wat er over de hele dag nodig is.
    // Een stap:
    //   wanneer: het moment ten opzichte van het sporten.
    //   venster: voor de kloktijd. voor: [4, 1] = van 4 tot 1 uur voor het begin;
    //            na: [0, 2] = tot 2 uur na afloop; tijdens: true = tijdens het sporten.
    //   doel: de hoeveelheid. stof is 'kh', 'eiwit' of 'vocht'.
    //         perKg: [1, 4] = 1 tot 4 gram (of ml) per kg lichaamsgewicht;
    //         perUur: [30, 60] = 30 tot 60 gram per uur sporten.
    //         Op de plek van {doel} in de tekst komt de uitgerekende hoeveelheid.
    //   producten: waaruit de speler kan kiezen; het getal is hoeveel porties het voorbeeld ervan neemt.
    //   pakken: een lijstje zonder rekenwerk (voor stappen zonder doel).
    // ook: een vinkje bij een dagtype dat een ander schema geeft (bij Rustdag: naar de
    //   sportschool). vraag = de tekst bij het vinkje, tak = het schema als het aanstaat.
    takken: [
      {
        id: 'training',
        naam: 'Trainingsdag',
        sport: 'de training',
        tijdvraag: 'De training begint om',
        start: '20:30',
        duurMin: 90,
        dagdoel: [{ stof: 'kh', perKg: [5, 7] }, { stof: 'eiwit', perKg: [1.2, 2] }],
        slot: 'Dat was je trainingsdag. Houd ook bij wat je aan oefeningen doet.',
        stappen: [
          {
            id: 'groente',
            wanneer: 'Bij lunch en avondeten',
            als: 'je vanavond traint',
            dan: 'eet je groente bij de lunch en bij het avondeten, en fruit als tussendoortje. Eet je kort voor de training, houd de groente dan klein en neem de rest bij de lunch.',
            // Minstens 250 g groente en 200 g fruit per dag: Voedingscentrum (Schijf van Vijf), op
            // basis van Gezondheidsraad (2015). Voor het sporten weinig vezels: Thomas e.a. (2016).
            // Dagboeken: groente op trainingsdagen mannen 62 g, vrouwen 90 g; rustdagen 168 en 132 g.
            waarom: 'Op trainingsdagen werd in de dagboeken nog minder groente gegeten dan op rustdagen. De richtlijn is minstens 250 gram groente en 200 gram fruit per dag. Vlak voor het sporten kan veel groente zwaar op de maag liggen; bij de lunch is daar geen last van.',
            pakken: ['Rauwkost bij je brood', 'Groente bij het avondeten', 'Fruit als tussendoortje'],
          },
          {
            id: 'eten-voor',
            wanneer: '1 tot 4 uur ervoor',
            venster: { voor: [4, 1] },
            als: 'je vanavond traint',
            dan: 'eet je in deze uren {doel}. Dat kan je avondeten zijn, met later nog iets kleins.',
            doel: { stof: 'kh', perKg: [1, 4] },
            waarom: 'Koolhydraten uit de uren voor het sporten vullen je voorraad aan en zijn de brandstof voor de training. Kies eten met weinig vet en vezels en niet te veel eiwit: dat geeft minder kans op maag- en darmklachten. Wat en wanneer het best werkt, verschilt per persoon. In de dagboeken lagen de koolhydraten op trainingsdagen onder de richtlijn.',
            producten: [['pasta', 5], ['banaan', 1], ['krentenbol', 1], ['volkoren', 2], ['jam', 2], ['rijst', 4], ['aardappel', 3], ['ontbijtkoek', 1]],
          },
          {
            id: 'drinken-voor',
            wanneer: '2 tot 4 uur ervoor',
            venster: { voor: [4, 2] },
            als: 'je goed gehydrateerd wilt beginnen',
            dan: 'drink je in deze uren {doel}.',
            doel: { stof: 'vocht', perKg: [5, 10] },
            waarom: 'Wie met een vochttekort begint, presteert minder. Door op tijd te drinken kan je lichaam wat te veel is nog kwijt voor de training begint. Lichtgele urine is het teken dat je genoeg hebt gedronken.',
            producten: [['water', 2], ['bidon', 1]],
          },
          {
            id: 'tijdens',
            wanneer: 'Tijdens de training',
            venster: { tijdens: true },
            als: 'de training bezig is',
            dan: 'drink je in elke pauze. Bij een zware training helpt ook {doel}.',
            doel: { stof: 'kh', perUur: [30, 60] },
            waarom: 'Bij sporten met veel starten en stoppen die langer dan een uur duren, vullen koolhydraten tijdens het sporten je eigen voorraad aan. Probeer op de training uit wat je goed verdraagt. Drink genoeg om niet meer dan 2% van je gewicht aan vocht te verliezen.',
            producten: [['sportdrank', 1], ['banaan', 1], ['rijstwafel', 2], ['dadel', 3], ['ontbijtkoek', 1]],          },
          {
            id: 'eiwit-na',
            wanneer: 'Binnen 2 uur erna',
            venster: { na: [0, 2] },
            als: 'de training erop zit',
            dan: 'neem je nog iets met {doel}, ook als het al laat is. Kwark, melk of yoghurt passen goed: dat eiwit wordt ook tijdens je slaap nog opgenomen.',
            // 0,3 tot 0,4 g per kg: 0,3 na belangrijke trainingen (Thomas e.a., 2016); 0,25 tot 0,4 binnen
            // 2 uur (Kerksick e.a., 2017); 0,4 na training van het hele lichaam (Heaton e.a., 2017); ten minste
            // ongeveer 0,4 per maaltijd (UEFA: Collins e.a., 2021). Meer in één keer is niet verspild
            // (Trommelen e.a., 2023).
            // Voor het slapen: ~0,4 g per kg binnen 3 uur voor bedtijd (UEFA: Collins e.a., 2021; 'preliminary
            // evidence'); 30-40 g caseïne voor het slapen (Jäger e.a., 2017, standpunt 14; Kerksick e.a., 2017,
            // standpunt 12); avondtraining, eiwit erna en caseïne voor het slapen: Res e.a. (2012). Na een training
            // tot 22:00 valt dit samen met de stap hierboven: geen aparte stap, wel zuivel als keuze.
            doel: { stof: 'eiwit', perKg: [0.3, 0.4] },
            waarom: 'Eiwit in de eerste twee uur na het sporten helpt je spieren herstellen en opbouwen. Na een avondtraining is dit ook je eiwit voor het slapen: eiwit in de laatste uren voor je gaat slapen helpt je spieren \'s nachts herstellen. Het bewijs daarvoor is nog voorlopig. Verdeel daarna je eiwit over de dag, met een portie bij elke maaltijd.',
            producten: [['kwark', 1], ['melk', 1], ['chocomel', 1], ['yoghurt', 1], ['volkoren', 1], ['kipbeleg', 1], ['pindakaas', 1]],
          },
          {
            id: 'drinken-na',
            wanneer: 'De uren erna',
            als: 'je veel hebt gezweet',
            dan: 'drink je ruim bij: 1,25 tot 1,5 liter voor elke kilo die je tijdens de training bent kwijtgeraakt.',
            waarom: 'Na het sporten verlies je nog vocht via zweet en urine, dus je hebt meer nodig dan je kwijt bent. Weeg jezelf een keer voor en na de training, dan weet je hoeveel dat bij jou is.',
          },
        ],
      },
      {
        id: 'wedstrijd',
        naam: 'Wedstrijddag',
        sport: 'de wedstrijd',
        tijdvraag: 'De wedstrijd begint om',
        tijdhint: 'Vul de begintijd in, dan staan de kloktijden erbij.',
        start: '',
        // Zaalkorfbal met schotklok: 2 x 25 minuten zuivere speeltijd met ten hoogste 10 minuten
        // rust (KNKV, Competitiehandboek, par. 9.3). Omdat de klok bij elke onderbreking stilstaat,
        // duurt een wedstrijd langer: in drie opnames van Die Haghe duurde een helft 29 tot 42
        // minuten en de hele wedstrijd 77 (Valto) en 82 minuten (Avanti). Vandaar 80 minuten.
        // Zonder schotklok (2e klasse en lager, veld) is het 2 x 30 minuten met ten hoogste 5 minuten rust.
        duurMin: 80,
        dagdoel: [{ stof: 'kh', perKg: [5, 7] }, { stof: 'eiwit', perKg: [1.2, 2] }],
        slot: 'Dat was je wedstrijddag. Houd ook bij wat je aan oefeningen doet.',
        stappen: [
          {
            id: 'avond',
            wanneer: 'De avond ervoor',
            als: 'je morgen speelt',
            dan: 'eet je een gewone avondmaaltijd met een ruime portie pasta, rijst of aardappelen en zet je alles klaar.',
            // Stapelen (36-48 uur 10-12 g/kg) alleen voor inspanning langer dan 90 minuten; daaronder
            // 'general fuelling up' en een dag minder trainen (Thomas e.a., 2016, tabel 1 en p. 26 herdruk).
            waarom: 'Met een dag rustig aan en genoeg koolhydraten is de voorraad in je spieren weer op peil. Extra stapelen is pas zinvol bij inspanning van meer dan anderhalf uur.',
            pakken: ['Gevulde bidon', 'Tussendoortje in je tas', 'Ontbijt klaarzetten'],          },
          {
            id: 'eten-voor',
            wanneer: '1 tot 4 uur ervoor',
            venster: { voor: [4, 1] },
            als: 'je vandaag speelt',
            dan: 'eet je in deze uren {doel}: je ontbijt of lunch, en ook nu een tussendoortje.',
            // 1-4 g/kg 1-4 uur vooraf, aanvullen na de nacht ('overnight fast'), weinig vet en vezel (Thomas e.a., 2016).
            doel: { stof: 'kh', perKg: [1, 4] },
            waarom: 'Koolhydraten uit de uren voor de wedstrijd vullen je voorraad aan, vooral na een nacht zonder eten. Kies eten met weinig vet en vezels en niet te veel eiwit: dat geeft minder kans op maag- en darmklachten. In de dagboeken ontbrak het tussendoortje in de ochtend juist op wedstrijddagen.',
            producten: [['volkoren', 2], ['jam', 2], ['banaan', 1], ['krentenbol', 1], ['havermout', 1], ['melk', 1], ['ontbijtkoek', 1], ['pasta', 4]],
          },
          {
            id: 'drinken-voor',
            wanneer: '2 tot 4 uur ervoor',
            venster: { voor: [4, 2] },
            als: 'je goed gehydrateerd wilt beginnen',
            dan: 'drink je in deze uren {doel}.',
            doel: { stof: 'vocht', perKg: [5, 10] },
            waarom: 'Wie met een vochttekort begint, presteert minder. Door op tijd te drinken kan je lichaam wat te veel is nog kwijt voor de wedstrijd begint. Lichtgele urine is het teken dat je genoeg hebt gedronken.',
            producten: [['water', 2], ['bidon', 1]],
          },
          {
            id: 'rust',
            wanneer: 'In de rust',
            als: 'het rust is',
            dan: 'drink je een paar slokken. Iets kleins met koolhydraten mag erbij, zoals sportdrank of een stuk banaan.',
            waarom: 'Bij 45 tot 75 minuten intensief sporten zijn kleine beetjes koolhydraten genoeg. Zelfs je mond ermee spoelen kan al helpen, omdat je brein erop reageert.',
            pakken: ['Bidon', 'Sportdrank', 'Stuk banaan'],          },
          {
            id: 'eiwit-na',
            wanneer: 'Binnen 2 uur erna',
            venster: { na: [0, 2] },
            als: 'de wedstrijd erop zit',
            dan: 'eet je iets met {doel} en daarna een gewone maaltijd.',
            // 0,3 tot 0,4 g per kg: 0,3 na belangrijke trainingen (Thomas e.a., 2016); 0,25 tot 0,4 binnen
            // 2 uur (Kerksick e.a., 2017); 0,4 na training van het hele lichaam (Heaton e.a., 2017); ten minste
            // ongeveer 0,4 per maaltijd (UEFA: Collins e.a., 2021). Meer in één keer is niet verspild
            // (Trommelen e.a., 2023).
            doel: { stof: 'eiwit', perKg: [0.3, 0.4] },
            waarom: 'Eiwit in de eerste twee uur na het sporten helpt je spieren herstellen en opbouwen. Verdeel daarna je eiwit over de dag, met een portie bij elke maaltijd.',
            producten: [['chocomel', 1], ['volkoren', 2], ['kipbeleg', 1], ['kwark', 1], ['melk', 1], ['tonijn', 1], ['pindakaas', 1]],
          },
          {
            id: 'groente',
            wanneer: 'Bij de maaltijd erna',
            als: 'je weer aan tafel zit',
            dan: 'eet je een flinke portie groente, en neem je vandaag ook fruit als tussendoortje.',
            // Minstens 250 g groente en 200 g fruit per dag: Voedingscentrum (Schijf van Vijf), op
            // basis van Gezondheidsraad (2015). Voor het sporten weinig vezels: Thomas e.a. (2016).
            // Dagboeken: groente op wedstrijddagen mannen 34 g, vrouwen 114 g; rustdagen 168 en 132 g.
            waarom: 'Op wedstrijddagen werd in de dagboeken minder groente gegeten dan op rustdagen. Voor de wedstrijd is weinig groente ook verstandig, omdat het zwaar op de maag kan liggen; haal het daarna in. De richtlijn is minstens 250 gram groente en 200 gram fruit per dag.',
            pakken: ['Groente of salade bij het avondeten', 'Banaan of ander fruit als tussendoortje'],
          },
          {
            id: 'drinken-na',
            wanneer: 'De uren erna',
            als: 'je veel hebt gezweet',
            dan: 'drink je ruim bij: 1,25 tot 1,5 liter voor elke kilo die je bent kwijtgeraakt.',
            // 1,25-1,5 L per kg; veel alcohol in de herstelperiode afgeraden (Thomas e.a., 2016, p. 19 en 25 herdruk).
            waarom: 'Na het sporten verlies je nog vocht via zweet en urine, dus je hebt meer nodig dan je kwijt bent. Veel alcohol drijft vocht af; daarom wordt het in de uren na de wedstrijd afgeraden.',
          },
        ],
      },
      {
        id: 'rust',
        naam: 'Rustdag',
        dagdoel: [{ stof: 'kh', perKg: [3, 5] }, { stof: 'eiwit', perKg: [1.2, 2] }],
        slot: 'Dat was je rustdag. Houd ook bij wat je aan oefeningen doet.',
        stappen: [
          {
            id: 'drinken',
            wanneer: 'De hele dag',
            als: 'je vandaag niet sport',
            dan: 'blijf je drinken: neem je drinkfles mee en vul hem op vaste momenten bij.',
            waarom: 'Op rustdagen werd in de dagboeken het minst gedronken.',
            pakken: ['Drinkfles', 'Water bij elke maaltijd'],
          },
          {
            id: 'eiwit',
            wanneer: 'Elke 3 tot 5 uur',
            als: 'je spieren herstellen van de training',
            dan: 'eet je bij elke maaltijd {doel}.',
            // 0,3 g per kg elke 3 tot 5 uur (Thomas e.a., 2016); 0,25 g per kg elke 3 tot 4 uur (Jäger e.a., 2017).
            doel: { stof: 'eiwit', perKg: [0.25, 0.3] },
            waarom: 'Je spieren bouwen ook de dag na een training nog op. Dat gaat het best met een gewone portie eiwit bij elke maaltijd, in plaats van alles in één keer.',
            producten: [['volkoren', 2], ['kipbeleg', 2], ['melk', 1], ['kwark', 1], ['yoghurt', 1], ['kipfilet', 1], ['tonijn', 1], ['pindakaas', 1]],
          },
          {
            id: 'groente',
            wanneer: 'Bij lunch en avondeten',
            als: 'je groente nog niet haalt',
            dan: 'eet je groente bij de lunch en een grotere portie bij het avondeten.',
            waarom: 'In de dagboeken haalde bijna niemand 250 gram groente per dag.',
            pakken: ['Rauwkost bij je brood', 'Sla of broccoli bij het avondeten', 'Fruit als tussendoortje'],
          },
        ],

        // Rustdag, maar wel naar de sportschool: dan geldt dit schema.
        ook: {
          vraag: 'Ik ga vandaag naar de sportschool',
          tak: {
            id: 'rust-sportschool',
            naam: 'Rustdag met sportschool',
            sport: 'de sportschool',
            tijdvraag: 'Je gaat naar de sportschool om',
            tijdhint: 'Vul de tijd in, dan staan de kloktijden erbij.',
            start: '',
            // Geen vaste duur: de speler geeft alleen aan wanneer hij gaat. De stappen ervoor
            // krijgen een kloktijd, de stappen erna rekenen vanaf het moment dat je klaar bent.
            duurMin: null,
            // Koolhydraten: 3 tot 5 g per kg, de categorie 'licht' van Thomas e.a. (2016, tabel 1).
            // Waarom niet 5 tot 7 ('ongeveer een uur per dag'): krachttraining kost weinig van de
            // voorraad, en na een maaltijd en met tot ongeveer 10 sets per spiergroep maakt meer
            // koolhydraten geen verschil voor kracht of spiergroei (Henselmans e.a., 2022; King e.a.,
            // 2022). Slater & Phillips (2011) noemen 4 tot 7 voor fulltime krachtsporters, UEFA
            // (Collins e.a., 2021) 3 tot 6 voor gewone trainingsdagen. Een dag voor of na een
            // wedstrijd is meer nodig: dan geldt het schema van de wedstrijddag.
            dagdoel: [{ stof: 'kh', perKg: [3, 5] }, { stof: 'eiwit', perKg: [1.2, 2] }],            slot: 'Dat was je dag in de sportschool. Zet je oefeningen in het logboek.',
            stappen: [
              {
                id: 'drinken-voor',
                wanneer: '2 tot 4 uur ervoor',
                venster: { voor: [4, 2] },
                als: 'je vandaag nog weinig hebt gedronken',
                dan: 'drink je in deze uren {doel}. Heb je de hele dag al goed gedronken, dan hoeft er niets extra bij.',
                doel: { stof: 'vocht', perKg: [5, 10] },
                // 5 tot 10 ml per kg: Thomas e.a. (2016). Niets extra als je al genoeg hebt gedronken:
                // McDermott e.a. (2017), NATA-standpunt over vocht.
                waarom: 'Wie met een vochttekort begint, presteert minder. Op rustdagen werd in de dagboeken het minst gedronken, dus kijk vandaag even of je genoeg hebt gehad. Lichtgele urine is het teken dat je genoeg hebt gedronken.',
                producten: [['water', 2], ['bidon', 1]],
              },
              {
                id: 'eten-voor',
                wanneer: '1 tot 3 uur ervoor',
                venster: { voor: [3, 1] },
                als: 'je vandaag naar de sportschool gaat',
                dan: 'eet je in deze uren een gewone maaltijd met koolhydraten en eiwit. Train je vroeg, neem dan op zijn minst een klein tussendoortje.',
                // Henselmans e.a. (2022): minstens 15 g koolhydraten en 0,3 g eiwit per kg binnen 3 uur voor
                // de training. King e.a. (2022): het verschil zit vooral tussen nuchter en niet nuchter trainen.
                waarom: 'Bij krachttraining helpt vooral dat je niet met een lege maag begint. Na een gewone maaltijd voegt extra koolhydraten weinig toe; nuchter trainen kost wel herhalingen. Wat en wanneer het best werkt, verschilt per persoon.',
                pakken: ['Boterhammen met kipfilet of kaas', 'Kwark met banaan', 'Havermout met melk', 'Krentenbol', 'Banaan (als je vroeg traint)'],
              },
              {
                id: 'tijdens',
                wanneer: 'In de sportschool',
                venster: { tijdens: true },
                als: 'je aan het trainen bent',
                dan: 'drink je water op dorst tussen de oefeningen door.',
                // Henselmans e.a. (2022), King e.a. (2022), Collins e.a. (2021).
                waarom: 'Heb je gegeten, dan is water genoeg bij ongeveer een uur in de sportschool. Een sportdrank kan alleen helpen bij een lange, zware training of als je lang niets hebt gegeten. Drink genoeg om niet meer dan 2% van je gewicht aan vocht te verliezen.',
                pakken: ['Bidon met water'],
              },
              {
                id: 'eiwit-na',
                wanneer: 'Binnen 2 uur erna',
                venster: { na: [0, 2] },
                als: 'je klaar bent in de sportschool',
                dan: 'eet of drink je iets met {doel}. Meer mag ook.',
                // 0,3 g per kg na het sporten: Thomas e.a. (2016); 0,25 tot 0,4 g per kg binnen 2 uur:
                // Kerksick e.a. (2017, ISSN). Na een training van het hele lichaam wordt meer niet verspild
                // (Trommelen e.a., 2023). Timing telt minder dan het totaal per dag (Morton e.a., 2018).
                doel: { stof: 'eiwit', perKg: [0.3, 0.4] },
                // Train je 's avonds: zie de noot over eiwit voor het slapen bij de trainingsdag.
                waarom: 'Eiwit na het sporten helpt je spieren herstellen en opbouwen. Na een training van je hele lichaam is een grotere portie geen verspilling. De twee uur zijn geen harde grens: heb je kort voor de training een maaltijd met eiwit gegeten, dan telt die ook mee. Train je \'s avonds, dan zijn kwark, melk of yoghurt een goede keuze voor het slapen.',
                producten: [['kwark', 1], ['melk', 1], ['chocomel', 1], ['yoghurt', 1], ['volkoren', 1], ['kipbeleg', 1], ['pindakaas', 1]],
              },
              {
                id: 'eiwit',
                wanneer: 'Verspreid over de dag',
                als: 'je spieren herstellen van de training',
                dan: 'eet je bij elke maaltijd {doel}, elke 3 tot 5 uur.',
                // 0,3 g per kg elke 3 tot 5 uur: Thomas e.a. (2016); 0,4 g per kg bij 4 maaltijden:
                // Schoenfeld & Aragon (2018). Ongeveer 1,6 g per kg per dag is het punt waarboven extra
                // eiwit bij krachttraining gemiddeld weinig meer oplevert (Morton e.a., 2018; breekpunt 1,62, BI 1,03-2,20, niet significant).
                doel: { stof: 'eiwit', perKg: [0.3, 0.4] },
                waarom: 'Je spieren bouwen na de training nog minstens een dag op. Dat gaat het best met een portie eiwit bij elke maaltijd, in plaats van alles in één keer. Met vier eetmomenten kom je zo op ongeveer 1,6 gram per kilo per dag, binnen de richtlijn van 1,2 tot 2 gram.',
                producten: [['volkoren', 2], ['kipbeleg', 2], ['melk', 1], ['kwark', 1], ['yoghurt', 1], ['kipfilet', 1], ['tonijn', 1], ['pindakaas', 1]],
              },
              {
                id: 'groente',
                wanneer: 'Bij lunch en avondeten',
                als: 'je groente nog niet haalt',
                dan: 'eet je groente bij de lunch en een grotere portie bij het avondeten.',
                waarom: 'In de dagboeken haalde bijna niemand 250 gram groente per dag.',
                pakken: ['Rauwkost bij je brood', 'Sla of broccoli bij het avondeten', 'Fruit als tussendoortje'],
              },
            ],
          },
        },
      },
    ],
  },

  bewegen: {
    titel: 'Samen trainen',
    intro: 'Spreek af wanneer je naar de sportschool gaat en houd bij wat je doet.',

    // De gedeelde opslag: het adres van de web-app bij het Google Sheet van de club
    // (begint met https://script.google.com/ en eindigt op /exec).
    // Hoe je die maakt staat in koppeling/LEESMIJ.md.
    // Leeg = proefversie: de agenda staat alleen op het eigen toestel en het logboek kan niet gedeeld worden.
    koppeling: {
      adres: 'https://script.google.com/macros/s/AKfycbzYQ8dDjE9hpPmTZkAooZ4L3h4r7wDW1cA4rItXP21wfegg_KO7HX_TFKMV7H0bM2I/exec',
    },

    agenda: {
      plek: 'Sportschool',
      proefnoot: 'Proefversie: deze agenda staat nu alleen op jouw telefoon. Anderen zien hem pas als er een gedeelde opslag is gekoppeld.',
      // Hoeveel weken de kalender in één keer laat zien.
      weken: 5,
      // Vaste momenten van het team; de kalender kleurt die dagen licht.
      // dag: ma, di, wo, do, vr, za of zo. Haal een regel weg als het moment vervalt.
      vast: [
        { dag: 'di', naam: 'Teamtraining', tijd: '20:30' },
        { dag: 'do', naam: 'Teamtraining', tijd: '20:30' },
      ],
    },

    // De range: op hoeveel dagen per week doe je oefeningen? (voorbeeldwaarden)
    weekdoel: {
      min: 2,
      max: 4,
      binnen: 'Je zit in de range van deze week.',
      boven: 'Je zit boven de range. Plan ook een rustdag in.',
    },

    // De oefeningen waaruit een speler kiest (voorbeelden).
    // eenheid: wat je telt per set. sets en aantal: wat er vooraf is ingevuld.
    // stap: hoeveel de plus- en minknop erbij of eraf doen.
    oefeningen: [
      { id: 'squat', naam: 'Squat', eenheid: 'herhalingen', sets: 3, aantal: 10, stap: 1 },
      { id: 'lunge', naam: 'Lunge', eenheid: 'herhalingen', sets: 3, aantal: 8, stap: 1 },
      { id: 'kuit', naam: 'Kuitheffen', eenheid: 'herhalingen', sets: 3, aantal: 12, stap: 1 },
      { id: 'plank', naam: 'Plank', eenheid: 'seconden', sets: 3, aantal: 30, stap: 5 },
      { id: 'sprong', naam: 'Sprong en landing', eenheid: 'herhalingen', sets: 3, aantal: 6, stap: 1 },
      { id: 'sprint', naam: 'Korte sprint', eenheid: 'herhalingen', sets: 1, aantal: 6, stap: 1 },
    ],

    // Wat er bij de schuif 'Hoe zwaar voelde het?' staat, van 1 tot 10.
    zwaarte: ['heel licht', 'heel licht', 'licht', 'licht', 'redelijk zwaar', 'redelijk zwaar', 'zwaar', 'zwaar', 'heel zwaar', 'maximaal'],
  },
};
