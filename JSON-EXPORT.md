# Ulti Pontozó — JSON export formátum

Forrás: `buildHistoryJson()` az `index.html`-ben. Exportálás gomb → "teljes történet (JSON)". Ha a kód változik, ott az igazság; a formátumot csak visszafelé kompatibilisen bővítjük (`formatVersion: 1`).

## Fájl
- Letöltés: `ulti-parti-tortenet-ÉÉÉÉ-HH-NN.json` (`application/json`, UTF-8, 2 szóközös indentálás).
- Megosztás (`navigator.share`): `.json.txt` névvel, `text/plain` — a tartalom ugyanaz a JSON (a Chrome nem engedi a `.json`-t). A külső tool fogadja a `.json.txt`-t is.

## Felső szint
```
format: "ulti-parti-tortenet"     // ezt ellenőrizd
formatVersion: 1
appVersion: "v1.51b"              // #app-version szövege
exportedAt: ISO UTC időbélyeg
state: {...}                      // a mentett állapot a history nélkül
history: [ ... ]                  // leosztások időrendben
finalTotals: [int,...]            // végállás játékosonként (state.players sorrend)
```

## state
`playerCount` (3|4), `players[]` (nevek), `playerIcons[]`, `dealerIndex` (aktuális osztó), `round` (a KÖVETKEZŐ leosztás sorszáma), `totals[]` (= finalTotals), `pirosAszOsztNemOszt`, `haromlaposEnabled`, `pirosAszEnabled` (házi szabályok; hiányzó = engedélyezett), `alapTet` (Ft/pont szorzó, hiányzó = 1), `ertekek` {bemondás-id: érték}, `pirosErtekek` {id: piros érték; hiányában 2×}, `kikapcsolt` [id], `maxKontra` (legnagyobb kontraszint-index, 0..6). Az effektív érték: `ertekek[id]`, ha egész ≥ 1, különben a katalógus-alapérték.

Minden játékos-tömb (`totals`, `perPlayerDelta`, `runningTotals`) a `players` sorrendjében indexelt. 4 főnél az osztó kiáll (`sittingOut`).

## history[] elem
- `index` (1-től), `round`, `dealerIndex`, `declarerIndex` (felvevő), `defenderIndices[2]`
- `perPlayerDelta[]` — a leosztás pontváltozása játékosonként (összeg = 0)
- `runningTotals[]` — kumulált állás a leosztás UTÁN (az export számolja)
- `lineSummaries[]`: `{nev, result: "siker"|"bukas", amountA, amountB, teritett}` — `amountA/B` az 1. / 2. ellenjátékosra (`defenderIndices` sorrend) vonatkozó összeg; a `nev` tartalmazhat " (piros)" / " (háromlapos)" utótagot. A csendes 100 / csendes négy ász is sorként jelenik meg ("Csendes 100", "Ellen csendes 100", ...), mindig `siker`.
- `input` (régi bejegyzéseknél HIÁNYZIK): `{pirosAdu: bool, lines:[{id, result, kontraA, kontraB, piros, haromlapos, suppressed}], csendes:{csendes100, ellen100, csendesNegyAsz, ellenNegyAsz}}` — kontraszintek 0..6 (Nincs kontra, Kontra, Rekontra, Szubkontra, Mordkontra, Hirschkontra, Fedák Sári). `suppressed` = a Parti csendes 100 mellett 0 pontot ér.
- `at` (ISO időbélyeg; régi bejegyzéseknél hiányzik)
- Nevek (nem manuálisnál): `dealer`, `declarer`, `defenders[]`, `participants[]`, `sittingOut[]`
- Jelzők: `bedobas: true` (bedobás: kontrázott, bukott sorok), `manual: true` (kézi pontállás-szerkesztés: `declarerIndex: -1`, üres `defenderIndices`/`lineSummaries`, nincsenek név-mezők, a `round`/`dealerIndex` nem lép)

Statisztikánál a `manual` bejegyzéseket külön kezeld (nem valódi leosztás).

## Katalógus (bemondás id → alapérték)
| id | érték | megjegyzés |
|---|---|---|
| parti | 1 | alapjáték, szín |
| 40_100 | 4 | alapjáték, szín |
| 20_100 | 8 | alapjáték, szín |
| negy_asz | 4 | szín |
| ulti | 4 | ultiSpecial, háromlapos felár lehet |
| csendes_ulti | 2 | ultiSpecial, nincs kontra |
| ellenulti | 2 | ultiSpecial, nincs kontra, ellenjátékosoké |
| durchmars_szines | 6 | szín |
| durchmars_szintelen | 6 | adu nélküli |
| redurchmars_szintelen | 12 | adu nélküli |
| teritett_durchmars_szintelen | 24 | adu nélküli, terített |
| teritett_durchmars_szines | 12 | szín, terített |
| betli | 5 | adu nélküli |
| rebetli | 10 | adu nélküli |
| piros_betli | 10 | adu nélküli |
| teritett_betli | 20 | adu nélküli, terített |

Az extrák értéke nem tartalmazza az alapjátékét. Csendes 100 = 2, csendes négy ász = 2. Háromlapos ulti felár: siker +20 / bukás −10 (fix, a kontra és a piros adu nem szorozza).

## Kifizetés-képlet (egy sor, ellenjátékosonként)
- `érték = (piros ? piros-érték(id) : érték(id)) × alapTet`
- `szorzó = 2^kontraszint`, +1, ha ultiSpecial (ulti, csendes ulti, ellenulti) és bukás
- `összeg = érték × szorzó (+ háromlapos felár × alapTet)`

Szín-kategóriánál `kontraA = kontraB` (közös kontra); adu nélkülinél és az Ultinál külön A/B kontra. A felvevő kap/fizet `amountA + amountB`-t, az ellenjátékosok az ellenkező előjellel. Ellenulti: az előjel fordított. A piros adu a leosztás összes színes sorára közös.
