# Feladat: "Ulti Év Gála" — ünnepélyes évzáró eredményhirdető web-app

Építs egy kliensoldali webalkalmazást, amely egy év (12 havi) Ulti parti-est JSON exportjaiból
ünnepélyes, zenés évzáró eredményhirdetést generál. A játékosok egy baráti társaság; a hangulat
legyen diadalmas, vidám, soha nem bántó.

## Bemenet

- 12 db (vagy kevesebb/több, de általában 12) `ulti-parti-tortenet-ÉÉÉÉ-HH-NN.json` fájl, havonta egy.
  A fájlnevekben szereplő hónap a sorrend; ha a fájlnév nem értelmezhető, a history `at` mezői vagy
  az `exportedAt` döntsön, végső esetben a feltöltés sorrendje.
- A formátum teljes leírása: a repo `JSON-EXPORT.md` fájlja (ez az igazság).
  Röviden: `format: "ulti-parti-tortenet"`, `formatVersion: 1`, `state.players[]` (nevek),
  `history[]` leosztásokkal (`perPlayerDelta`, `runningTotals`, `declarerIndex`, `defenderIndices`,
  `lineSummaries[{nev,result,amountA,amountB,teritett}]`, `input.lines[{id,result,kontraA,kontraB,piros,...}]`,
  `bedobas`, `manual`), `finalTotals[]`.
- Validáld: `format` ellenőrzése, nem odaillő fájl esetén érthető magyar hibaüzenet, a többivel
  folytatható. A `.json.txt` kiterjesztésű fájlokat is fogadd.
- **A játékosokat név alapján azonosítsd** a fájlok között (a `players` sorrendje hónapról hónapra
  eltérhet, és lehet, hogy valaki nem minden hónapban játszott). Az indexek minden fájlon belül a
  fájl saját `players` sorrendjére vonatkoznak.
- A `manual: true` history-bejegyzések nem valódi leosztások: a pontokat számold bele az egyenlegbe,
  de a statisztikákból (kontra, betli, bukás stb.) hagyd ki.
- Régi bejegyzéseknél hiányozhat az `input` és az `at`: ezekkel a statisztikák ne omoljanak össze
  (ami nem számolható, azt a statisztika-jelölt kihagyja).
- Minden hónap a nulláról indul; az éves végeredmény a havi `finalTotals` összege játékosonként.

## Fájlválasztás (két forrás)

1. **Helyi mappa:** `<input type="file" multiple accept=".json,.txt">` és ahol támogatott,
   `showDirectoryPicker` / `webkitdirectory` mappaválasztás; drag & drop is legyen.
2. **Google Drive:** a user saját Drive-jából választás Google Identity Services (OAuth, scope:
   `drive.readonly` vagy még szűkebb `drive.file` Picker-rel) + Google Picker API segítségével,
   többes kijelöléssel vagy mappaválasztással. A kliensazonosító (OAuth Client ID) egy jól látható
   konstans legyen a kód elején, README-ben lépésről lépésre leírva, hogyan kell létrehozni
   (Google Cloud Console, engedélyezett JS origin = a GitHub Pages URL). Ha a Client ID nincs
   kitöltve, a Drive gomb legyen letiltva, magyarázó szöveggel. Semmilyen adat ne menjen a
   felhasználó böngészőjén kívülre (a Drive-ról letöltött fájlokat leszámítva).

Betöltés után mutasd a talált fájlok listáját (hónap, játékosok, leosztások száma), hibás fájl
jelezve, és egy "Gála indítása" gomb.

## Architektúra és telepítés

- **Egyetlen önálló `index.html`** (beágyazott CSS és JS), build-lépés és külső függőség nélkül,
  GitHub Pages-en futtatható (a repo gyökeréből). Külső könyvtár (pl. Google API scriptek) csak ha
  elkerülhetetlen; a grafikon és az animációk saját SVG/canvas kóddal.
- Mobilbarát, reszponzív, teljes képernyős előadás-mód.
- **A kimenet egy önálló HTML fájl** (a gála teljes tartalma, adatokkal és zenével együtt beágyazva,
  külső hivatkozások nélkül), amely:
  - letölthető (`ulti-gala-2026.html` jellegű név, az év az adatokból),
  - a generálás végén **új böngészőlapon automatikusan megnyílik** (blob URL / `window.open`).
    Megjegyzés: egy weboldal nem tud az "alapértelmezett böngészőt" indítani, ezért az új lap
    az aktuális böngészőben nyíljon meg; a popup-blokkolás miatt a megnyitás a "Gála indítása"
    gombnyomás eseményéből történjen, tartalék: nagy "Megnyitás" gomb.
  - a zene automatikus indításához kell egy felhasználói kattintás — a generált HTML
    nyitóképernyőjén legyen egy nagy "Indulhat az ünneplés" gomb.
- Magyar felület és szövegek.

## A gála forgatókönyve (a generált HTML működése)

Minden szakaszváltás animált, az idő ne legyen kapkodó. Legyen "Tovább/Kihagyás" kezelés
(szóköz/koppintás: a jelenlegi animáció azonnali befejezése; `Esc`: ugrás a végére), de alapból
minden magától fusson.

### 1. szakasz — Végeredmény (visszaszámlálás)
- Az éves összpontszám alapján **a negyediktől az elsőig** hirdesd ki a helyezéseket, egyenként.
  (N játékosnál az utolsótól az elsőig — az algoritmus általános, a tipikus eset 4 fő.)
- A negyedik, harmadik, másodiknál lassú, drámai felvezetés: pergődob/feszültségnövelő hang,
  rövid várakozás, majd a név és a pontszám "felugrik" a dobogóra/listára.
- **A második kihirdetése után az első azonnal következik**: csak nagyon rövid szünet (kb. 1 mp),
  mert az első már egyértelmű — nincs külön hosszú várakozás. Az elsőnél nagy finálé: konfetti,
  tűzijáték, a név kiemelve, koronával/serleggel.
- Döntetlen kezelése (azonos összpontszám: azonos helyezés, ezt jelezd szépen).
- Ft-összeget csak akkor mutass, ha a JSON-export dokumentációja alapján egyértelmű (a
  `perPlayerDelta` már az `alapTet`-tel szorzott érték — ne szorozz újra).

### 2. szakasz — Az év grafikonon
- Vonaldiagram: az x tengely az év, **minden hónap külön jelölve** (hónapnevek, magyarul), az y
  tengely a **kumulált pontállás** a hónapok végén, játékosonként egy vonal, jól
  megkülönböztethető színekkel és a nevek feliratozva a vonal végén (ne csak színkódolt jelmagyarázat).
- **Lassan rajzolódik ki**: hónapról hónapra halad a vonal, a hónap-jelölőnél kis megállás, és
  a hónap neve kiemelődik; a rajz végén villanjon fel a végső sorrend.
- Használd a `dataviz` skill ajánlásait (színek, tengelyek, olvashatóság).

### 3. szakasz — "Vicces" díjak (kb. 10 db)
Összesen **körülbelül 10** díj, amelyek közül **minden játékos legalább egyszer díjazott**, és
**kizárólag pozitív, ünnepelő megfogalmazásúak**. Nincs "ki bukta a legtöbb ultit", "legnagyobb
mínusz", "legtöbbet veszített" jellegű szégyenfal. A negatív statisztikát fordítsd át pozitívra
(pl. a legtöbb bukás helyett: "A Merész — a legtöbb kockázatos bemondás"; a legtöbb mínusz helyett:
"A Kitartó — hónapról hónapra visszatért"). Minden díj: név, cím, mutatott érték (szám) és egy
rövid, jó hangulatú, magyar szöveg. Minden díj külön "kártyán", animált belépővel.

Díjötletek (válassz/variálj):
- **Kontrakirály/királynő** — legtöbb kontra/rekontra (kontraszintek összege a `input.lines`-ból).
- **A Merész** — a legtöbb bukott, de bemondott (kontrázott) játék: "a bátrak vállalják a kockázatot".
- **Betli-mester** — legtöbb betli-félék (betli, rebetli, piros betli, terített betli) játszva.
- **Az Év Írása** — az egyetlen leghatalmasabb pozitív leosztás (`perPlayerDelta` maximuma): melyik
  hónapban, hányadik leosztás, mennyi pont.
- **Ulti-vadász** — legtöbb sikeres ulti.
- **Durchmars-hős** — legtöbb sikeres durchmars (szines/szintelen/terített).
- **Szerencse fia** — legtöbb sikeres piros játék, vagy legtöbb sikeres négy ász.
- **A Legstabilabb** — legkisebb szórású havi eredmény / legtöbb pozitív hónap.
- **Hónapok királya** — legtöbb hónapban lett első.
- **Remontada** — a legnagyobb felzárkózás / legnagyobb pozitív havi fordulat az előző hónaphoz képest.
- **Csendes erő** — legtöbb csendes 100 / csendes négy ász teljesítve.
- **Osztó-király** — legjobb eredmény osztóként; vagy **Nagy Védő** — legtöbb védéssel megnyert leosztás.
- **Állhatatos** — legtöbb leosztás felvevőként.
- **A Legnagyobb Hónap** — az egy hónapban elért legnagyobb pluszpont.

Az algoritmus számolja ki a jelölteket, majd egy egyszerű kiválasztó logika (greedy + csere) állítson
össze ~10 díjat úgy, hogy: (a) mindenki legalább egy díjat kap, (b) lehetőleg ne legyen valaki
aránytalanul sok díjjal (max 3), (c) döntetlennél mindkét név megjelenik. Ha egy díj senkinek nem
számolható (hiányzó mező), hagyd ki és pótold másikkal.

### 4. szakasz — Zárás
Végső összegző képernyő: dobogó, a díjak kisképes listája, "Boldog Ulti-évet!" köszöntő,
újrajátszás gomb és a letöltés gomb.

## Zene

- Végig szóljon **diadalmas, ünnepi zene** (fanfár, fúvós/pergődob hangulat). Külső hang-fájlt ne
  hivatkozz (offline és önálló HTML kell): szintetizáld **Web Audio API-val** (oszcillátorok,
  egyszerű ADSR, ismétlődő fanfár-dallam és ütem), vagy ha jogtiszta (CC0/saját) rövid hangfájlt
  használsz, base64-ben ágyazd be — a licencet jelöld a README-ben.
- Dinamika a forgatókönyvhöz: a visszaszámlálás alatt feszültségnövelő dobolás, a helyezések
  kihirdetésekor akcentus/fanfár, az elsőnél csúcspont, a grafikon alatt megy a téma, a díjaknál
  vidám, ünnepi ritmus.
- Hangerő-csúszka, némítás gomb, a zene indítása felhasználói gesztusra (autoplay-szabályok).

## Minőség, tesztelés, dokumentáció

- Az adatfeldolgozó és statisztikai logika legyen elkülönítve (tiszta függvények), és **jsdom/Node
  alapú tesztekkel lefedve** (valódi mintaadat a 12 havi JSON-ból; ellenőrizd: éves összeg = a havi
  `finalTotals` összege, nulla-összegű eredmény, minden játékos kap díjat, nincs negatív
  megfogalmazású díj, manual bejegyzések kihagyása a statisztikából, hiányzó `input`/`at`).
- Hibatűrés: eltérő játékoslista hónapok között, hiányzó hónap, 3 fős hónap, üres history.
- README.md magyarul: használat, GitHub Pages beállítás, Google Cloud OAuth lépések, a zene és az
  animációk testreszabása. A kód kommentjei és a UI magyarul.
- Ne commitolj és ne pusholj, amíg külön nem kérem.

## Minta- és tesztadat

A mappa tartalmazza a 12 havi mintafájlt (`ulti-parti-tortenet-2026-01-19.json`
… `-12-19.json`; 4 játékos: Ezredes, Eli, Zotya, Bölcskő). Ezekkel fejlessztesz és tesztelsz.
