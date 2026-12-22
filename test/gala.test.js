'use strict';
// A tesztek az index.html <CORE> szakaszát töltik be (nincs build-lépés, nincs külső függőség).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const core = html.split('// <CORE>')[1].split('// </CORE>')[0];
const ctx = {};
vm.createContext(ctx);
vm.runInContext(core + '\nthis.GALA = GALA;', ctx);
const G = ctx.GALA;

// Mintaadat helye: ULTI_DATA környezeti változó, különben a testvér-mappa ../UltiGalaData, végül a repo gyökere.
const DATA = [process.env.ULTI_DATA, path.join(ROOT, '..', 'UltiGalaData'), ROOT].filter(Boolean).find(d => fs.existsSync(d) && fs.readdirSync(d).some(f => /^ulti-parti-tortenet-.*\.json$/.test(f)));
const files = fs.readdirSync(DATA).filter(f => /^ulti-parti-tortenet-.*\.json$/.test(f)).sort();
const raw = files.map(f => ({ name: f, text: fs.readFileSync(path.join(DATA, f), 'utf8') }));
const parsed = () => raw.map(r => G.parseExport(r.text, r.name));
const year = () => G.buildYear(parsed());
const clone = o => JSON.parse(JSON.stringify(o));
const mk = (name, mut, src = 0) => { const j = JSON.parse(raw[src].text); mut(j); return G.parseExport(JSON.stringify(j), name); };

test('12 mintafájl betöltődik, hónapok sorrendben', () => {
  assert.strictEqual(files.length, 12);
  const y = year();
  assert.strictEqual(y.months.length, 12);
  assert.ok(y.months.every(m => m.played));
  assert.strictEqual(y.year, '2026');
  assert.deepStrictEqual(Array.from(y.players).sort(), ['Bölcskő', 'Eli', 'Ezredes', 'Zotya']);
});

test('éves összeg = a havi finalTotals összege, nulla-összegű', () => {
  const y = year();
  y.players.forEach(n => {
    let s = 0;
    raw.forEach(r => { const j = JSON.parse(r.text); s += j.finalTotals[j.state.players.indexOf(n)]; });
    assert.strictEqual(y.annual[n], s, n);
  });
  assert.strictEqual(y.players.reduce((a, n) => a + y.annual[n], 0), 0);
  assert.strictEqual(y.ranking.length, 4);
  for (let i = 1; i < y.ranking.length; i++) assert.ok(y.ranking[i - 1].total >= y.ranking[i].total);
  assert.strictEqual(y.unit, 'Ft');
});

test('kumulált állás: utolsó érték = éves összeg', () => {
  const y = year();
  y.players.forEach(n => assert.strictEqual(y.cumulative[n][11], y.annual[n]));
});

test('minden játékos kap díjat, max 3, ~10 díj', () => {
  const y = year();
  assert.ok(y.awards.length >= 8 && y.awards.length <= 12, 'díjak: ' + y.awards.length);
  y.players.forEach(n => {
    const c = y.awards.filter(a => a.names.includes(n)).length;
    assert.ok(c >= 1 && c <= 3, n + ': ' + c);
  });
  y.awards.forEach(a => {
    assert.ok(a.title && a.names.length && a.valueText && a.text && a.emoji);
  });
});

test('nincs negatív megfogalmazású díj', () => {
  const bad = /bukás|bukik|mínusz|veszít|vesztes|legrosszabb|szégyen|rossz|gyenge|kudarc|legkevesebb/i;
  year().awards.forEach(a => assert.ok(!bad.test(a.title + ' ' + a.text + ' ' + a.valueText), a.title));
});

test('hibás / nem odaillő fájl érthető üzenettel, a többi folytatható', () => {
  const r1 = G.parseExport('{nem json', 'x.json');
  assert.ok(!r1.ok && /JSON/.test(r1.error));
  const r2 = G.parseExport('{"format":"valami-mas"}', 'y.json');
  assert.ok(!r2.ok && /Ulti parti-történet/.test(r2.error));
  const y = G.buildYear([r1, r2, ...parsed()]);
  assert.strictEqual(y.months.length, 12);
});

test('.json.txt kiterjesztésű fájl is feldolgozható, hónap a fájlnévből', () => {
  const r = G.parseExport(raw[2].text, 'ulti-parti-tortenet-2026-03-19.json.txt');
  assert.ok(r.ok);
  assert.strictEqual(r.month, 3);
});

test('hónap meghatározás: fájlnév → at → exportedAt → feltöltési sorrend', () => {
  const a = mk('valami.json', j => { j.history[0].at = '2026-05-03T10:00:00Z'; });
  assert.strictEqual(a.month, 5);
  const b = mk('valami.json', j => { j.history.forEach(h => delete h.at); j.exportedAt = '2026-07-19T10:00:00Z'; });
  assert.strictEqual(b.month, 7);
  const c = mk('valami.json', j => { j.history.forEach(h => delete h.at); delete j.exportedAt; });
  assert.strictEqual(c.month, null);
  const d = mk('masik.json', j => { j.history.forEach(h => delete h.at); delete j.exportedAt; });
  const y = G.buildYear([parsed()[0], c, d]);
  assert.strictEqual(y.months.length, 3);
});

test('játékosazonosítás név alapján: eltérő sorrend és hiányzó játékos', () => {
  const swapped = mk('ulti-parti-tortenet-2026-02-19.json', j => {
    const p = j.state.players; j.state.players = [p[3], p[2], p[1], p[0]];
    j.finalTotals = j.finalTotals.slice().reverse();
    j.history.forEach(h => { ['perPlayerDelta', 'runningTotals'].forEach(k => h[k] = h[k].slice().reverse());
      h.declarerIndex = h.declarerIndex < 0 ? -1 : 3 - h.declarerIndex; h.defenderIndices = h.defenderIndices.map(i => 3 - i); });
  }, 1);
  const base = G.parseExport(raw[0].text, raw[0].name);
  const y = G.buildYear([base, swapped]);
  const j0 = JSON.parse(raw[0].text), j1 = JSON.parse(raw[1].text);
  j0.state.players.forEach((n, i) => assert.strictEqual(y.annual[n], j0.finalTotals[i] + j1.finalTotals[i]));
  // 3 fős hónap: Bölcskő kiesik
  const three = mk('ulti-parti-tortenet-2026-02-19.json', j => {
    j.state.players = j.state.players.slice(0, 3); j.finalTotals = j.finalTotals.slice(0, 3); j.history = [];
  });
  const y3 = G.buildYear([base, three]);
  assert.strictEqual(y3.monthTotals['Bölcskő'][1], null);
  assert.strictEqual(y3.cumulative['Bölcskő'][1], y3.cumulative['Bölcskő'][0]);
});

test('hiányzó hónap: a naptár folytonos, a hónap nem "played"', () => {
  const p = parsed();
  const y = G.buildYear([p[0], p[2]]);
  assert.strictEqual(y.months.length, 3);
  assert.strictEqual(y.months[1].played, false);
});

test('üres history és egyetlen fájl nem omlik össze', () => {
  const e = mk('ulti-parti-tortenet-2026-01-19.json', j => { j.history = []; });
  const y = G.buildYear([e]);
  assert.strictEqual(y.months.length, 1);
  assert.ok(Array.isArray(y.awards));
  y.players.forEach(n => assert.ok(y.awards.some(a => a.names.includes(n)), n));
});

test('manual bejegyzések beleszámítanak az egyenlegbe, de nem a statisztikába', () => {
  const p = parsed();
  const manualCount = p.reduce((a, f) => a + f.history.filter(h => h.manual).length, 0);
  assert.ok(manualCount >= 1);
  const y = G.buildYear(p);
  const real = p.reduce((a, f) => a + f.history.filter(h => !h.manual).length, 0);
  assert.strictEqual(y.totalHands, real);
  // az egyenleg a finalTotals-ból jön (a manual pontokat is tartalmazza)
  const sumHands = y.players.reduce((a, n) => a + y.stats[n].declarerGames, 0);
  assert.ok(sumHands <= real);
  // manual bejegyzés módosítása nem változtat a statisztikán
  const q = parsed(); q.forEach(f => f.history.forEach(h => { if (h.manual) h.perPlayerDelta = h.perPlayerDelta.map(v => v + 1000); }));
  const y2 = G.buildYear(q);
  assert.deepStrictEqual(y2.stats, y.stats);
});

test('hiányzó input/at: a statisztika nem omlik össze', () => {
  const q = parsed();
  q.forEach(f => f.history.forEach(h => { delete h.input; delete h.at; }));
  const y = G.buildYear(q);
  y.players.forEach(n => { assert.strictEqual(y.stats[n].ultiWins, 0); assert.strictEqual(y.stats[n].kontra, 0); });
  assert.ok(y.awards.length >= 1);
  y.players.forEach(n => assert.ok(y.awards.some(a => a.names.includes(n)), n));
});

test('döntetlen: azonos helyezés, és mindkét név megjelenik', () => {
  const t = (name, totals) => mk(name, j => { j.finalTotals = totals; j.state.players = ['A', 'B', 'C', 'D']; j.history = []; });
  const y = G.buildYear([t('ulti-parti-tortenet-2026-01-19.json', [100, 100, -50, -150])]);
  assert.strictEqual(y.groups[0].rank, 1);
  assert.deepStrictEqual(Array.from(y.groups[0].names).sort(), ['A', 'B']);
  assert.strictEqual(y.groups[1].rank, 3);
  assert.strictEqual(y.groups[2].rank, 4);
});

test('Az Év Írása a valódi maximum', () => {
  const y = year();
  let max = -Infinity;
  raw.forEach(r => JSON.parse(r.text).history.forEach(h => { if (!h.manual) h.perPlayerDelta.forEach(d => { max = Math.max(max, d); }); }));
  const a = y.awards.find(x => x.id === 'irasa');
  if (a) assert.strictEqual(a.value, max);
});

test('a gála-sablon szintaktikailag helyes, külső hivatkozás nélkül', () => {
  const m = html.match(/<script type="text\/plain" id="tpl-js">([\s\S]*?)<\/script>/);
  assert.ok(m);
  new vm.Script(m[1]);
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(m[1]), 'külső URL a lejátszóban');
  assert.ok(!/<\/script/i.test(m[1]));
  const css = html.match(/id="tpl-css">([\s\S]*?)<\/script>/)[1];
  assert.ok(!/url\(|@import/.test(css));
  const app = html.match(/<script id="app">([\s\S]*?)<\/script>/)[1];
  new vm.Script(app);
});
