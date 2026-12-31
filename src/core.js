/* 운동통합 폰·PC 맞추기 (12/31) — 항목 하나하나를 비교해 나중에 고친 쪽을 남김 */
const KEYS = {log: ['wt.log', 'arr'], rec: ['wt.rec', 'arr'], del: ['wt.recDel', 'set'], ed: ['wt.recEd', 'map2'], day: ['wt.dayEd', 'map2'], gear: ['wt.gear', 'map2'], gtxt: ['wt.gtxt', 'map2'], gth: ['wt.gth', 'map1'], gsh: ['wt.gsharp', 'map1'], tpl: ['wt.tpl', 'map1']};
const BY = Object.fromEntries(Object.entries(KEYS).map(([s, [k]]) => [k, s]));
const E = encodeURIComponent, D = decodeURIComponent, STK = 'wt.sync';
const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = a * 33 ^ c; b = b * 31 ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const read = k => { const v = localStorage.getItem(k); if (v == null) return undefined; try { return JSON.parse(v); } catch (e) { return undefined; } };
/* 저장된 값 → {항목이름: 값} */
function flat(s) {
  const [k, ty] = KEYS[s], v = read(k), o = {}; if (v == null) return v === undefined && localStorage.getItem(k) == null ? null : o;
  const p = (...a) => s + '|' + a.map(x => E(String(x))).join('|');
  if (ty === 'arr') v.forEach(x => { if (x && x.id != null) o[p(x.id)] = x; });
  else if (ty === 'set') v.forEach(x => { o[p(x)] = 1; });
  else for (const a in v) { if (ty === 'map2' && v[a] && typeof v[a] === 'object' && !Array.isArray(v[a])) for (const b in v[a]) { if (v[a][b] !== undefined) o[p(a, b)] = v[a][b]; } else if (v[a] != null) o[p(a)] = v[a]; }
  return o;
}
/* 받은 항목들을 저장된 값에 반영 */
function patch(s, L) {
  const [k, ty] = KEYS[s]; let v = read(k); if (v == null) v = ty === 'arr' || ty === 'set' ? [] : {};
  for (const {p, v: x, d} of L) { const [, a, b] = p.split('|').map(D);
    if (ty === 'arr') { const i = v.findIndex(z => String(z.id) === a); if (d) { if (i >= 0) v.splice(i, 1); } else if (i >= 0) v[i] = x; else v.push(x); }
    else if (ty === 'set') { const i = v.findIndex(z => String(z) === a); if (d) { if (i >= 0) v.splice(i, 1); } else if (i < 0) v.push(a); }
    else if (b !== undefined) { if (d) { if (v[a]) { delete v[a][b]; if (!Object.keys(v[a]).length) delete v[a]; } } else (v[a] = v[a] || {})[b] = x; }
    else if (d) delete v[a]; else v[a] = x; }
  if (s === 'log') v.sort((x, y) => x.id - y.id);
  localStorage.setItem(k, JSON.stringify(v));
}
const idbP = {db: null, open() { return this.db ? Promise.resolve(this.db) : new Promise((res, rej) => { const r = indexedDB.open('wt', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(this.db = r.result); r.onerror = () => rej(r.error); }); },
  async get(k) { const d = await this.open(); return new Promise(r => { const q = d.transaction('f').objectStore('f').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); },
  async put(k, v) { const d = await this.open(); return new Promise(r => { const t = d.transaction('f', 'readwrite'); v == null ? t.objectStore('f').delete(k) : t.objectStore('f').put(v, k); t.oncomplete = () => r(true); t.onerror = () => r(false); }); }};
/* 사진은 긴 쪽 1280, 200KB 안쪽으로 줄여 올림 (이 기기의 원본은 그대로) */
async function shrink(b) {
  if (/jpe?g|webp/.test(b.type) && b.size < 200000) return b;
  const im = await createImageBitmap(b); let mx = 1280, q = .74, o = b;
  for (let n = 0; n < 5; n++) { const r = Math.min(1, mx / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    o = await new Promise(z => c.toBlob(z, 'image/jpeg', q)); if (o && o.size < 200000) break; mx *= .85; q -= .06; }
  return o && o.size < 900000 ? o : null;
}
export function makeSync(be, ui) {
  let uid = null, busy = null, again = false, timer = 0, failAt = 0;
  const load = () => { const s = read(STK); return s && s.uid === uid ? s : {uid, cur: 0, it: {}, ph: {}, first: 1}; };
  const save = s => localStorage.setItem(STK, JSON.stringify(s));
  /* 이 기기에서 바뀐 항목 찾기 → 표시(n=1) */
  function detect(st) {
    const now = Date.now(); let lost = false;
    for (const s in KEYS) { const cur = flat(s), had = Object.keys(st.it).filter(p => p.startsWith(s + '|') && !st.it[p].d);
      if (cur === null) { if (had.length) { had.forEach(p => delete st.it[p]); lost = true; } continue; }  /* 저장칸이 통째로 사라짐 = 지운 게 아님 → 다시 받기 */
      for (const p in cur) { const h = hash(JSON.stringify(cur[p])), o = st.it[p]; if (!o || o.d || o.h !== h) st.it[p] = {h, a: st.first ? 1 : now, n: 1}; }
      for (const p of had) if (!(p in cur)) st.it[p] = {h: '', a: now, n: 1, d: 1}; }
    if (lost) st.cur = 0;
  }
  async function pull(st) {
    const {docs, cur} = await be.pull(st.cur); detect(st);
    const by = {}, th = [];
    for (const x of docs) { const s = x.p.split('|')[0]; if (!KEYS[s]) continue; const o = st.it[x.p], h = x.d ? '' : hash(x.v);
      if (o && o.h === h && !!o.d === !!x.d) { o.a = Math.max(o.a, x.a); o.n = 0; continue; }
      if (o && o.n && !st.first && o.a > x.a) continue;
      st.it[x.p] = x.d ? {h: '', a: x.a, d: 1} : {h, a: x.a}; if (x.d && !o) continue;
      (by[s] = by[s] || []).push({p: x.p, v: x.d ? null : JSON.parse(x.v), d: x.d}); if (s === 'gth') th.push('th:' + D(x.p.split('|')[1])); }
    for (const s in by) patch(s, by[s]);
    st.cur = cur; const n = Object.values(by).reduce((a, l) => a + l.length, 0);
    for (const k of th) { await idbP.put(k, null); delete st.ph[k]; st.ph[k] = 1; }
    st.first = 0; save(st); return {n, th};
  }
  async function photos(st) {
    const txt = (localStorage.getItem('wt.rec') || '') + (localStorage.getItem('wt.recEd') || ''), G = read('wt.gth') || {};
    const ks = [...new Set((txt.match(/rp:[^"\\]+/g) || []).concat(Object.keys(G).map(k => 'th:' + k)))].filter(k => !st.ph[k]);
    let i = 0; for (const k of ks) { i++; const b = await idbP.get(k); if (!b || !b.size) continue; ui.st('사진 ' + i + '/' + ks.length);
      let s = null; try { s = await shrink(b); } catch (e) { s = b.size < 900000 ? b : null; } if (!s) { st.ph[k] = 2; continue; }
      await be.putPhoto(k, s); const z = load(); z.ph[k] = 1; save(z); st.ph[k] = 1; }
  }
  async function round() {
    let st = load(); if (st.first) { const all = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^wt\./.test(k)) all[k] = localStorage.getItem(k); } if (!(await idbP.get('bk:sync'))) await idbP.put('bk:sync', JSON.stringify({at: Date.now(), all})); }
    detect(st); if (!st.first) save(st);
    const got = await pull(st); if (got.n) ui.changed(got.th);
    /* 이 기기에서 대표 사진을 바꿨으면 그 사진도 다시 올림 */
    for (const p in st.it) if (p.startsWith('gth|') && st.it[p].n && !st.it[p].d) delete st.ph['th:' + D(p.split('|')[1])]; save(st);
    await photos(st); st = load(); detect(st); save(st);
    const L = Object.keys(st.it).filter(p => st.it[p].n), vals = {}; for (const s in KEYS) Object.assign(vals, flat(s) || {});
    for (let i = 0; i < L.length; i += 200) { const part = L.slice(i, i + 200); ui.st('올리는 중'); const sent = part.map(p => ({p, a: st.it[p].a, d: st.it[p].d ? 1 : 0, v: st.it[p].d ? '' : JSON.stringify(vals[p]), h: st.it[p].h}));
      await be.push(sent.map(({h, ...x}) => x)); const z = load(); sent.forEach(x => { const o = z.it[x.p]; if (o && o.h === x.h && o.a === x.a) o.n = 0; }); save(z); }
    return got.n + L.length;
  }
  async function run() {
    if (!uid) return; if (busy) { again = true; return busy; }
    busy = (async () => { try { do { again = false; ui.st('맞추는 중'); const go = () => round(); navigator.locks ? await navigator.locks.request('wtsync', go) : await go(); } while (again); failAt = 0; ui.ok(Date.now()); } catch (e) { failAt = Date.now(); console.warn('sync', e && e.code, e && e.message); ui.err(e); } finally { busy = null; } })();
    return busy;
  }
  addEventListener('wtset', e => { if (uid && BY[e.detail]) { const s = load(); if (!s.first) { detect(s); save(s); } clearTimeout(timer); timer = setTimeout(run, 1200); } });
  addEventListener('online', run); document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
  setInterval(() => { if (uid && !document.hidden && !busy && Date.now() - failAt > 60000) run(); }, 20000);
  return {run, setUser(u) { uid = u; if (u) run(); }, user: () => uid,
    async photo(k) { if (!uid || !/^(rp|th):/.test(k)) return null; try { const b = await be.getPhoto(k); if (b) { await idbP.put(k, b); const s = load(); if (!s.first) { s.ph[k] = 1; save(s); } } return b; } catch (e) { return null; } }};
}
