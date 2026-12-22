# 🏆 Ulti Év Gála

Kliensoldali web-app: a 12 havi `ulti-parti-tortenet-ÉÉÉÉ-HH-NN.json` exportból ünnepélyes, zenés évzáró
eredményhirdetést generál (visszaszámlálás a 4.-től az 1.-ig, az év grafikonon, ~10 pozitív hangulatú díj, zárás).
Minden feldolgozás a böngészőben történik, semmi sem megy külső szerverre (a Google Drive-ról letöltött fájlokat leszámítva).

## Használat
1. Nyisd meg az `index.html`-t (GitHub Pages-en vagy akár dupla kattintással).
2. Töltsd be a fájlokat: fájlválasztó, mappaválasztó, drag & drop, vagy Google Drive. A `.json.txt` is jó.
3. A táblázat mutatja a hónapot, játékosokat, leosztásszámot; a hibás fájl jelölve van, a többivel mehet tovább.
4. **Gála indítása** → új lapon megnyílik az önálló HTML (ha a böngésző blokkolja: „Megnyitás” gomb). Itt „Indulhat az ünneplés” gomb indítja a zenét.
5. Vezérlés a gálán: szóköz / koppintás = az animáció azonnali befejezése, `Esc` = ugrás a végére, `M` némítás, `F` teljes képernyő.
   A zárásnál: újrajátszás és letöltés (`ulti-gala-2026.html`, teljesen önálló, offline is megy).

Játékosok azonosítása **név alapján** történik; a hónapot a fájlnév adja (`ÉÉÉÉ-HH-NN`), egyébként a `history[].at`, az `exportedAt`, végül a feltöltési sorrend.
A `manual` bejegyzések az egyenlegbe beleszámítanak, a statisztikákból kimaradnak. Az összeg Ft, ha minden fájlban van `alapTet` (a `perPlayerDelta` már szorzott érték, nem szorozzuk újra), különben „pont”.

## GitHub Pages
Repo → Settings → Pages → Source: *Deploy from a branch*, branch `main`, mappa `/ (root)`. Az URL: `https://<user>.github.io/<repo>/`.

## Google Drive beállítás
1. [Google Cloud Console](https://console.cloud.google.com/) → új projekt.
2. *APIs & Services → Library*: engedélyezd a **Google Drive API**-t és a **Google Picker API**-t.
3. *OAuth consent screen*: External, add hozzá magad *Test user*-ként.
4. *Credentials → Create credentials → OAuth client ID* → *Web application*. **Authorized JavaScript origins**: a GitHub Pages URL gyökere (pl. `https://user.github.io`), teszthez `http://localhost:8000`.
5. *Create credentials → API key* (korlátozd a Picker API-ra és a Pages domainre).
6. Írd be az `index.html` elején: `GOOGLE_CLIENT_ID`, `GOOGLE_API_KEY`, opcionálisan `GOOGLE_APP_ID` (a projekt száma).
7. Scope: `drive.readonly` (mappa-választáshoz kell). Ha csak egyes fájlokat választasz, szűkebb a `drive.file` (a `GOOGLE_SCOPE` konstansban).

Üres `GOOGLE_CLIENT_ID` esetén a Drive gomb le van tiltva, magyarázó szöveggel.

## Zene és animációk testreszabása
Minden a `tpl-js` szakaszban (az `index.html`-ben) van; a zene Web Audio API-val szintetizált, nincs hangfájl (nincs licenckérdés).
- `THEME`, `CHORD`, `ROOT`, `FUN`: a dallam és harmóniák; `TEMPO`: tempó hangulatonként (`theme`, `fun`, `tension`).
- `A.fanfare(1|2)`: a kis és a csúcspont-fanfár; `A.sched`: dobok és ritmus.
- `COLORS`: játékosszínek a grafikonon (sötét felületre validált kategória-paletta); `CONF`: konfetti színei.
- Időzítések: a `stage1`–`stage3` függvényekben a `wait(ms)` hívások.
- Gyors tesztmód: a generált HTML URL-jéhez `#gyors` (azonnal indul, 100× gyorsabb).
- Díjak: `candidates()` a `<CORE>` szakaszban (új díj = egy új elem a listában); a kiválasztás `buildAwards`.

## Tesztek
`node --test test/` (Node 18+, külső függőség nélkül). A mintaadatot a `ULTI_DATA` környezeti változó mappájából, ennek hiányában a testvér `../UltiGalaData` mappából (végül a repo gyökeréből) olvassa. A tesztek az `index.html` `<CORE>` szakaszát töltik be: éves összeg, nulla-összeg,
díjak lefedettsége és pozitív megfogalmazása, manual kihagyása, hiányzó `input`/`at`, eltérő játékossorrend, hiányzó hónap, 3 fős hónap, üres history, döntetlen.
