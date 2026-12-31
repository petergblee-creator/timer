import {makeSync} from './core.js';
/* 위쪽 「맞춤」 버튼과 그 아래 한 줄 */
export async function boot(be, mk) {
  const b = document.getElementById('syB'), bar = document.getElementById('syBar'); if (!b) return;
  let uid = null, last = 0, msg = '', open = false, A = null;
  const hm = t => new Date(t).toTimeString().slice(0, 5);
  const paint = () => { b.textContent = !uid ? '맞춤' : msg ? '맞춤 …' : '맞춤 ✓'; b.classList.toggle('on2', !!uid && !msg); bar.hidden = !open; if (!open) return;
    bar.innerHTML = uid ? `<span>${msg || (last ? '폰·PC 맞춤 완료 ' + hm(last) : '연결됨')}</span><button data-sy="go">지금 맞추기</button><button data-sy="out">로그아웃</button>` : `<span>${msg || '로그인하면 폰·PC 기록이 같아집니다'}</span><button data-sy="in">구글 로그인</button>`; };
  const ui = {st: t => { msg = t; paint(); }, ok: t => { last = t; msg = ''; paint(); }, err: e => { const c = String(e && e.code || ''); msg = /permission/.test(c) ? '이 계정은 쓸 수 없습니다' : /exhausted/.test(c) ? '오늘 무료 한도를 다 씀 · 내일 이어집니다' : '인터넷 연결 확인 · 기록은 이 기기에 있습니다'; paint(); }, changed: th => dispatchEvent(new CustomEvent('wtsync', {detail: th}))};
  const S = window.wtSync = makeSync(be, ui); paint();
  try { A = await mk(); } catch (e) { return; }
  A.on(u => { uid = u; msg = ''; S.setUser(u); paint(); });
  b.onclick = () => { open = !open; paint(); if (open && uid) S.run(); };
  bar.onclick = async e => { const t = e.target.dataset && e.target.dataset.sy; if (!t) return;
    if (t === 'go') S.run(); if (t === 'in') { try { await A.login(); } catch (x) { const c = String(x.code || ''); msg = /blocked/.test(c) ? '로그인 창이 막혔습니다 · 한 번 더 눌러 주세요' : /closed|cancel/.test(c) ? '로그인이 안 끝났습니다 · 다시 눌러 주세요' : '로그인이 안 됐습니다 (' + c.replace('auth/', '') + ')'; paint(); } }
    if (t === 'out') { if (e.target.dataset.arm) A.logout(); else { e.target.dataset.arm = 1; e.target.textContent = '로그아웃할까요?'; } } };
}
