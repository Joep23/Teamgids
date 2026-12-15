// Alle teksten en instellingen van de Teamgids staan in dit ene bestand.
// Iets aanpassen: verander de tekst tussen de aanhalingstekens, sla op en zet
// het bestand opnieuw online. De rest van de app hoef je niet aan te raken.
//
// Let op de leestekens: elke regel eindigt op een komma, tekst staat tussen
// 'enkele aanhalingstekens'. Een apostrof in de tekst schrijf je als \'.

window.INHOUD = {

  // Het eerste scherm: naam, teamcode en of je begeleider bent. Het komt bij het openen
  // van de app tot het is ingevuld; daarna via het rondje met je voorletter rechtsboven.
  welkom: {
    titel: 'Welkom bij de Teamgids',
    intro: 'Vul dit één keer in. De app onthoudt het.',
    wijzigTitel: 'Jouw gegevens',
    wijzigIntro: 'Pas aan wat niet klopt. Wat je gelogd en getest hebt, blijft staan.',
    codeHulp: 'De teamcode krijg je van je trainer.',
    // Boven gewicht, lengte, leeftijd en geslacht.
    lijfHulp: 'Hiermee rekent de app uit hoeveel jij nodig hebt. Invullen hoeft niet.',
  },

  voeding: {
    titel: 'Jouw speelweek, pass voor pass',
    intro: 'Kies je dag en scrol mee met de bal. Bij elk moment staat wat je eet of drinkt, waarom, en met welke producten je dat haalt.',
    slot: 'Houd ook bij wat je aan oefeningen doet.',
    // Een regel onder het schema (mag leeg blijven; leeg = geen regel).
    // De hoeveelheden in het schema komen uit het document 'Voedingsinterventie' van het minorteam
    // (15 december 2026) en, waar dat niets zegt, uit Thomas, Erdman & Burke (2016), Nutrition and
    // athletic performance (tabel 1). Per stap staat in BRONNEN.md wat waar vandaan komt.
    // De bron van de productwaarden staat onder 'Producten'.
    bron: '',

    // De hoeveelheden worden uitgerekend met het gewicht dat de speler instelt.
    gewicht: { standaard: 70, min: 40, max: 130 },

    // Lengte, leeftijd en geslacht: daarmee schat de app de energie per dag, en daaruit het vet
    // in gram. De speler vult ze in bij 'Jouw gegevens' (het rondje rechtsboven), samen met het
    // gewicht; ze blijven op het toestel. Zolang ze niet zijn ingevuld, staat vet er als
    // percentage en staan de vezels er voor vrouwen en mannen.
    profiel: {
      lengte: { min: 140, max: 215 },
      leeftijd: { min: 12, max: 80 },
      // De regel boven het schema, met de knop naar 'Jouw gegevens' (het rondje rechtsboven).
      voor: 'Uitgerekend voor {kg} kg.',
      aanvullen: 'Vul je lengte, leeftijd en geslacht in voor je energie, vet en vezels.',
      knop: 'Gegevens aanpassen',
    },

    // Het scherm 'Producten': zoeken in de databank (producten.js).
    zoeken: {
      titel: 'Wat zit erin?',
      intro: 'Zoek een product en zie hoeveel koolhydraten, eiwit, vet en vezels een portie je geeft.',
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

    // De recepten bij een moment (zie 'recepten' bij de stappen): waar ze staan en de regel erboven.
    recepten: {
      adres: 'https://www.voedingscentrum.nl/recepten/gezond-recept/',
      noot: 'Recepten van het Voedingscentrum, met wat één persoon binnenkrijgt.',
      vooraf: 'Recepten van het Voedingscentrum, met wat één persoon binnenkrijgt. Ze zijn met volkorenproducten gemaakt; krijg je daar voor het sporten last van, kijk dan naar de vezels.',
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
    //   dagdoel: wat er over de hele dag nodig is. Koolhydraten en eiwit per kg lichaamsgewicht
    //     (perKg), vet als deel van de energie (enPct: [20, 40] = 20 tot 40 procent) en vezels
    //     als vaste hoeveelheid per geslacht (vast: { v: 30, m: 40 }).
    //   pal: het activiteitsniveau van de dag. Energie per dag = rustmetabolisme x pal. Het
    //     rustmetabolisme rekent de app uit met de formule van Ten Haaf & Weijs (2014); de
    //     pal-waarden zijn die van de dagboeken (instellingen.json): 1,4 op een rustdag en 1,7
    //     op een dag met training of wedstrijd.
    // Een stap:
    //   wanneer: het moment ten opzichte van het sporten.
    //   venster: voor de kloktijd. voor: [4, 1] = van 4 tot 1 uur voor het begin;
    //            na: [0, 2] = tot 2 uur na afloop; tijdens: true = tijdens het sporten.
    //   doel: de hoeveelheid. stof is 'kh', 'eiwit' of 'vocht'. Twee stoffen samen (na het
    //         sporten: koolhydraten en eiwit) schrijf je als lijst: doel: [{ ... }, { ... }].
    //         perKg: [1, 4] = 1 tot 4 gram (of ml) per kg lichaamsgewicht;
    //         perUur: [30, 60] = 30 tot 60 gram per uur sporten.
    //         Op de plek van {doel} in de tekst komt de uitgerekende hoeveelheid.
    //   producten: waaruit de speler kan kiezen; het getal is hoeveel porties het voorbeeld ervan neemt.
    //   pakken: een lijstje zonder rekenwerk (voor stappen zonder doel).
    //   recepten: links naar recepten van het Voedingscentrum die bij het moment passen.
    //     pagina = het laatste stuk van het adres van het recept (zonder .aspx); de getallen zijn
    //     de voedingswaarden per persoon zoals ze op de receptpagina staan (gelezen op 15 december
    //     2026). Voor 'tijdens' staan er geen recepten: daar passen geen gerechten bij.
    // ook: een keuze bij een dagtype die een ander schema geeft (bij Rustdag: zelf nog sporten).
    //   vraag = de vraag erboven, keuzes = de knoppen, elk met het schema (tak) dat erbij hoort.
    //   duurVrij: true = de speler vult zelf in hoe lang hij gaat (duurMin is dan het begin).
    //   bijDuur (bij zo'n schema, op het schema zelf of op een stap): een lijst van
    //   { vanafMin: 76, ... }. De laatste regel waarvan vanafMin gehaald is, geldt; wat erin staat
    //   (dan, waarom, doel, producten, pakken, recepten, dagdoel) vervangt de gewone tekst. Een
    //   regel met alleen vanafMin = de gewone tekst. null = dat onderdeel vervalt.
    takken: [
      {
        id: 'training',
        naam: 'Trainingsdag',
        sport: 'de training',
        tijdvraag: 'De training begint om',
        start: '20:30',
        duurMin: 90,
        // Per dag (document Voedingsinterventie): koolhydraten 5-7 g/kg, eiwit 0,8-1,2 g/kg,
        // vet 20-40% van de energie, vezels 30 g (vrouwen) of 40 g (mannen).
        pal: 1.7,
        dagdoel: [{ stof: 'kh', perKg: [5, 7] }, { stof: 'eiwit', perKg: [0.8, 1.2] }, { stof: 'vet', enPct: [20, 40] }, { stof: 'vezels', vast: { v: 30, m: 40 } }],
        slot: 'Dat was je trainingsdag. Houd ook bij wat je aan oefeningen doet.',
        stappen: [
          {
            id: 'eten-voor',
            wanneer: '2 tot 4 uur ervoor',
            venster: { voor: [4, 2] },
            als: 'je vanavond traint',
            dan: 'eet je in deze uren een maaltijd met {doel}: je avondeten. Neem er een gewone portie eiwit bij en houd vet en vezels klein.',
            // 2-4 uur vooraf een koolhydraatrijke maaltijd, 1-2 g/kg: document Voedingsinterventie.
            // Weinig vet en vezels en niet te veel eiwit vooraf: Thomas e.a. (2016).
            doel: { stof: 'kh', perKg: [1, 2] },
            waarom: 'Koolhydraten uit de uren voor het sporten vullen je voorraad aan en zijn de brandstof voor de training. Vet, vezels en veel eiwit blijven lang in je maag; kort voor het sporten geeft dat meer kans op maag- en darmklachten. Eet ze daarom vooral bij je andere maaltijden. Wat en wanneer het best werkt, verschilt per persoon. In de dagboeken lagen de koolhydraten op trainingsdagen onder de richtlijn.',
            producten: [['pasta', 4], ['banaan', 1], ['krentenbol', 1], ['volkoren', 2], ['jam', 2], ['rijst', 4], ['aardappel', 3], ['ontbijtkoek', 1]],
            recepten: [
              { naam: 'Pasta met tomatengroentesaus en kipstukjes', pagina: 'pasta-met-tomatengroentesaus-en-kipstukjes', kh: 77, eiwit: 32, vet: 14, vezels: 15 },
              { naam: 'Rijst met kip en sperziebonen', pagina: 'rijst-met-kip-en-sperziebonen', kh: 64, eiwit: 26, vet: 16, vezels: 9 },
              { naam: 'Kippensoep met rijst', pagina: 'kippensoep-met-rijst', kh: 56, eiwit: 37, vet: 11, vezels: 13 },
            ],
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
            dan: 'drink je in elke pauze: ongeveer 150 tot 350 ml per 15 tot 20 minuten. Neem er iets kleins bij met {doel}.',
            // 15-30 g koolhydraten per uur bij 45-75 minuten inspanning en 150-350 ml vocht per
            // 15-20 minuten: document Voedingsinterventie. De 2%: McDermott e.a. (2017).
            doel: { stof: 'kh', perUur: [15, 30] },
            waarom: 'Bij een training van ongeveer een uur zijn kleine beetjes koolhydraten genoeg: ze vullen je eigen voorraad aan. Probeer op de training uit wat je goed verdraagt. Met regelmatig drinken voorkom je dat je meer dan 2% van je gewicht aan vocht verliest.',
            producten: [['sportdrank', 1], ['banaan', 1], ['rijstwafel', 2], ['dadel', 3], ['ontbijtkoek', 1]],
          },
          {
            id: 'eiwit-na',
            wanneer: 'Binnen 2 uur erna',
            venster: { na: [0, 2] },
            als: 'de training erop zit',
            dan: 'eet of drink je {doel}, ook als het al laat is. Komt er daarna geen maaltijd meer, neem dan een uur later nog zo\'n portie. Kwark, melk of yoghurt passen goed: dat eiwit wordt ook tijdens je slaap nog opgenomen.',
            // Na het sporten koolhydraten en eiwit samen: 0,8 g koolhydraten (ten hoogste ongeveer 1,2)
            // en 0,2-0,4 g eiwit per kg per uur, bij voorkeur in de eerste 2 uur: document Voedingsinterventie.
            // 0,3 tot 0,4 g per kg: 0,3 na belangrijke trainingen (Thomas e.a., 2016); 0,25 tot 0,4 binnen
            // 2 uur (Kerksick e.a., 2017); 0,4 na training van het hele lichaam (Heaton e.a., 2017); ten minste
            // ongeveer 0,4 per maaltijd (UEFA: Collins e.a., 2021). Meer in één keer is niet verspild
            // (Trommelen e.a., 2023).
            // Voor het slapen: ~0,4 g per kg binnen 3 uur voor bedtijd (UEFA: Collins e.a., 2021; 'preliminary
            // evidence'); 30-40 g caseïne voor het slapen (Jäger e.a., 2017, standpunt 14; Kerksick e.a., 2017,
            // standpunt 12); avondtraining, eiwit erna en caseïne voor het slapen: Res e.a. (2012). Na een training
            // tot 22:00 valt dit samen met de stap hierboven: geen aparte stap, wel zuivel als keuze.
            doel: [{ stof: 'kh', perKg: [0.8, 1.2] }, { stof: 'eiwit', perKg: [0.2, 0.4] }],
            waarom: 'Na het sporten heb je twee dingen nodig: koolhydraten om je voorraad weer aan te vullen en eiwit om je spieren te laten herstellen. Samen werkt dat het best, en in de eerste twee uur neemt je lichaam ze het snelst op. Na een avondtraining is dit ook je eiwit voor het slapen: eiwit in de laatste uren voor je gaat slapen helpt je spieren \'s nachts herstellen. Het bewijs daarvoor is nog voorlopig.',
            producten: [['chocomel', 1], ['banaan', 1], ['kwark', 1], ['krentenbol', 1], ['volkoren', 2], ['kipbeleg', 2], ['melk', 1], ['yoghurt', 1], ['pindakaas', 1]],
            recepten: [
              { naam: 'Banaankwark met walnoten', pagina: 'banaankwark-met-walnoten', kh: 30, eiwit: 21, vet: 14, vezels: 2 },
              { naam: 'Kwarkpannenkoeken met banaan en bosvruchten', pagina: 'kwarkpannenkoeken-met-banaan-en-bosvruchten', kh: 40, eiwit: 18, vet: 8, vezels: 6 },
              { naam: 'Mini pannenkoeken met yoghurt en appel', pagina: 'mini-pannenkoeken-met-yoghurt-en-appel', kh: 48, eiwit: 19, vet: 11, vezels: 6 },
            ],
          },
          {
            id: 'drinken-na',
            wanneer: 'De uren erna',
            als: 'je veel hebt gezweet',
            dan: 'drink je in de zes uur erna ongeveer anderhalf keer wat je aan zweet bent kwijtgeraakt: 1,5 liter voor elke kilo die je na de training lichter bent.',
            // Binnen 6 uur ongeveer 150% van het verloren zweetvocht: document Voedingsinterventie.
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
        // Per dag (document Voedingsinterventie): koolhydraten 5-7 g/kg, eiwit 0,8-1,2 g/kg,
        // vet 20-40% van de energie, vezels 30 g (vrouwen) of 40 g (mannen).
        pal: 1.7,
        dagdoel: [{ stof: 'kh', perKg: [5, 7] }, { stof: 'eiwit', perKg: [0.8, 1.2] }, { stof: 'vet', enPct: [20, 40] }, { stof: 'vezels', vast: { v: 30, m: 40 } }],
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
            pakken: ['Gevulde bidon', 'Tussendoortje in je tas', 'Ontbijt klaarzetten'],
          },
          {
            id: 'eten-voor',
            wanneer: '2 tot 4 uur ervoor',
            venster: { voor: [4, 2] },
            als: 'je vandaag speelt',
            dan: 'eet je in deze uren een maaltijd met {doel}: je ontbijt of lunch. Neem er een gewone portie eiwit bij en houd vet en vezels klein.',
            // 2-4 uur vooraf een koolhydraatrijke maaltijd, 1-2 g/kg: document Voedingsinterventie.
            // Aanvullen na de nacht ('overnight fast'), weinig vet en vezel: Thomas e.a. (2016).
            doel: { stof: 'kh', perKg: [1, 2] },
            waarom: 'Koolhydraten uit de uren voor de wedstrijd vullen je voorraad aan, vooral na een nacht zonder eten. Vet, vezels en veel eiwit blijven lang in je maag; kort voor de wedstrijd geeft dat meer kans op maag- en darmklachten. Eet ze daarom vooral bij je andere maaltijden.',
            producten: [['volkoren', 2], ['jam', 2], ['banaan', 1], ['krentenbol', 1], ['havermout', 1], ['melk', 1], ['ontbijtkoek', 1], ['pasta', 4]],
            recepten: [
              { naam: 'Havermoutpap met rozijnen', pagina: 'havermoutpap-met-rozijnen', kh: 42, eiwit: 12, vet: 5, vezels: 5 },
              { naam: 'Pannenkoek gevuld met fruit', pagina: 'pannenkoek-gevuld-met-fruit', kh: 43, eiwit: 13, vet: 8, vezels: 6 },
              { naam: 'Baghrir (pannenkoek met 1000 gaatjes)', pagina: 'baghrir', kh: 69, eiwit: 15, vet: 3, vezels: 10 },
              { naam: 'Pasta met tomatengroentesaus en kipstukjes', pagina: 'pasta-met-tomatengroentesaus-en-kipstukjes', kh: 77, eiwit: 32, vet: 14, vezels: 15 },
            ],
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
            wanneer: 'Tijdens de wedstrijd',
            venster: { tijdens: true },
            als: 'het spel stilligt of het rust is',
            dan: 'drink je: ongeveer 150 tot 350 ml per 15 tot 20 minuten. Neem in de rust ook iets kleins met {doel}.',
            // 15-30 g koolhydraten per uur bij 45-75 minuten inspanning en 150-350 ml vocht per
            // 15-20 minuten: document Voedingsinterventie. Mondspoelen: Thomas e.a. (2016).
            doel: { stof: 'kh', perUur: [15, 30] },
            waarom: 'Bij 45 tot 75 minuten intensief sporten zijn kleine beetjes koolhydraten genoeg. Zelfs je mond ermee spoelen kan al helpen, omdat je brein erop reageert. Met regelmatig drinken voorkom je dat je met een vochttekort de tweede helft in gaat.',
            producten: [['sportdrank', 1], ['banaan', 1], ['rijstwafel', 2], ['dadel', 3], ['ontbijtkoek', 1]],
          },
          {
            id: 'eiwit-na',
            wanneer: 'Binnen 2 uur erna',
            venster: { na: [0, 2] },
            als: 'de wedstrijd erop zit',
            dan: 'eet of drink je {doel}. Neem een uur later nog zo\'n portie, of eet dan je gewone maaltijd.',
            // Na het sporten koolhydraten en eiwit samen: 0,8 g koolhydraten (ten hoogste ongeveer 1,2)
            // en 0,2-0,4 g eiwit per kg per uur, bij voorkeur in de eerste 2 uur: document Voedingsinterventie.
            // 0,3 tot 0,4 g per kg: 0,3 na belangrijke trainingen (Thomas e.a., 2016); 0,25 tot 0,4 binnen
            // 2 uur (Kerksick e.a., 2017); 0,4 na training van het hele lichaam (Heaton e.a., 2017); ten minste
            // ongeveer 0,4 per maaltijd (UEFA: Collins e.a., 2021). Meer in één keer is niet verspild
            // (Trommelen e.a., 2023).
            doel: [{ stof: 'kh', perKg: [0.8, 1.2] }, { stof: 'eiwit', perKg: [0.2, 0.4] }],
            waarom: 'Na het sporten heb je twee dingen nodig: koolhydraten om je voorraad weer aan te vullen en eiwit om je spieren te laten herstellen. Samen werkt dat het best, en in de eerste twee uur neemt je lichaam ze het snelst op. Verdeel daarna je eiwit over de dag, met een portie bij elke maaltijd.',
            producten: [['chocomel', 1], ['banaan', 1], ['volkoren', 2], ['kipbeleg', 2], ['kwark', 1], ['krentenbol', 1], ['melk', 1], ['tonijn', 1], ['pindakaas', 1]],
            recepten: [
              { naam: 'Mini pannenkoeken met yoghurt en appel', pagina: 'mini-pannenkoeken-met-yoghurt-en-appel', kh: 48, eiwit: 19, vet: 11, vezels: 6 },
              { naam: 'Kwarkpannenkoeken met banaan en bosvruchten', pagina: 'kwarkpannenkoeken-met-banaan-en-bosvruchten', kh: 40, eiwit: 18, vet: 8, vezels: 6 },
              { naam: 'Banaankwark met walnoten', pagina: 'banaankwark-met-walnoten', kh: 30, eiwit: 21, vet: 14, vezels: 2 },
            ],
          },
          {
            id: 'drinken-na',
            wanneer: 'De uren erna',
            als: 'je veel hebt gezweet',
            dan: 'drink je in de zes uur erna ongeveer anderhalf keer wat je aan zweet bent kwijtgeraakt: 1,5 liter voor elke kilo die je na de wedstrijd lichter bent.',
            // Binnen 6 uur ongeveer 150% van het verloren zweetvocht: document Voedingsinterventie.
            // Veel alcohol in de herstelperiode afgeraden (Thomas e.a., 2016, p. 19 en 25 herdruk).
            waarom: 'Na het sporten verlies je nog vocht via zweet en urine, dus je hebt meer nodig dan je kwijt bent. Veel alcohol drijft vocht af; daarom wordt het in de uren na de wedstrijd afgeraden.',
          },
        ],
      },
      {
        id: 'rust',
        naam: 'Rustdag',
        // Koolhydraten op een rustdag: 3 tot 5 g per kg (Thomas e.a., 2016, tabel 1, 'licht'); het
        // document Voedingsinterventie noemt alleen 5-7 g/kg en gaat over dagen met sport.
        pal: 1.4,
        dagdoel: [{ stof: 'kh', perKg: [3, 5] }, { stof: 'eiwit', perKg: [0.8, 1.2] }, { stof: 'vet', enPct: [20, 40] }, { stof: 'vezels', vast: { v: 30, m: 40 } }],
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
            waarom: 'Je spieren bouwen ook de dag na een training nog op. Dat gaat het best met een gewone portie eiwit bij elke maaltijd, in plaats van alles in één keer. Met drie of vier maaltijden kom je zo op je eiwit voor de hele dag.',
            producten: [['volkoren', 2], ['kipbeleg', 2], ['melk', 1], ['kwark', 1], ['yoghurt', 1], ['kipfilet', 1], ['tonijn', 1], ['pindakaas', 1]],
          },
        ],

        // Rustdag, maar zelf nog sporten: dan geldt een ander schema. De speler kiest wat hij doet;
        // elke keuze heeft een knop en een eigen schema (tak). 'geen' is de knop voor niets.
        ook: {
          vraag: 'Ga je vandaag zelf nog sporten?',
          geen: 'Nee',
          keuzes: [
          // Krachttraining, in de sportschool of thuis. Het id blijft 'rust-sportschool': onder die
          // naam staan de aanpassingen van begeleiders in het Sheet.
          { knop: 'Krachttraining', tak: {
            id: 'rust-sportschool',
            naam: 'Rustdag met krachttraining',
            sport: 'de krachttraining',
            tijdvraag: 'Je begint met trainen om',
            uitleg: 'Voor krachttraining, in de sportschool of thuis. Het gaat hier vooral om eiwit; extra koolhydraten zijn niet nodig.',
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
            // pal: een dag met training, dus de waarde van de trainingsdag.
            pal: 1.7,
            dagdoel: [{ stof: 'kh', perKg: [3, 5] }, { stof: 'eiwit', perKg: [0.8, 1.2] }, { stof: 'vet', enPct: [20, 40] }, { stof: 'vezels', vast: { v: 30, m: 40 } }],
            slot: 'Dat was je dag met krachttraining. Zet je oefeningen in het logboek.',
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
                als: 'je vandaag krachttraining doet',
                dan: 'eet je in deze uren een gewone maaltijd met koolhydraten en eiwit. Train je vroeg, neem dan op zijn minst een klein tussendoortje.',
                // Henselmans e.a. (2022): minstens 15 g koolhydraten en 0,3 g eiwit per kg binnen 3 uur voor
                // de training. King e.a. (2022): het verschil zit vooral tussen nuchter en niet nuchter trainen.
                waarom: 'Bij krachttraining helpt vooral dat je niet met een lege maag begint. Na een gewone maaltijd voegt extra koolhydraten weinig toe; nuchter trainen kost wel herhalingen. Wat en wanneer het best werkt, verschilt per persoon.',
                pakken: ['Boterhammen met kipfilet of kaas', 'Kwark met banaan', 'Havermout met melk', 'Krentenbol', 'Banaan (als je vroeg traint)'],
              },
              {
                id: 'tijdens',
                wanneer: 'Tijdens het trainen',
                venster: { tijdens: true },
                als: 'je aan het trainen bent',
                dan: 'drink je water op dorst tussen de oefeningen door.',
                // Henselmans e.a. (2022), King e.a. (2022), Collins e.a. (2021).
                waarom: 'Heb je gegeten, dan is water genoeg bij ongeveer een uur krachttraining. Een sportdrank kan alleen helpen bij een lange, zware training of als je lang niets hebt gegeten. Drink genoeg om niet meer dan 2% van je gewicht aan vocht te verliezen.',
                pakken: ['Bidon met water'],
              },
              {
                id: 'eiwit-na',
                wanneer: 'Binnen 2 uur erna',
                venster: { na: [0, 2] },
                als: 'je klaar bent met trainen',
                dan: 'eet of drink je iets met {doel}. Meer mag ook.',
                // 0,3 g per kg na het sporten: Thomas e.a. (2016); 0,25 tot 0,4 g per kg binnen 2 uur:
                // Kerksick e.a. (2017, ISSN). Na een training van het hele lichaam wordt meer niet verspild
                // (Trommelen e.a., 2023). Timing telt minder dan het totaal per dag (Morton e.a., 2018).
                doel: { stof: 'eiwit', perKg: [0.3, 0.4] },
                // Train je 's avonds: zie de noot over eiwit voor het slapen bij de trainingsdag.
                waarom: 'Eiwit na het sporten helpt je spieren herstellen en opbouwen. Na een training van je hele lichaam is een grotere portie geen verspilling. De twee uur zijn geen harde grens: heb je kort voor de training een maaltijd met eiwit gegeten, dan telt die ook mee. Train je \'s avonds, dan zijn kwark, melk of yoghurt een goede keuze voor het slapen.',
                producten: [['kwark', 1], ['melk', 1], ['chocomel', 1], ['yoghurt', 1], ['volkoren', 1], ['kipbeleg', 1], ['pindakaas', 1]],
                recepten: [
                  { naam: 'Banaankwark met walnoten', pagina: 'banaankwark-met-walnoten', kh: 30, eiwit: 21, vet: 14, vezels: 2 },
                  { naam: 'Kwarkpannenkoeken met banaan en bosvruchten', pagina: 'kwarkpannenkoeken-met-banaan-en-bosvruchten', kh: 40, eiwit: 18, vet: 8, vezels: 6 },
                ],
              },
              {
                id: 'eiwit',
                wanneer: 'Verspreid over de dag',
                als: 'je spieren herstellen van de training',
                dan: 'eet je bij elke maaltijd {doel}, elke 3 tot 5 uur.',
                // 0,25 tot 0,3 g per kg per maaltijd, elke 3 tot 5 uur (Thomas e.a., 2016; Jäger e.a., 2017):
                // met vier eetmomenten 1,0 tot 1,2 g per kg per dag, binnen de 0,8-1,2 g/kg van het document
                // Voedingsinterventie. Tot 15 december 2026 stond hier 0,3-0,4 g/kg per maaltijd (samen ~1,6 g/kg:
                // Schoenfeld & Aragon, 2018; Morton e.a., 2018), bij een dagdoel van 1,2-2,0 g/kg.
                doel: { stof: 'eiwit', perKg: [0.25, 0.3] },
                waarom: 'Je spieren bouwen na de training nog minstens een dag op. Dat gaat het best met een portie eiwit bij elke maaltijd, in plaats van alles in één keer. Met vier eetmomenten kom je zo op je eiwit voor de hele dag.',
                producten: [['volkoren', 2], ['kipbeleg', 2], ['melk', 1], ['kwark', 1], ['yoghurt', 1], ['kipfilet', 1], ['tonijn', 1], ['pindakaas', 1]],
              },
            ],
          } },
          // Rustdag, maar zelf een duursport: fietsen, hardlopen, zwemmen. De speler vult in hoe
          // lang hij gaat (duurVrij). Het advies hangt daarvan af (bijDuur): korter dan drie kwartier
          // is er weinig bijzonders nodig, vanaf vijf kwartier meer onderweg en erna.
          { knop: 'Duursport', tak: {
            id: 'rust-duursport',
            naam: 'Rustdag met duursport',
            sport: 'het sporten',
            tijdvraag: 'Je begint om',
            tijdhint: 'Vul de tijd in, dan staan de kloktijden erbij.',
            uitleg: 'Voor fietsen, hardlopen, zwemmen of een andere sport waarbij je lang achter elkaar beweegt. Vul in hoe lang je gaat: het advies onderweg en erna past zich daarop aan.',
            start: '',
            duurMin: 60,
            duurVrij: true,
            duurVraag: 'Hoe lang ga je?',
            // Per dag als op een trainingsdag: 5-7 g koolhydraten per kg bij ongeveer een uur sporten
            // per dag (Thomas e.a., 2016, tabel 1; document Voedingsinterventie).
            pal: 1.7,
            dagdoel: [{ stof: 'kh', perKg: [5, 7] }, { stof: 'eiwit', perKg: [0.8, 1.2] }, { stof: 'vet', enPct: [20, 40] }, { stof: 'vezels', vast: { v: 30, m: 40 } }],
            // Korter dan drie kwartier: de koolhydraten van een lichte dag, 3-5 g per kg (Thomas e.a.,
            // 2016, tabel 1, 'light').
            bijDuur: [
              { vanafMin: 0, dagdoel: [{ stof: 'kh', perKg: [3, 5] }, { stof: 'eiwit', perKg: [0.8, 1.2] }, { stof: 'vet', enPct: [20, 40] }, { stof: 'vezels', vast: { v: 30, m: 40 } }] },
              { vanafMin: 45 },
            ],
            slot: 'Dat was je dag. Zet in het logboek wat je hebt gedaan.',
            stappen: [
              {
                id: 'eten-voor',
                wanneer: '2 tot 4 uur ervoor',
                venster: { voor: [4, 2] },
                als: 'je vandaag gaat sporten',
                dan: 'eet je in deze uren een maaltijd met {doel}. Neem er een gewone portie eiwit bij en houd vet en vezels klein.',
                // 2-4 uur vooraf een koolhydraatrijke maaltijd, 1-2 g/kg: document Voedingsinterventie.
                doel: { stof: 'kh', perKg: [1, 2] },
                waarom: 'Koolhydraten uit de uren voor het sporten vullen je voorraad aan en zijn je brandstof onderweg. Vet, vezels en veel eiwit blijven lang in je maag; kort voor het sporten geeft dat meer kans op maag- en darmklachten.',
                producten: [['volkoren', 2], ['jam', 2], ['banaan', 1], ['krentenbol', 1], ['havermout', 1], ['melk', 1], ['ontbijtkoek', 1], ['pasta', 4]],
                recepten: [
                  { naam: 'Havermoutpap met rozijnen', pagina: 'havermoutpap-met-rozijnen', kh: 42, eiwit: 12, vet: 5, vezels: 5 },
                  { naam: 'Pannenkoek gevuld met fruit', pagina: 'pannenkoek-gevuld-met-fruit', kh: 43, eiwit: 13, vet: 8, vezels: 6 },
                  { naam: 'Pasta met tomatengroentesaus en kipstukjes', pagina: 'pasta-met-tomatengroentesaus-en-kipstukjes', kh: 77, eiwit: 32, vet: 14, vezels: 15 },
                ],
                bijDuur: [
                  // Kort: geen aparte maaltijd vooraf (eigen afleiding, zie BRONNEN.md).
                  { vanafMin: 0, dan: 'eet je gewoon zoals op een rustdag. Begin alleen niet met een lege maag: neem zo nodig een klein tussendoortje.',
                    doel: null, producten: null, recepten: null, pakken: ['Banaan', 'Krentenbol', 'Boterham met beleg'],
                    waarom: 'Voor een korte inspanning heeft je lichaam genoeg voorraad. Een aparte maaltijd vooraf is niet nodig.' },
                  { vanafMin: 45 },
                ],
              },
              {
                id: 'drinken-voor',
                wanneer: '2 tot 4 uur ervoor',
                venster: { voor: [4, 2] },
                als: 'je goed gehydrateerd wilt beginnen',
                dan: 'drink je in deze uren {doel}.',
                doel: { stof: 'vocht', perKg: [5, 10] },
                waarom: 'Wie met een vochttekort begint, presteert minder. Lichtgele urine is het teken dat je genoeg hebt gedronken.',
                producten: [['water', 2], ['bidon', 1]],
              },
              {
                id: 'tijdens',
                wanneer: 'Onderweg',
                venster: { tijdens: true },
                als: 'je bezig bent',
                dan: 'drink je regelmatig: ongeveer 150 tot 350 ml per 15 tot 20 minuten. Neem er iets kleins bij met {doel}.',
                // Tot 75 minuten: 15-30 g koolhydraten per uur (document Voedingsinterventie, 45-75 minuten).
                // Langer (1 tot 2,5 uur): 30-60 g per uur (Thomas e.a., 2016, tabel 1). Korter dan 45 minuten:
                // niet nodig (Thomas e.a., 2016, tabel 1).
                doel: { stof: 'kh', perUur: [15, 30] },
                waarom: 'Bij ongeveer een uur sporten helpen kleine beetjes koolhydraten om het tempo vol te houden. Probeer uit wat je goed verdraagt.',
                producten: [['sportdrank', 1], ['banaan', 1], ['rijstwafel', 2], ['dadel', 3], ['ontbijtkoek', 1], ['krentenbol', 1]],
                bijDuur: [
                  { vanafMin: 0, dan: 'drink je water als je dorst hebt. Eten onderweg is niet nodig.',
                    doel: null, producten: null, pakken: ['Bidon met water'],
                    waarom: 'Korter dan drie kwartier heeft je lichaam genoeg voorraad; water is dan genoeg.' },
                  { vanafMin: 45 },
                  { vanafMin: 76, dan: 'drink je regelmatig: ongeveer 150 tot 350 ml per 15 tot 20 minuten. Neem vanaf het begin {doel}, verdeeld over kleine beetjes.',
                    doel: { stof: 'kh', perUur: [30, 60] },
                    waarom: 'Hoe langer je gaat, hoe meer je van je voorraad gebruikt. Wie pas eet als de benen leeg zijn, is te laat: begin er in het eerste half uur mee. Voor tochten langer dan tweeënhalf uur is dit schema niet gemaakt.' },
                ],
              },
              {
                id: 'eiwit-na',
                wanneer: 'Binnen 2 uur erna',
                venster: { na: [0, 2] },
                als: 'je klaar bent',
                dan: 'eet of drink je {doel}. Neem een uur later nog zo\'n portie, of eet dan je gewone maaltijd.',
                // 0,8 g koolhydraten (ten hoogste ongeveer 1,2) en 0,2-0,4 g eiwit per kg per uur: document Voedingsinterventie.
                doel: [{ stof: 'kh', perKg: [0.8, 1.2] }, { stof: 'eiwit', perKg: [0.2, 0.4] }],
                waarom: 'Na het sporten heb je twee dingen nodig: koolhydraten om je voorraad weer aan te vullen en eiwit om je spieren te laten herstellen. Samen werkt dat het best, en in de eerste twee uur neemt je lichaam ze het snelst op.',
                producten: [['chocomel', 1], ['banaan', 1], ['volkoren', 2], ['kipbeleg', 2], ['kwark', 1], ['krentenbol', 1], ['melk', 1], ['tonijn', 1], ['pindakaas', 1]],
                recepten: [
                  { naam: 'Mini pannenkoeken met yoghurt en appel', pagina: 'mini-pannenkoeken-met-yoghurt-en-appel', kh: 48, eiwit: 19, vet: 11, vezels: 6 },
                  { naam: 'Kwarkpannenkoeken met banaan en bosvruchten', pagina: 'kwarkpannenkoeken-met-banaan-en-bosvruchten', kh: 40, eiwit: 18, vet: 8, vezels: 6 },
                  { naam: 'Banaankwark met walnoten', pagina: 'banaankwark-met-walnoten', kh: 30, eiwit: 21, vet: 14, vezels: 2 },
                ],
                bijDuur: [
                  // Kort: geen aparte herstelportie (eigen afleiding, zie BRONNEN.md).
                  { vanafMin: 0, dan: 'hoef je niets apart te nemen. Eet je volgende gewone maaltijd, met een portie eiwit erbij.',
                    doel: null, producten: null, recepten: null, pakken: ['Je gewone maaltijd', 'Kwark of yoghurt', 'Boterham met kipfilet of ei'],
                    waarom: 'Na een korte inspanning is je voorraad nauwelijks aangesproken. Je gewone maaltijden vullen die vanzelf aan.' },
                  { vanafMin: 45 },
                  { vanafMin: 90, dan: 'eet of drink je zo snel als het lukt {doel}. Neem een uur later nog zo\'n portie en eet daarna een gewone maaltijd.',
                    waarom: 'Na een lange duurinspanning is je voorraad koolhydraten grotendeels op. Hoe eerder je begint met aanvullen, hoe meer er terug is voor de volgende training; eiwit helpt je spieren herstellen. Wacht dus niet tot het avondeten.' },
                ],
              },
              {
                id: 'drinken-na',
                wanneer: 'De uren erna',
                als: 'je klaar bent',
                dan: 'drink je de rest van de dag bij elke maaltijd en tussendoor, tot je urine weer lichtgeel is.',
                waarom: 'Na het sporten verlies je nog vocht via zweet en urine, dus je hebt meer nodig dan je kwijt bent. Hoe langer je bent gegaan en hoe warmer het was, hoe meer.',
                bijDuur: [
                  { vanafMin: 0, dan: 'drink je gewoon op dorst en bij je maaltijd.',
                    waarom: 'Na een korte inspanning ben je weinig vocht kwijt. Was het warm of heb je veel gezweet, drink dan wat meer.' },
                  { vanafMin: 45 },
                  { vanafMin: 90, dan: 'drink je ruim: de eerste uren bij elke maaltijd en tussendoor, ongeveer anderhalf keer wat je aan zweet bent kwijtgeraakt. Lichtgele urine is het teken dat je weer genoeg hebt.' },
                ],
              },
            ],
          } },
          ],
        },
      },
    ],
  },

  bewegen: {
    titel: 'Samen trainen',
    intro: 'Spreek af wanneer je traint, bekijk het schema en vink af wat je hebt gedaan.',

    // De gedeelde opslag: het adres van de web-app bij het Google Sheet van de club
    // (begint met https://script.google.com/ en eindigt op /exec).
    // Hoe je die maakt staat in koppeling/LEESMIJ.md.
    // Leeg = proefversie: de agenda staat alleen op het eigen toestel en het logboek kan niet gedeeld worden.
    koppeling: {
      adres: 'https://script.google.com/macros/s/AKfycbwELThHJOE_hl2RQx-qyPqFfHlIqZ29sa97hxblB2PiISuBwhM9nUUEp___2cn0G0rIyQ/exec',
    },

    agenda: {
      plek: 'Sportschool',
      proefnoot: 'Proefversie: deze agenda staat nu alleen op jouw telefoon. Anderen zien hem pas als er een gedeelde opslag is gekoppeld.',
      // Hoeveel weken de kalender in één keer laat zien.
      weken: 5,
      // Vaste momenten van het team; de kalender kleurt die dagen licht.
      // dag: ma, di, wo, do, vr, za of zo. Haal een regel weg als het moment vervalt.
      // Dit is de lijst om mee te beginnen: stelt een begeleider de vaste trainingen in de
      // app in (Team > Instellingen), dan geldt die lijst en doet deze niet meer mee.
      vast: [
        { dag: 'di', naam: 'Teamtraining', tijd: '20:30' },
        { dag: 'do', naam: 'Teamtraining', tijd: '20:30' },
      ],
    },

    // De range: op hoeveel dagen per week doe je oefeningen? Volgens het krachtschema
    // (kracht.seizoen hieronder): in de competitie 2x per week, 1x bij 2 wedstrijden.
    // In de voorbereiding (opbouw: 3x) zet je max op 3.
    weekdoel: {
      min: 1,
      max: 2,
      binnen: 'Je zit in de range van deze week.',
      boven: 'Je zit boven de range. Plan ook een rustdag in.',
    },

    // Het krachtschema voor de sportschool (uit 'Krachttraining korfbal tabellen.docx',
    // december 2026; tijdelijk, het kan nog veranderen). Het logboek laat per dag de
    // oefeningen zien; een speler klapt er een open, ziet wat hij moet doen en logt het.
    //
    // Per oefening:
    //   id          vaste korte naam; verander die niet meer als er al mee gelogd is
    //               (het logboek en de grafiek zoeken de oefening op met deze id)
    //   nr, naam    zoals in het schema; houd de naam korter dan 40 tekens
    //   uitleg      langere omschrijving (mag weg)
    //   dosering    sets x herhalingen zoals in het schema. Het eerste getal en het
    //               getal na de x worden vooraf ingevuld; 'per been' of 'per kant'
    //               komt mee in het logboek.
    //   eenheid     wat je telt per set: herhalingen (als je niets invult), seconden of meter
    //   stap        hoeveel de plus- en minknop bij het aantal doen (standaard 1)
    //   gewicht     staat hier tekst, dan kan de speler een gewicht invullen; de tekst
    //               zegt welk gewicht (bijvoorbeeld 'per dumbbell'). Weglaten = geen gewicht.
    //   gewichtStap hoeveel kilo de plus- en minknop doen (standaard 2,5)
    //   video       een uitlegvideo: een YouTube- of Vimeo-link, of een eigen filmpje
    //               dat in de map video/ staat ('video/trapbar.mp4'). Leeg = geen knop.
    kracht: {
      dagen: [
        {
          id: 'A',
          naam: 'Dag A',
          thema: 'Onderlichaam, sprong, landing en anti-rotatie',
          noot: '',
          oefeningen: [
            { id: 'a-dropbox', nr: '1', naam: 'Drop landing naar box jump', uitleg: 'Drop landing van 30 cm, direct door naar box jump.',
              dosering: '4 x 3', intensiteit: 'Maximaal, lichaamsgewicht', tempo: 'Kort grondcontact', rust: '90 s',
              doel: 'Reactieve sprongkracht voor rebound en tweede bal', video: '' },
            { id: 'a-trapbar', nr: '2', naam: 'Trap bar deadlift',
              dosering: '4 x 4–6', intensiteit: '80–85% van je max, stop als je er nog 2 had gekund', tempo: '2 s omlaag, direct snel omhoog', rust: '3 min',
              doel: 'Basiskracht voor sprinten, springen en positie houden', gewicht: 'totaal op de stang', video: '' },
            { id: 'a-rdl', nr: '3a', naam: 'Eenbenige RDL', uitleg: 'Met dumbbell of kettlebell. Progressie: eenbenige RDL met medicine ball, waarbij een teamgenoot de bal toegooit en je hem vangt en teruggooit vanuit de RDL-houding.',
              dosering: '3 x 8 per been', intensiteit: 'Stop als je er nog 2–3 had gekund', tempo: '3 s omlaag, direct 1 s omhoog', rust: 'Geen, direct door naar de Pallof press',
              doel: 'Hamstrings, explosiviteit en stabiliteit', gewicht: 'per dumbbell of kettlebell', gewichtStap: 2, video: '' },
            { id: 'a-pallof', nr: '3b', naam: 'Pallof press', uitleg: 'Met een kabel of band.',
              dosering: '3 x 10 per kant', intensiteit: '2 s vasthouden', tempo: 'Gecontroleerd', rust: '90 s, daarna weer de eenbenige RDL',
              doel: 'Romp blijft recht als je opzij geduwd wordt', gewicht: 'op de kabel (leeg bij een band)', video: '' },
            { id: 'a-nordic', nr: '4', naam: 'Nordic hamstring curl', uitleg: 'Eventueel met een teamgenoot.',
              dosering: '3 x 4–6', intensiteit: 'Zo langzaam mogelijk zakken', tempo: '4–5 s omlaag', rust: '2 min',
              doel: 'Minder kans op hamstringblessures', video: '' },
            { id: 'a-copenhagen', nr: '5a', naam: 'Copenhagen adductor plank',
              dosering: '3 x 20–30 s per kant', eenheid: 'seconden', stap: 5, intensiteit: 'Eerst knie als steunpunt, later de voet', tempo: 'Statisch', rust: 'Geen, direct door naar de eenbenige glute bridge',
              doel: 'Lies sterker voor zijwaarts bewegen en draaien', video: '' },
            { id: 'a-bridge', nr: '5b', naam: 'Eenbenige glute bridge',
              dosering: '3 x 10–12 per been', intensiteit: 'Dumbbell of stang op de heup als het te makkelijk wordt', tempo: '2 s vasthouden boven', rust: '60 s, daarna weer de Copenhagen adductor plank',
              doel: 'Bilspieren voor afzet en heupcontrole bij landen', gewicht: 'op de heup (leeg zonder gewicht)', video: '' },
            { id: 'a-carry', nr: '6', naam: 'Suitcase carry', uitleg: 'Met één zware dumbbell.',
              dosering: '3 x 20 m per kant', eenheid: 'meter', stap: 5, intensiteit: 'Zwaar, rechtop blijven', tempo: 'Rustig lopen', rust: '60 s',
              doel: 'Niet opzij knikken bij contact, en rompbalans', gewicht: 'de dumbbell', gewichtStap: 2, video: '' },
          ],
        },
        {
          id: 'B',
          naam: 'Dag B',
          thema: 'Werpen, rotatie en duelkracht',
          noot: '',
          oefeningen: [
            { id: 'b-boxjump', nr: '1', naam: 'Box jump', uitleg: 'Vanuit stand.',
              dosering: '4 x 3', intensiteit: 'Maximaal, box op 70–90% van je max', tempo: 'Explosief, stil landen', rust: '90 s',
              doel: 'Verticale sprong voor schot en rebound', video: '' },
            { id: 'b-mbsquat', nr: '2', naam: 'Medicine ball squat to overhead', uitleg: 'Gooien en vangen, alleen of met een teamgenoot.',
              dosering: '4 x 4', intensiteit: 'Bal 3–5 kg, maximaal', tempo: 'Diep zakken, explosief strekken', rust: '60–90 s',
              doel: 'Dezelfde beweging als het afstandsschot', gewicht: 'de bal', gewichtStap: 1, video: '' },
            { id: 'b-mbrotatie', nr: '3', naam: 'Medicine ball rotatieworp', uitleg: 'Naast de romp, tegen de muur of naar een teamgenoot.',
              dosering: '3 x 6 per kant', intensiteit: 'Bal 3–4 kg, maximaal', tempo: 'Heup eerst, armen volgen', rust: '60 s',
              doel: 'Rotatiekracht voor passen en schieten onder druk', gewicht: 'de bal', gewichtStap: 1, video: '' },
            { id: 'b-bulgarian', nr: '4', naam: 'Bulgarian split squat',
              dosering: '3 x 6–8 per been', intensiteit: 'Dumbbells, stop als je er nog 2 had gekund', tempo: '2 s omlaag, direct 1 s omhoog', rust: '2 min',
              doel: 'Stevig staan en afzetten op één been', gewicht: 'per dumbbell', gewichtStap: 2, video: '' },
            { id: 'b-landmine', nr: '5', naam: 'Landmine rotational press', uitleg: 'In spreidstand.',
              dosering: '3 x 6 per kant', intensiteit: 'Stop als je er nog 2 had gekund', tempo: 'Explosief omhoog', rust: '90 s',
              doel: 'Kracht van heup via romp naar arm, afschermen', gewicht: 'op de stang', video: '' },
            { id: 'b-optrekken', nr: '6', naam: 'Optrekken', uitleg: 'Chin-up of pull-up.',
              dosering: '3–4 x 5–8', intensiteit: 'Met elastiek of machine, eventueel met extra gewicht', tempo: '2 s omlaag, direct 1 s omhoog', rust: '2 min',
              doel: 'Rug en grip voor de bal veroveren bij rebound', gewicht: 'extra (leeg zonder gewicht)', video: '' },
            { id: 'b-woodchop', nr: '7', naam: 'Kabel woodchop en lift', uitleg: 'Van hoog naar laag en van laag naar hoog.',
              dosering: '3 x 8 per kant per richting', intensiteit: 'Stop als je er nog 2–3 had gekund', tempo: 'Snel draaien, rustig terug', rust: '60 s',
              doel: 'Rotatiekracht in beide richtingen', gewicht: 'op de kabel', video: '' },
          ],
        },
      ],

      // Onder de lijst van elke dag (leeg = geen tekst). Afkortingen uit het schema (RIR,
      // tempo 2-0-X, oefening 3a/3b om en om) staan uitgeschreven bij de oefening zelf.
      noot: '',

      // Boven de lijst, om open te klappen. Ook hier kan bij elke oefening een video. Maakt een
      // begeleider in de app een eigen warming-up (Team > Programma > Warming-up), dan gaat die voor.
      warmingup: {
        titel: 'Warming-up, 12 tot 15 minuten',
        tekst: 'Elke gymtraining begint hiermee: warming-up en blessurepreventie.',
        oefeningen: [
          { blok: 'Opwarmen', naam: 'Fiets, roeier of skippings', dosering: '3 min, rustig opbouwen', doel: 'Lichaamstemperatuur omhoog', video: '' },
          { blok: 'Mobiliseren', naam: 'World’s greatest stretch', dosering: '3x per kant', doel: 'Heup, borstwervels, enkel', video: '' },
          { blok: 'Mobiliseren', naam: 'Enkel-dorsaalflexie tegen de muur', dosering: '10x per kant', doel: 'Meer enkelbeweeglijkheid, betere landingen', video: '' },
          { blok: 'Activeren', naam: 'Banded lateral walk (band boven de knieën)', dosering: '2 x 10 stappen per kant', doel: 'Heupspieren tegen knie naar binnen', video: '' },
          { blok: 'Activeren', naam: 'Dead bug (rug plat op de grond)', dosering: '2 x 8 per kant', doel: 'Rompcontrole voor sprongen en duels', video: '' },
          { blok: 'Balans', naam: 'Op één been staan, bal overgooien of ogen dicht', dosering: '2 x 30 s per been', doel: 'Enkelstabiliteit, minder verstuikingen en proprioceptie', video: '' },
          { blok: 'Landen', naam: 'Drop landing van een kastje van 30 cm', dosering: '2 x 5', doel: 'Knie boven de voet, zacht en stil landen', video: '' },
          { blok: 'Landen', naam: 'Pogo jumps (snel, stijve enkels)', dosering: '2 x 10', doel: 'Reactieve kracht van kuit en achillespees', video: '' },
          { blok: 'Activeren', naam: 'Een paar snelle sprongen', dosering: '3–10 herhalingen', doel: 'Hartslag verhogen voor de training', video: '' },
        ],
      },

      // Onder de lijst, om open te klappen.
      seizoen: {
        titel: 'Seizoensplanning en voorbeeldweek',
        tekst: 'Het jaar loopt van opbouw naar maximale kracht en daarna naar power. In de competitie gaat het om onderhoud.',
        fasen: [
          { naam: '1. Opbouw', wanneer: 'Start voorbereiding (zomer)', duur: '3–4 weken', perWeek: '3x', focus: 'Techniek, spiermassa, pezen sterker maken, preventie' },
          { naam: '2. Maximale kracht', wanneer: 'Midden voorbereiding', duur: '3–4 weken', perWeek: '2x', focus: 'Zware basisoefeningen, eenbenige kracht' },
          { naam: '3. Power', wanneer: 'Laatste weken voor de competitie', duur: '2–3 weken', perWeek: '2x', focus: 'Sprongen, worpen, snelle lifts, minder volume' },
          { naam: '4. Competitie', wanneer: 'Veld- en zaalseizoen', duur: 'Doorlopend', perWeek: '2x (1x bij 2 wedstrijden)', focus: 'Kracht en power vasthouden, fris aan de wedstrijd' },
          { naam: '5. Overgang', wanneer: 'Winterstop of na het seizoen', duur: '1–3 weken', perWeek: '1–2x', focus: 'Actief herstel, zwakke punten, licht volume' },
        ],
        regel: 'Zware oefeningen en veel sprongen minimaal 48 uur voor een wedstrijd. De dag ervoor alleen een korte activatie.',
        weekTitel: 'Voorbeeldweek in de competitie (wedstrijd op zaterdag)',
        week: [
          ['Zondag', 'Rust of herstel (fietsen, mobiliteit)'],
          ['Maandag', 'Gym dag A (zwaar)'],
          ['Dinsdag', 'Teamtraining'],
          ['Woensdag', 'Gym dag B'],
          ['Donderdag', 'Teamtraining'],
          ['Vrijdag', 'Korte activatie of rust'],
          ['Zaterdag', 'Wedstrijd'],
        ],
      },
    },

    // Schema's die een begeleider (trainer, fysio) in de app maakt: Team > Schema's. Hij
    // tikt zelf de dagen en de oefeningen in. Een teamschema vervangt voor dat team het
    // krachtschema hierboven; een eigen schema geldt voor één speler, bijvoorbeeld bij een
    // blessure. Ze staan in het Sheet (tabblad Schema), niet hier. Tikt hij een oefening
    // in die hierboven staat (dezelfde naam), dan horen de uitleg en de video erbij.
    // Het beheer voor begeleiders (Bewegen > Team > Programma en Instellingen): de wedstrijden in de opslag, de
    // teksten van de voedingsgids en het opruimen van de opslag.
    beheer: {
      oud: 'Dit kan nog niet: het script bij het Sheet is een oudere versie. Meld het aan de beheerder.',
      wedstrijdNoot: 'Een wedstrijd komt erbij vanaf de computer waarop de analyse draait.',
      alleenAlles: 'De vaste trainingen, de codes en het opruimen zijn er voor wie beide teams begeleidt.',
      // De voedingsgids (Team > Programma > Voedingsgids, of 'Wijzigen' bij een moment op de route).
      voedingNoot: 'Alles staat ook in het Sheet, tabblad Voeding.',
      // Een wedstrijd laten analyseren (Team > Programma > Wedstrijden).
      analyseKort: 'Upload de video van de wedstrijd. Het AI-model analyseert hem; daarna kijk jij hem na voordat het team hem ziet.',
      // Wat een begeleider aanlevert (boven het formulier). Zie korfbal-analyse README: de analyse
      // slaat alles buiten de twee helften over en kent alleen bepaalde scoreborden.
      aanleveren: [
        'Een opname van de livestream met het scorebord in beeld (Die Haghe, HKD of Korfbal League 2). Beelden vanaf de tribune werken niet.',
        'De hele stream mag, met voorbeschouwing, rust en interviews: die slaat de analyse over.',
        'Eén wedstrijd per video, met beide helften. Het originele bestand, niet via WhatsApp.',
        'Kies de shirtkleuren goed: daaraan herkent de analyse wie wie is.',
        'Upload via wifi en houd dit scherm open. Na ongeveer een uur staat de wedstrijd klaar om na te kijken.',
      ],
      conceptKort: 'kijk hem na en laat hem dan aan het team zien',
      // Het Google Sheet (Team > Instellingen > Google Sheet).
      sheetNoot: 'Alles wat begeleiders in de app aanpassen, staat ook in het Google Sheet van de club. Daar kun je het terugvinden en met de hand aanpassen. Het eerste tabblad, Uitleg, zegt wat waar staat.',
      sheetToegang: 'Openen lukt alleen met een Google-account dat toegang heeft. Vraag die aan wie het Sheet beheert.',
      vulNoot: 'Zet de voedingsgids, de oefeningen, de begrippen, de warming-up, het krachtschema en de vaste trainingen uit de app in het Sheet, zodat je ze daar ook kunt aanpassen. Wat er al staat, blijft staan. Let op: verandert de app later een tekst, dan zie je dat niet bij wat al in het Sheet staat.',
      vulVraag: 'De inhoud van de app in het Sheet zetten? Wat er al staat, blijft staan.',
      doelHulp: 'Op de plek van {doel} komt de uitgerekende hoeveelheid. Laat {doel} staan.',
      doelFout: 'Laat {doel} staan in de tekst bij ‘dan’: daar komt de hoeveelheid.',
      vakLet: 'Iedereen ziet dit tekstvak boven het schema van die dag.',
      // Onder het schema van een dag, alleen voor begeleiders: wat is een moment en wat een tekstvak.
      erbijKop: 'Voor begeleiders: iets toevoegen aan deze dag',
      momentUitleg: 'Een extra stap op de route, tussen de andere stappen: met een tijdstip, ‘als … dan …’ en uitleg. Bijvoorbeeld: samen eten in de kantine na de wedstrijd.',
      vakUitleg: 'Een mededeling boven de route, zonder tijdstip. Bijvoorbeeld: neem zaterdag je eigen bidon mee.',
      stapLet: 'Iedereen ziet deze tekst in de voedingsgids. De hoeveelheden zelf komen uit de richtlijnen en veranderen niet mee.',
      ruimLet: 'Wat je weghaalt, is weg uit het Sheet en uit dit overzicht. Spelers houden hun eigen logboek en testen op hun telefoon.',
      // Testen (Team > Programma > Testen, of 'Testen kiezen' bij een testdag).
      testdagNoot: 'Spelers zien op deze dag alleen deze testen.',
      testdagHulp: 'Plan een testdag in de agenda: Moment voorstellen, Dit is een testdag. Daarna kies je hier de testen.',
      // De vaste trainingen van de week.
      vastNoot: 'De kalender in de agenda kleurt deze dagen licht.',
      vastLet: 'Iedereen ziet dit in de agenda. Aanmelden hoeft hier niet voor: het laat alleen zien wanneer het team traint.',
      // De naam van een speler herstellen (bij de speler, onder Spelers).
      naamHulp: 'Staat de speler er ook onder de goede naam? Kies of typ dan precies die naam: de twee worden samengevoegd.',
      naamLet: 'Alles onder de oude naam komt onder de goede: logboek, testen, aanmeldingen en een eigen schema. De telefoon van de speler neemt de goede naam vanzelf over.',
      // Begeleiders en codes (voor wie beide teams begeleidt).
      toegangNoot: 'Wie krijgt als begeleider toegang, en met welke code komt een team binnen.',
      wieLet: 'Met ‘Beide teams’ kan deze begeleider ook dit beheer gebruiken. Geef de code zelf door; de app laat hem later niet meer zien.',
      wieCode: 'Minstens 6 tekens. Neem iets dat niet te raden is.',
      teamcodeLet: 'Alle spelers van dit team vullen daarna de nieuwe code in. Tot dan zien ze de agenda niet en wordt er niets verstuurd; wat ze loggen blijft op hun telefoon staan.',
      gedeeldLet: 'Iedereen die deze code gebruikt, vult daarna de nieuwe in. Leeg = deze code werkt niet meer.',
      algemeenLet: 'Wie deze code heeft, ziet beide teams en kan ook dit beheer gebruiken. Veiliger is een eigen code per begeleider; dan kan deze leeg.',
      codeFout: 'Een code is {min} tot 40 tekens en begint met een letter of een cijfer.',
      dubbelFout: 'Die code is al in gebruik. Kies een andere.',
      zelfFout: 'Dit kan niet: je zou daarna zelf niet meer bij het beheer kunnen.',
      veranderdFout: 'De lijst is intussen veranderd. Ga terug en probeer het opnieuw.',
      // Het menu onder Programma en Instellingen: wat er onder een regel staat als de app er geen stand bij kan zetten.
      menu: {
        periodes: 'Het seizoen indelen: welke periode, hoeveel dagen per week, welk schema',
        warming: 'De warming-up die het team voor elke training doet',
        oefeningen: 'Uitleg, nut en video bij een oefening',
        begrippen: 'Wat betekent een term, en hoe train je goed',
        vast: 'De vaste trainingen van de week',
        voeding: 'Momenten van de voedingsgids en eigen tekstvakken',
        wedstrijden: 'Een wedstrijd laten analyseren en nakijken',
        testen: 'Testen klaarzetten en per testdag kiezen',
        sheet: 'Alles terugvinden en met de hand aanpassen',
        toegang: 'Wie toegang heeft, en de codes van de teams',
        opslag: 'Hoeveel er staat, en opruimen',
        oud: 'Periodes, oefeningen en begrippen kunnen nog niet: het script bij het Sheet is een oudere versie. Meld het aan de beheerder.',
      },
      // Trainingsperiodes.
      periodeNoot: 'In een periode ziet het team de naam, waar het om gaat en hoeveel dagen per week. Bij Schema’s maak je een eigen schema voor een periode.',
      periodeLet: 'Iedereen van dat team ziet dit bij Training. Zonder einddatum loopt de periode tot de volgende begint.',
      periodeDagen: 'Hierop rekent het logboek de week af. Laat beide leeg voor {min} tot {max} dagen, zoals nu.',
      periodeWeg: 'Het schema dat bij deze periode hoort gaat ook weg.',
      // Oefeningen: uitleg, nut en video.
      oefNoot: 'Wat je hier bij een oefening zet, zien spelers als ze hem bij Training openklappen. De naam moet gelijk zijn aan de naam in het schema.',
      oefVideo: 'Een link naar YouTube of Vimeo speelt in de app. Begin met https://',
      oefGewicht: 'Bijvoorbeeld: per dumbbell, totaal op de stang. Leeg = zoals het nu is.',
      oefLet: 'Dit geldt voor beide teams en voor elk schema waar de oefening in staat.',
      videoFout: 'De link naar de video moet met https:// beginnen en mag geen spaties hebben.',
      // Begrippen.
      begripNoot: 'Spelers vinden deze lijst onder het schema. Staat een begrip in de tekst bij een oefening, dan kunnen ze erop tikken.',
      begripOok: 'Andere schrijfwijzen, met een komma ertussen. Bijvoorbeeld: RIR, reps in reserve',
      begripLet: 'Dit geldt voor beide teams.',
      begripTerug: 'Terug naar de tekst uit de app',
    },

    eigenSchema: {
      // Wat de speler boven zijn training ziet: bij een eigen schema met oefeningen, en
      // bij alleen een opmerking van de begeleider.
      titel: 'Jouw eigen schema',
      titelNoot: 'Van je begeleider',
      // In het formulier van de begeleider, bij het schema van een speler.
      nootVraag: 'Waar moet de speler op letten?',
      nootTip: 'bijvoorbeeld: geen sprongen, pijnvrij trainen',
      let: 'De speler ziet dit onder zijn eigen naam. Schrijf op wat hij moet doen, geen medische gegevens.',
      // In het formulier van de begeleider, bij het teamschema.
      teamNootVraag: 'Opmerking bij het schema (mag leeg blijven)',
      teamLet: 'Het hele team ziet dit bij Training, in plaats van het schema dat er nu staat.',
      periodeLet: 'Het team ziet dit schema bij Training zolang deze periode loopt. Daarvoor en daarna geldt het gewone teamschema.',
      // Bij elke dag in het formulier.
      themaTip: 'Waar gaat deze dag over? (mag leeg blijven)',
      // Een eigen schema voor meer spelers tegelijk.
      groepVraag: 'Voor wie?',
      groepHulp: 'Tik de spelers aan, of typ een naam die er nog niet staat. Ze krijgen allemaal hetzelfde schema.',
      uitlegHulp: 'Uitleg of een video bij een oefening zet je bij Programma > Oefeningen.',
      // De warming-up, in hetzelfde formulier (Team > Programma > Warming-up).
      warmingTitel: 'Titel',
      warmingNoot: 'Tekst boven de lijst (mag leeg blijven)',
      warmingLet: 'Het team ziet dit bij Training, boven het schema, in plaats van de warming-up die er nu staat.',
      // Een schema plakken uit Excel, Google Sheets of Word.
      plakKnop: 'Plakken uit Excel, Google Sheets of Word',
      plakVraag: 'Plak hier de oefeningen',
      plakHulp: 'Kopieer de rijen uit je eigen schema, met de kopregel erbij als die er is (Oefening, Sets, Herhalingen, Rust). Een regel met alleen een naam, zoals Dag A of Benen:, begint een nieuwe dag. Je ziet eerst wat de app ervan maakt.',
      plakHulpWarming: 'Kopieer de rijen uit je eigen warming-up, met de kopregel erbij als die er is (Blok, Oefening, Hoeveel, Waarom). Een regel met alleen een naam, zoals Opwarmen:, begint een nieuw blok. Je ziet eerst wat de app ervan maakt.',
    },

    // De periode waarin het team zit (een begeleider deelt het seizoen in: Team > Programma >
    // Trainingsperiodes). Zolang er geen periodes zijn ingesteld staat hier niets van in beeld
    // en geldt 'weekdoel' hierboven.
    periode: {
      kop: 'Deze periode',
      perWeek: '{dagen} per week',
      // In het uitklapvak met de seizoensplanning, boven de periodes van de club.
      lijstTitel: 'De indeling van dit seizoen',
    },

    // Begrippen en tips: de lijst om mee te beginnen. Spelers zien hem onder het schema bij
    // Training; staat een begrip in de tekst bij een oefening, dan kunnen ze erop tikken.
    // Begeleiders vullen hem in de app aan (Team > Programma > Begrippen); wat zij veranderen
    // staat in het Sheet (tabblad Begrippen) en gaat voor op wat hier staat.
    //   id      vaste korte naam (kleine letters, cijfers, streepjes); niet meer veranderen
    //   groep   onder welk kopje
    //   term    het begrip
    //   ook     andere schrijfwijzen waaraan de app het begrip in een tekst herkent
    //   uitleg  wat het betekent
    begrippen: {
      // false = de lijst staat nergens in de app (ook niet als knopjes bij een oefening). Voor nu uit.
      tonen: false,
      titel: 'Begrippen en tips',
      tekst: 'Wat de woorden in het schema betekenen, en waar je op let.',
      // Bij een oefening, voor de begrippen die in de tekst staan.
      watIs: 'Wat betekent',
      lijst: [
        { id: 'sets', groep: 'Begrippen', term: 'Sets en herhalingen', ook: ['set', 'sets', 'herhaling', 'herhalingen'],
          uitleg: 'Een herhaling is één keer de beweging. Een set is een aantal herhalingen achter elkaar. 3 × 8 betekent: 3 sets van 8 herhalingen, met rust tussen de sets.' },
        { id: 'rir', groep: 'Begrippen', term: 'Herhalingen in reserve (RIR)', ook: ['RIR', 'reps in reserve', 'rep in reserve', 'in reserve', 'had gekund'],
          uitleg: 'Hoeveel herhalingen je aan het eind van een set nog had gekund met goede techniek. ‘Stop als je er nog 2 had gekund’ is 2 in reserve: je stopt dus voordat je niet meer kunt.' },
        { id: 'tempo', groep: 'Begrippen', term: 'Tempo', ook: ['tempo', 's omlaag', 's omhoog'],
          uitleg: 'Hoe snel je de beweging maakt. ‘2 s omlaag, direct snel omhoog’ betekent: in twee tellen rustig zakken, onderin niet wachten en dan snel omhoog.' },
        { id: 'rust', groep: 'Begrippen', term: 'Rust', ook: ['rust'],
          uitleg: 'De pauze tussen twee sets. Houd de rust aan die bij de oefening staat.' },
        { id: 'om-en-om', groep: 'Begrippen', term: 'Om en om (3a en 3b)', ook: ['om en om', 'superset', 'direct door naar', 'daarna weer'],
          uitleg: 'Twee oefeningen die je afwisselt: een set van de eerste, direct een set van de tweede, en dan pas rust. Zo ga je door tot alle sets klaar zijn.' },
        { id: 'max', groep: 'Begrippen', term: 'Procent van je max', ook: ['van je max', '1RM', '% van'],
          uitleg: 'Je max is het zwaarste gewicht waarmee je de oefening één keer goed kunt doen. 80% van je max is dus een gewicht dat daar een vijfde onder ligt. Weet je je max niet, vraag het dan aan je begeleider.' },
        { id: 'per-kant', groep: 'Begrippen', term: 'Per been of per kant', ook: ['per been', 'per kant'],
          uitleg: 'Je doet het aantal eerst met de ene kant en daarna met de andere. 3 × 8 per been is 8 links en 8 rechts, en dat drie keer.' },
        { id: 'explosief', groep: 'Begrippen', term: 'Explosief', ook: ['explosief'],
          uitleg: 'Zo snel en krachtig mogelijk bewegen, zoals bij een sprong of een worp.' },
        { id: 'statisch', groep: 'Begrippen', term: 'Statisch', ook: ['statisch', 'vasthouden'],
          uitleg: 'Je houdt een houding vast zonder te bewegen, zoals bij een plank.' },
        { id: 'zwaarte', groep: 'Begrippen', term: 'Zwaarte (1 tot 10)', ook: ['zwaarte'],
          uitleg: 'Het cijfer dat je na de training geeft voor hoe zwaar het voelde: 1 is heel licht, 10 is maximaal.' },
        { id: 'warming-up', groep: 'Zo train je goed', term: 'Begin met de warming-up', ook: [],
          uitleg: 'Elke training in de sportschool begint met de warming-up die boven het schema staat.' },
        { id: 'voor-wedstrijd', groep: 'Zo train je goed', term: 'Niet zwaar vlak voor een wedstrijd', ook: [],
          uitleg: 'Zware oefeningen en veel sprongen doe je minstens 48 uur voor een wedstrijd. De dag ervoor alleen een korte activatie.' },
        { id: 'loggen', groep: 'Zo train je goed', term: 'Schrijf op wat je deed', ook: [],
          uitleg: 'Vink na de training bij Logboek af wat je deed, met het gewicht. Dan staat het er de volgende keer al en zie je of je vooruitgaat.' },
      ],
    },

    // Wat er bij de schuif 'Hoe zwaar voelde het?' staat, van 1 tot 10.
    zwaarte: ['heel licht', 'heel licht', 'licht', 'licht', 'redelijk zwaar', 'redelijk zwaar', 'zwaar', 'zwaar', 'heel zwaar', 'maximaal'],

    // Testen: om de zoveel weken dezelfde tests. Een speler vult zijn uitslagen in en ziet
    // zijn record en of hij vooruit is gegaan. Een test erbij = een regel in 'lijst'.
    //   id        vaste naam (kleine letters, cijfers en streepjes); verander die niet
    //             meer als er al mee getest is: zo staat de test ook in het Sheet
    //   naam      zoals de spelers hem kennen
    //   eenheid   wat er achter de uitslag staat: 's', 'cm', 'kg' ...
    //   decimalen hoeveel cijfers achter de komma
    //   beter     'lager' (een tijd) of 'hoger' (een afstand, een gewicht)
    //   woorden   hoe vooruit en achteruit heten
    //   kanten    true: links en rechts apart, met het verschil tussen beide
    //   van, tot  welke uitslagen kunnen; daarbuiten is het vast een tikfout
    //   uitleg    hoe jullie de test afnemen (mag leeg)
    testen: {
      // Om de hoeveel weken (van, tot). Zonder datum hieronder rekent de app vanaf de laatste test.
      weken: [6, 8],
      // De volgende testdag als jjjj-mm-dd, als die vaststaat. Leeg = uitrekenen. Een testdag in de agenda gaat voor.
      volgende: '',
      // Bij een test met twee kanten: vanaf hoeveel procent verschil tussen links en rechts het opvalt.
      verschil: 10,
      // De testen zonder gedeelde opslag. Met de opslag zetten de begeleiders de testen zelf klaar
      // (tabblad Testlijst); deze blijven dan alleen te zien voor wie er al uitslagen van heeft.
      lijst: [
        { id: 'sprint-10m', naam: '10 meter sprint', eenheid: 's', decimalen: 2, beter: 'lager',
          woorden: ['sneller', 'langzamer'], van: 1, tot: 4, uitleg: '' },
        { id: 'sprong-eenbenig', naam: 'Eenbenige sprong', eenheid: 'cm', decimalen: 0, beter: 'hoger',
          woorden: ['verder', 'minder ver'], kanten: true, van: 20, tot: 400, uitleg: '' },
        { id: 't-test', naam: 'T-test', eenheid: 's', decimalen: 2, beter: 'lager',
          woorden: ['sneller', 'langzamer'], van: 6, tot: 20, uitleg: '' },
      ],
    },
  },

  // Het scherm 'Wedstrijd': de analyse van de livestream. De cijfers staan niet hier: ze komen
  // uit de gedeelde opslag (tabblad Wedstrijden van het Sheet), waar scripts\teamgids_export.py
  // --stuur in de map korfbal-analyse ze neerzet (welke wedstrijden: data\teamgids.csv daar).
  // Staat er voor een team niets in de opslag, dan toont de app wedstrijden.js, dat hetzelfde
  // script maakt. Zonder wedstrijden is er geen knop.
  wedstrijd: {
    titel: 'Terugkijken op de wedstrijd',
    intro: 'Wat het AI-model uit de livestream haalt: de statistieken, waar er geschoten werd en of jullie het volhielden.',
    // Voor de tweede regel bij een punt onder 'Wat valt op'.
    aanleiding: 'Mogelijke aanleiding: ',
    // Als er aan een uitslag iets ontbreekt (een oudere versie van de analyse).
    kapot: 'Dit deel van de wedstrijd kan niet worden getoond.',
    // Een nieuwe uitslag uit de analyse: eerst alleen voor begeleiders.
    concept: 'Alleen begeleiders zien deze wedstrijd. Kijk hem na en laat hem dan aan het team zien.',
    conceptKnop: 'Laat het team zien',
  },
};
