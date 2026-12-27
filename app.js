import { cfg } from './firebase-config.js';

const MES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const PAG = ['PIX','Cartão Débito','Cartão Crédito','Dinheiro','Transferência'];
const $ = s => document.querySelector(s);
let PRIV = localStorage.getItem('fin_priv') === '1';
const brl = v => PRIV ? 'R$ ••••' : (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const todayStr = () => { const t = new Date(), p = n => String(n).padStart(2, '0'); return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
let YR = 2026;
const MO = y => y === 2026 ? (S.months ??= {}) : (S['m' + y % 100] ??= {});
const YRS = () => { let m = Math.max(2027, new Date().getFullYear() + 1, YR); for (const k in S) { const r = /^m(\d\d)$/.exec(k); if (r && Object.values(S[k] || {}).some(x => x && (x.saldo || x.tx?.length || x.inst?.length || x.q1 || x.vsem))) m = Math.max(m, 2001 + +r[1]); } return Array.from({ length: m - 2025 }, (_, i) => 2026 + i); };
const MY = (y, i) => (MO(y)[i] ??= { saldo: 0, tx: [], inst: [] });
const inY = (y, f) => { const o = YR; YR = y; try { return f(); } finally { YR = o; } };
const carry = () => YRS().filter(y => y < YR).reduce((t, y) => t + inY(y, () => sum(MES.map((_, i) => i), i => calc(i).sav)) + sum(S.res.extras, e => e.y === y ? e.valor : 0), 0);
function wk(i) { let n = 0; for (let d = 1; d <= new Date(YR, i + 1, 0).getDate(); d++) if (new Date(YR, i, d).getDay() === 1) n++; return n; }
function sal(i) {
  const m = MO(YR)[i]; if (!m) return 0; const f = x => +x || 0;
  return m.modo === 'quinzenal' ? f(m.q1) + f(m.q2) : m.modo === 'semanal' ? f(m.nsem ?? wk(i)) * f(m.vsem) : f(m.saldo);
}
function ACTM() { let r = -1; for (let i = 0; i < 12; i++) if (sal(i) > 0) r = i; return r >= 0 ? r : YR === 2026 ? new Date().getMonth() : -1; }
function gAct() { for (const y of YRS().reverse()) { const r = inY(y, () => { let k = -1; for (let i = 0; i < 12; i++) if (sal(i) > 0) k = i; return k; }); if (r >= 0) return { y, i: r }; } return { y: 2026, i: new Date().getMonth() }; }
const ERR = e => ({ 'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/email-already-in-use': 'Este e-mail já tem conta.', 'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.', 'auth/invalid-email': 'E-mail inválido.' }[e.code] || e.message);
const DEF = () => ({
  cats: [['Alimentação', '#f59e0b'], ['Transporte', '#3b82f6'], ['Reserva', '#22c55e', 1], ['Parcelados', '#8b5cf6'],
    ['Lazer', '#ec4899'], ['Vestuário', '#06b6d4'], ['Contas', '#f97316'], ['Outros', '#94a3b8']]
    .map(([name, color, saving]) => ({ id: uid(), name, color, saving: !!saving })), months: {}
});
const DDASH = () => [
  { id: 'g1', title: 'Mês a mês', type: 'bar', metric: 'resumo', cats: [], from: 0, to: 11, wide: 0 },
  { id: 'g2', title: 'Gastos por categoria', type: 'donut', metric: 'cats', cats: [], from: 0, to: 11, wide: 0 },
  { id: 'g3', title: 'Evolução por categoria', type: 'bar', metric: 'cats', cats: [], from: 0, to: 11, wide: 1 }
];
const uname = u => u.displayName || (u.email || '').split('@')[0];
const BANKS = [['Nubank', '#8a05be'], ['Carrefour', '#1e5aa8'], ['C6', '#9ca3af'], ['Santander', '#ec0000'], ['Bradesco', '#cc092f'], ['Next', '#00c26e'],
  ['Itaú', '#ec7000'], ['Inter', '#ff7a00'], ['Banco do Brasil', '#f9d71c'], ['Caixa', '#0070af'], ['Mercado Pago', '#00b1ea'], ['PicPay', '#21c25e'],
  ['XP', '#c9a227'], ['BTG Pactual', '#3b82f6'], ['Neon', '#00e5ff'], ['Original', '#00a859'], ['Porto', '#0072ce'], ['Renner', '#d71920'],
  ['Riachuelo', '#e30613'], ['C&A', '#e4002b'], ['Magalu', '#0086ff'], ['Casas Bahia', '#1d4ed8']];
const fixCards = s => {
  s.cards = (s.cards || []).map(c => typeof c === 'string' ? { name: c, color: (BANKS.find(b => b[0].toLowerCase() === c.toLowerCase()) || [0, '#94a3b8'])[1] } : c);
  if (!s.cardsInit) { BANKS.forEach(([name, color]) => { if (!s.cards.some(c => c.name.toLowerCase() === name.toLowerCase())) s.cards.push({ name, color }); }); s.cardsInit = true; }
};
const fix = s => { s.dash ??= DDASH(); s.pags ??= [...PAG]; s.shareEmails ??= []; s.shareLabels ??= {}; s.months ??= {}; s.m27 ??= {}; s.plans ??= []; s.parcCard ??= {}; fixCards(s); s.res ??= { inicial: 0, saidas: [] }; s.res.extras ??= []; s.sim ??= { entrada: 0, itens: [] }; s.notes ??= { html: '', vals: [] }; s.notes.vals ??= []; s.subs ??= [];
  if (!s.subsMig) { s.notes.vals.forEach((v, n) => { const dm = String(v.dia || '').match(/\d{1,2}/); s.subs.push({ id: v.id || 'mig' + n, tipo: 'ben', nome: v.desc, valor: +v.valor || 0, dia: dm ? +dm[0] : '', cat: '', pag: '', ativo: true, nota: v.dia || '' }); }); s.notes.vals = []; s.subsMig = true; } return s; };

let S = fix(JSON.parse(localStorage.getItem('fin26') || 'null') || DEF());
YR = gAct().y;
let view = 'home', mi = Math.max(0, ACTM()), open = false, dedit = null, viewing = null, mine = null, shared = [], curId = 'state', bnames = {}, pform = false, plan = { nome: '', cor: '#22c55e', inicial: '', meses: '', valor: '', juros: '', marc: [] }, txForm = false, xForm = false, rForm = false, cardSel = 0, benForm = false, subForm = false, catForm = false, pagForm = false, cardForm = false, subM = null, subEdit = null, sugOpen = false, ppick = false, spick = false, fPag = [], fCat = [], spq = false, sgM = null, gpick = false, sgpick = false, simMi, drf = {}, gd = { meta: '', ate: 23, ini: '', juros: '' }, gres = null, cmpOn = false, charts = [], post = null, fb = null, user = null, timer;
const M = i => MY(YR, i);
const cat = id => S.cats.find(c => c.id === id);
const sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);
const calc = i => {
  const m = M(i), tot = sum(m.tx, x => x.valor), sav = sum(m.tx.filter(x => cat(x.cat)?.saving), x => x.valor);
  const sd = sal(i); return { saldo: sd, tot, sav, g: tot - sav, disp: sd - tot };
};
const catMonth = (c, i) => sum(M(i).tx.filter(x => x.cat === c.id), x => x.valor);
const catAvg = (k, ex = -1) => { const v = MES.map((_, j) => j).filter(j => j !== ex).map(j => catMonth(k, j)).filter(x => x > 0); return { avg: v.length ? sum(v, x => x) / v.length : 0, n: v.length }; };
const kpi = (l, v, cls = '') => `<div class="card kpi"><span>${l}</span><b class="${cls}">${brl(v)}</b></div>`;
const sgn = v => v < 0 ? 'neg' : 'pos';
const dlab = mode => ({ id: 'dlab', afterDatasetsDraw(ch) {
  const x = ch.ctx, d = ch.data.datasets[0], tot = d.data.reduce((p, q) => p + q, 0), fs = innerWidth < 720 ? 13 : 16, side = { r: -1e9, l: 1e9 };
  x.save(); x.font = `bold ${fs}px sans-serif`; x.textBaseline = 'middle';
  ch.getDatasetMeta(0).data.forEach((a, i) => {
    const v = d.data[i]; if (!v || !ch.getDataVisibility(i)) return;
    const t = mode === 'val' ? brl(v) : (v / tot * 100).toFixed(1).replace('.', ',') + '%', w = x.measureText(t).width;
    const ma = (a.startAngle + a.endAngle) / 2, cs = Math.cos(ma), sn = Math.sin(ma), R = a.outerRadius, rm = (a.innerRadius + R) / 2;
    if (rm * (a.endAngle - a.startAngle) >= w + 8 && R - a.innerRadius >= fs + 6) {
      const px = a.x + cs * rm, py = a.y + sn * rm; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.7)'; x.fillStyle = '#fff'; x.strokeText(t, px, py); x.fillText(t, px, py);
    } else {
      const sg = cs >= 0 ? 1 : -1, lx = a.x + cs * (R + 14); let ty = a.y + sn * (R + 14);
      ty = Math.min(Math.max(ty, ch.chartArea.top + fs / 2), ch.chartArea.bottom - fs / 2);
      if (cs >= 0) { ty = Math.max(ty, side.r + fs + 2); side.r = ty; } else { ty = Math.min(ty, side.l - fs - 2); side.l = ty; }
      let tx = lx + sg * 4; const x0 = sg > 0 ? tx : tx - w; if (x0 < 4) tx += 4 - x0; else if (x0 + w > ch.width - 4) tx -= x0 + w - (ch.width - 4);
      x.strokeStyle = (d.backgroundColor && d.backgroundColor[i]) || '#aaa'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a.x + cs * R, a.y + sn * R); x.lineTo(lx, ty); x.stroke();
      x.textAlign = sg > 0 ? 'left' : 'right'; x.fillStyle = '#fff'; x.fillText(t, tx, ty);
    }
  });
  x.restore();
} });
const donut = (id, items, mode, cut) => charts.push(new Chart($(id), {
  plugins: mode ? [dlab(mode)] : [],
  type: 'doughnut',
  data: { labels: items.map(x => x.n), datasets: [{ data: items.map(x => x.v), backgroundColor: items.map(x => x.c), borderColor: '#141414' }] },
  options: { maintainAspectRatio: false, layout: { padding: mode ? { top: 6, bottom: 4, left: 8, right: 8 } : 0 }, radius: mode ? '78%' : '100%', cutout: cut || '62%', plugins: { legend: { position: innerWidth < 720 || mode ? 'bottom' : 'right', labels: { font: { size: 14 } } },
    tooltip: { callbacks: { label: t => `${t.label}: ${brl(t.parsed)} (${(t.parsed / t.dataset.data.reduce((a, b) => a + b, 0) * 100).toFixed(1)}%)` } } } }
}));

const stable = v => v === undefined ? 'u' : JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x);
const eq = (a, b) => stable(a) === stable(b);
const isO = v => v && typeof v === 'object' && !Array.isArray(v);
function merge3(b, l, r) {
  if (eq(r, b) || eq(l, r)) return l;
  if (eq(l, b)) return r;
  if (Array.isArray(l) && Array.isArray(r)) {
    const key = x => isO(x) ? x.id ?? x.name ?? stable(x) : stable(x), map = a => { const n = {}; return new Map((Array.isArray(a) ? a : []).map(x => { const k = key(x); n[k] = (n[k] || 0) + 1; return [k + '#' + n[k], x]; })); };
    const B = map(b), L = map(l), R = map(r), out = [];
    R.forEach((x, k) => { if (L.has(k)) out.push(merge3(B.get(k), L.get(k), x)); else if (!B.has(k) || !eq(B.get(k), x)) out.push(x); });
    L.forEach((x, k) => { if (!R.has(k) && (!B.has(k) || !eq(B.get(k), x))) out.push(x); });
    return out;
  }
  if (isO(l) && isO(r)) { const o = {}; new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => { const v = merge3(b?.[k], l[k], r[k]); if (v !== undefined) o[k] = v; }); return o; }
  return l;
}
const clone = o => JSON.parse(JSON.stringify(o)), wait = ms => new Promise(r => setTimeout(r, ms));
let ready = false, base = null, unsub = null, pend = null, chain = Promise.resolve();
const locked = () => !!(fb && user) && !viewing && !ready;
const cKey = id => id === 'state' ? 'fin26' : 'fin26_' + id;
const getC = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const clearLocal = () => ['fin26', 'fin26_base', 'fin26_state2', 'fin26_state2_base', 'fin26_uid'].forEach(k => localStorage.removeItem(k));
const setOwn = v => { if (viewing) mine = v; else S = v; };
const persist = () => localStorage.setItem(cKey(curId), JSON.stringify(viewing ? mine : S));
const setBase = b => { base = b; if (b) localStorage.setItem(cKey(curId) + '_base', JSON.stringify(b)); };
function listen(id) {
  unsub?.(); ready = false; base = null; pend = null; const uid0 = user.uid;
  unsub = fb.onSnapshot(fb.doc(fb.db, 'users', uid0, 'app', id), { includeMetadataChanges: true }, sn => {
    if (id !== curId || user?.uid !== uid0 || sn.metadata.fromCache || sn.metadata.hasPendingWrites) return;
    pend = sn.exists() ? sn.data() : false; applyRemote(id);
  }, e => { ready = false; status('⚠ Erro ao ler a nuvem: ' + (e.code || e.message), true); render(); });
}
function applyRemote(id) {
  if (pend === null || id !== curId) return;
  const el = document.activeElement;
  if (ready && $('#main').contains(el) && (/INPUT|SELECT|TEXTAREA/.test(el.tagName) || el.isContentEditable)) { clearTimeout(applyRemote.t); applyRemote.t = setTimeout(() => applyRemote(id), 1500); return; }
  const raw = pend; pend = null;
  if (!ready) {
    const cached = localStorage.getItem('fin26_uid') === user.uid ? getC(cKey(id)) : null, r = raw ? load(raw, id) : null, b = cached && getC(cKey(id) + '_base');
    const nx = r ? (cached && b ? merge3(b, fix(cached), r) : r) : load(cached || {}, id);
    ready = true; setOwn(nx); localStorage.setItem('fin26_uid', user.uid); persist(); setBase(r && clone(r)); bnames[id] = nx.nome;
    if (!viewing) { YR = gAct().y; mi = Math.max(0, ACTM()); }
    if (!r || !eq(nx, r)) save();
    status('☁ Sincronizado'); render(); return;
  }
  if (!raw) return;
  const own = viewing ? mine : S, r = load(raw, id), nx = merge3(base, own, r); setBase(clone(r));
  if (!eq(nx, own)) { setOwn(nx); persist(); render(); status('☁ Atualizado de outro aparelho'); }
}
const status = (t, bad) => { const e = $('#sync'); if (e) { e.textContent = t; e.style.color = bad ? '#f43f5e' : '#22c55e'; } };
function cloud() {
  chain = chain.then(async () => {
    if (!(fb && user) || !ready) return;
    const id = curId, uid0 = user.uid, sent = clone(viewing ? mine : S), b = base;
    if (b && eq(b, sent)) return;
    status('☁ Salvando…');
    try {
      const ref = fb.doc(fb.db, 'users', uid0, 'app', id);
      const merged = await fb.runTransaction(fb.db, async t => { const d = await t.get(ref), m = d.exists() ? merge3(b, sent, load(d.data(), id)) : sent; t.set(ref, clone(m)); return m; });
      if (id !== curId || user?.uid !== uid0) return;
      const own = viewing ? mine : S, nx = merge3(sent, own, merged); setBase(clone(merged));
      if (!eq(nx, own)) { setOwn(nx); persist(); render(); }
      status('☁ Salvo na nuvem');
    } catch (e) { status('⚠ Ainda não salvo na nuvem: ' + (e.code || e.message), true); }
  });
  return chain;
}
function save() {
  if (viewing || locked()) return;
  localStorage.setItem(cKey(curId), JSON.stringify(S));
  clearTimeout(timer);
  timer = setTimeout(() => { timer = null; cloud(); }, 400);
}
addEventListener('online', () => { if (user && ready) cloud(); });
async function logout() {
  await Promise.race([flush(), wait(5000)]);
  const a = getC(cKey(curId)), b = getC(cKey(curId) + '_base');
  if (a && b && !eq(a, b) && !confirm('Há alterações que ainda não chegaram à nuvem. Sair e apagá-las deste aparelho?')) return;
  unsub?.(); unsub = null; ready = false; clearTimeout(timer); clearLocal(); S = fix(DEF()); await fb.au.signOut(fb.auth);
}
addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); cloud().catch(() => {}); } });

async function initFb() {
  if (!cfg.apiKey) { $('#user').textContent = 'Modo local (sem nuvem)'; return; }
  const u = n => import(`https://www.gstatic.com/firebasejs/10.12.2/firebase-${n}.js`);
  const [a, au, fs] = await Promise.all([u('app'), u('auth'), u('firestore')]);
  const app = a.initializeApp(cfg), auth = au.getAuth(app);
  fb = { db: fs.getFirestore(app), doc: fs.doc, setDoc: fs.setDoc, getDoc: fs.getDoc, collection: fs.collection, getDocs: fs.getDocs, deleteDoc: fs.deleteDoc, deleteField: fs.deleteField, onSnapshot: fs.onSnapshot, runTransaction: fs.runTransaction, au, auth };
  au.onAuthStateChanged(auth, async us => {
    unsub?.(); unsub = null; ready = false; base = null; pend = null; viewing = null; mine = null; curId = 'state'; user = us; bnames = {}; drf = {}; document.getElementById('undo')?.remove();
    if (us) {
      const own = localStorage.getItem('fin26_uid');
      if (own !== us.uid) { if (own) clearLocal(); S = fix(DEF()); }
      listen('state'); userBox(); loadShared().then(render);
    } else $('#user').textContent = '';
    render();
  });
}

// ---------- menu ----------
function side() {
  const G = gAct();
  document.querySelectorAll('.bn').forEach(e => e.textContent = viewing ? viewing.label + ' · somente leitura · ' + YR : (S.nome || '') + ' · ' + YR);
  const it = (v, l, i) => `<button data-v="${v}" class="${view === v ? 'on' : ''}">${i} <span>${l}</span></button>`;
  $('#nav').innerHTML = it('home', 'Início', '🏠') + it('dash', 'Dashboard', '📊') +
    `<button data-t="1" class="${view === 'mes' ? 'on' : ''}">🗓️ <span>Mês</span><i>${open ? '▾' : '▸'}</i></button>` +
    (open ? `<div class="sub">${MES.map((n, i) => `<button data-m="${i}" class="${view === 'mes' && mi === i ? 'on' : ''} ${YR === G.y && i === G.i ? 'now' : ''}">${n}</button>`).join('')}</div>` : '') +
    it('cg', 'Controle Geral', '📋') + it('res', 'Reserva', '💰') + it('sim', 'Simulação', '🧮') + it('notes', 'Anotações', '📝') + it('parc', 'Parcelamentos', '📆') + it('subs', 'Assinaturas e benefícios', '🔁') + it('plan', 'Planejamento', '🎯') + it('cats', 'Categorias', '🏷️') + (viewing ? '' : it('share', 'Compartilhar', '🤝'));
}

// ---------- telas ----------
const mv = (id, k) => { const a = S.dash, i = a.findIndex(g => g.id === id), j = i + k; if (j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]]; };
const LAB = { id: 'lab', afterDatasetsDraw(ch) {
  const x = ch.ctx, n = ch.data.datasets.length, m0 = ch.getDatasetMeta(0).data, big = (m0.length > 1 ? Math.abs(m0[1].x - m0[0].x) / n : 99) >= 72;
  ch.data.datasets.forEach((d, i) => ch.getDatasetMeta(i).data.forEach((b, j) => {
    const v = d.data[j]; if (!v) return;
    x.save(); x.fillStyle = d.lc || d.borderColor; x.font = (big ? 'bold 14px' : 'bold 12px') + ' sans-serif'; x.textAlign = 'center'; x.textBaseline = 'bottom';
    x.fillText(PRIV ? '•••' : big ? brl(v) : Math.round(v).toLocaleString('pt-BR'), b.x, b.y - 4); x.restore();
  }));
} };
const RLAB = { id: 'rlab', afterDatasetsDraw(ch) {
  const x = ch.ctx, r = ch.scales.r, d = ch.data.datasets[0];
  ch.getDatasetMeta(0).data.forEach((b, j) => {
    const v = d.data[j]; if (!v) return;
    const dx = b.x - r.xCenter, dy = b.y - r.yCenter, L = Math.hypot(dx, dy) || 1, sg = L > r.drawingArea * 0.6 ? -1 : 1;
    const px = b.x + sg * dx / L * 30, py = b.y + sg * dy / L * 14, t = brl(v);
    x.save(); x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.75)'; x.fillStyle = '#fff';
    x.strokeText(t, px, py); x.fillText(t, px, py); x.restore();
  });
} };
const yAvg = (k, y) => inY(y, () => { const act = MES.map((_, i) => i).filter(i => calc(i).g > 0), f = act.find(i => catMonth(k, i) > 0); if (f === undefined) return 0; const ms = act.filter(i => i >= f); return sum(ms, i => catMonth(k, i)) / ms.length; });
const cmpY = g => {
  const G = gAct(), ya = g.ya ?? 2026, mb = g.mb ?? G.i, yb = g.yb ?? G.y, cs = S.cats.filter(k => g.cats.length ? g.cats.includes(k.id) : !k.saving);
  const it = cs.map(k => ({ k, a: yAvg(k, ya), b: inY(yb, () => catMonth(k, mb)) })).filter(x => x.a > 0 || x.b > 0);
  return { ya, mb, yb, it, la: 'Média ' + ya, lb: MES[mb] + ' ' + yb, ta: sum(it, x => x.a), tb: sum(it, x => x.b) };
};
const cmpSumY = g => { const { la, lb, ta, tb } = cmpY(g), d = tb - ta, pc = ta ? Math.abs(d / ta * 100).toFixed(0) + '%' : '—'; return `<div class="cmps"><span>${la} (por mês): <b>${brl(ta)}</b></span><span>${lb}: <b>${brl(tb)}</b></span><b class="${d > 0 ? 'neg' : 'pos'}">${d === 0 ? '=' : d > 0 ? '▲' : '▼'} ${pc} (${d > 0 ? '+' : '−'}${brl(Math.abs(d))})</b></div>`; };
const cmpM = g => { const a = Math.max(0, ACTM()); return [g.m1 ?? Math.max(0, a - 1), g.m2 ?? a]; };
const cmpData = g => {
  const [a, b] = cmpM(g), cs = S.cats.filter(k => g.cats.length ? g.cats.includes(k.id) : !k.saving);
  const it = cs.map(k => ({ k, a: catMonth(k, a), b: catMonth(k, b) })).filter(x => x.a > 0 || x.b > 0);
  return { a, b, it, ta: sum(it, x => x.a), tb: sum(it, x => x.b) };
};
const cmpSum = g => {
  const { a, b, ta, tb } = cmpData(g), d = tb - ta, pc = ta ? Math.abs(d / ta * 100).toFixed(0) + '%' : '—';
  return `<div class="cmps"><span>${MES[a]}: <b>${brl(ta)}</b></span><span>${MES[b]}: <b>${brl(tb)}</b></span><b class="${d > 0 ? 'neg' : 'pos'}">${d === 0 ? '=' : d > 0 ? '▲' : '▼'} ${pc} (${d > 0 ? '+' : '−'}${brl(Math.abs(d))})</b></div>`;
};
function drawChart(g) {
  if (g.type === 'area') g.type = 'line';
  if (g.type === 'comparey') {
    const { it, la, lb } = cmpY(g);
    return charts.push(new Chart($('#ch_' + g.id), { type: 'bar',
      data: { labels: it.map(x => x.k.name), datasets: [{ label: la, data: it.map(x => x.a), backgroundColor: '#737373' }, { label: lb, data: it.map(x => x.b), backgroundColor: '#22c55e' }] },
      options: { indexAxis: 'y', maintainAspectRatio: false, interaction: { mode: 'index', axis: 'y', intersect: false },
        scales: { x: { ticks: { callback: v => brl(v) } }, y: { ticks: { font: { size: 14 } } } },
        plugins: { legend: { position: 'top', labels: { font: { size: 14 } } }, tooltip: { callbacks: { label: c => `${c.dataset.label}: ${brl(c.parsed.x)}`,
          footer: its => { if (its.length < 2) return ''; const A = its[0].parsed.x, d = its[1].parsed.x - A; return `Variação: ${d > 0 ? '▲ +' : d < 0 ? '▼ −' : '= '}${brl(Math.abs(d))}${A ? ' (' + (d / A * 100).toFixed(0) + '%)' : ''}`; } } } } } }));
  }
  if (g.type === 'compare') {
    const { a, b, it } = cmpData(g);
    return charts.push(new Chart($('#ch_' + g.id), { type: 'bar',
      data: { labels: it.map(x => x.k.name), datasets: [{ label: MES[a], data: it.map(x => x.a), backgroundColor: '#737373' }, { label: MES[b], data: it.map(x => x.b), backgroundColor: '#22c55e' }] },
      options: { indexAxis: 'y', maintainAspectRatio: false, interaction: { mode: 'index', axis: 'y', intersect: false },
        scales: { x: { ticks: { callback: v => brl(v) } }, y: { ticks: { font: { size: 14 } } } },
        plugins: { legend: { position: 'top', labels: { font: { size: 14 } } }, tooltip: { callbacks: { label: c => `${c.dataset.label}: ${brl(c.parsed.x)}`,
          footer: its => { if (its.length < 2) return ''; const A = its[0].parsed.x, d = its[1].parsed.x - A; return `Variação: ${d > 0 ? '▲ +' : d < 0 ? '▼ −' : '= '}${brl(Math.abs(d))}${A ? ' (' + (d / A * 100).toFixed(0) + '%)' : ''}`; } } } } } }));
  }
  const ms = MES.map((_, i) => i).filter(i => i >= g.from && i <= g.to), id = '#ch_' + g.id;
  const cs = S.cats.filter(k => g.cats.length ? g.cats.includes(k.id) : !k.saving);
  if (g.type === 'donut' || g.type === 'pie') return donut(id, cs.map(k => ({ n: k.name, c: k.color, v: sum(ms, i => catMonth(k, i)) })).filter(x => x.v > 0), g.lbl || null, g.type === 'pie' ? '0%' : undefined);
  if (g.type === 'hbar') {
    const it = cs.map(k => ({ n: k.name, c: k.color, v: sum(ms, i => catMonth(k, i)) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    return charts.push(new Chart($(id), { type: 'bar', data: { labels: it.map(x => x.n), datasets: [{ data: it.map(x => x.v), backgroundColor: it.map(x => x.c) }] },
      options: { indexAxis: 'y', maintainAspectRatio: false, scales: { x: { ticks: { callback: v => brl(v) } }, y: { ticks: { font: { size: 14 } } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => brl(c.parsed.x) } } } } }));
  }
  if (g.type === 'radar') {
    const r0 = false;
    const d0 = r0 ? [['Salário', 'saldo', '#ffffff'], ['Gastos', 'g', '#f43f5e'], ['Reserva', 'sav', '#22c55e']].map(([label, k, c]) => ({ label, data: ms.map(i => calc(i)[k]), borderColor: c, backgroundColor: c + '33', pointBackgroundColor: c }))
      : [{ label: 'Gasto no período', data: cs.map(k => sum(ms, i => catMonth(k, i))), borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,.25)', pointBackgroundColor: '#22c55e' }];
    return charts.push(new Chart($(id), { type: 'radar', plugins: [RLAB], data: { labels: r0 ? ms.map(i => MES[i].slice(0, 3)) : cs.map(k => k.name), datasets: d0 },
      options: { maintainAspectRatio: false, scales: { r: { beginAtZero: true, ticks: { display: false }, grid: { color: 'rgba(255,255,255,.12)' }, angleLines: { color: 'rgba(255,255,255,.12)' }, pointLabels: { color: Chart.defaults.color, font: { size: 13 } } } },
        plugins: { legend: { display: r0, position: innerWidth < 720 ? 'bottom' : 'right', labels: { font: { size: 14 } } }, tooltip: { callbacks: { label: c => `${c.dataset.label}: ${brl(c.parsed.r)}` } } } } }));
  }
  const res = g.metric === 'resumo', area = g.type === 'area', bar = g.type === 'bar', all = ms.map(i => calc(i));
  const ds = res ? [['Salário', 'saldo', '#ffffff'], ['Gastos', 'g', '#f43f5e'], ['Reserva', 'sav', '#22c55e']].map(([label, k, c, lc]) => ({ label, data: all.map(x => x[k]), backgroundColor: c, borderColor: c, lc: lc || c }))
    : cs.map(k => ({ label: k.name, data: ms.map(i => catMonth(k, i)), backgroundColor: k.color, borderColor: k.color }));
  if (area) ds.forEach((d, j) => { d.fill = res ? 'origin' : j ? '-1' : 'origin'; d.tension = .3; d.pointRadius = 2; if (/^#[0-9a-f]{6}$/i.test(d.borderColor)) d.backgroundColor = d.borderColor + (res ? '55' : 'aa'); });
  charts.push(new Chart($(id), { type: bar ? 'bar' : 'line', data: { labels: ms.map(i => MES[i].slice(0, 3)), datasets: ds },
    options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
      scales: { x: { stacked: (bar || area) && !res }, y: { stacked: (bar || area) && !res, grace: '15%', ticks: { callback: v => brl(v) } } },
      plugins: { legend: { position: res ? 'top' : innerWidth < 720 ? 'bottom' : 'right', labels: { font: { size: 14 } } }, tooltip: { callbacks: { label: c => (c.parsed.y || res) ? `${c.dataset.label}: ${brl(c.parsed.y)}` : null } } },
      onClick: (e, els) => { if (res && els.length) { mi = ms[els[0].index]; view = 'mes'; open = true; render(); } } }, plugins: res && innerWidth >= 720 ? [LAB] : [] }));
}
function dash() {
  const all = MES.map((_, i) => calc(i)), t = k => sum(all, x => x[k]), act = all.filter(x => x.g > 0);
  const resTot = (+S.res.inicial || 0) + carry() + t('sav') + sum(S.res.extras, e => e.y === YR ? e.valor : 0) - sum(S.res.saidas, x => x.valor);
  post = () => S.dash.forEach(drawChart);
  const opt = (arr, v) => arr.map(([k, l]) => `<option value="${k}" ${String(v) === String(k) ? 'selected' : ''}>${l}</option>`).join('');
  const mo = MES.map((m, i) => [i, m]);
  const panel = g => `<div class="gs"><div class="row"><input data-f="gtitle" data-id="${g.id}" value="${esc(g.title)}" placeholder="Título do gráfico" style="flex:1;min-width:140px">
    <select data-f="gtype" data-id="${g.id}">${opt([['bar', 'Barras'], ['line', 'Linhas'], ['hbar', 'Ranking (barras horizontais)'], ['radar', 'Radar'], ['donut', 'Rosca'], ['pie', 'Pizza'], ['compare', 'Comparativo (2 meses)'], ['comparey', 'Comparativo (média do ano × mês)']], g.type)}</select>
    ${!['donut', 'pie', 'hbar', 'radar', 'compare', 'comparey'].includes(g.type) ? `<select data-f="gmetric" data-id="${g.id}">${opt([['resumo', 'Salário × Gastos × Reserva'], ['cats', 'Por categoria']], g.metric)}</select>` : ''}</div>
    <div class="row">${g.type === 'comparey' ? `<label>Média do ano <select data-f="gya" data-id="${g.id}">${opt(YRS().map(y => [y, y]), cmpY(g).ya)}</select></label><label>Comparar com o mês <select data-f="gmb" data-id="${g.id}">${opt(mo, cmpY(g).mb)}</select></label><label>de <select data-f="gyb" data-id="${g.id}">${opt(YRS().map(y => [y, y]), cmpY(g).yb)}</select></label>` : g.type === 'compare' ? `<label>Mês A <select data-f="gm1" data-id="${g.id}">${opt(mo, cmpM(g)[0])}</select></label><label>Mês B <select data-f="gm2" data-id="${g.id}">${opt(mo, cmpM(g)[1])}</select></label>` : `<label>De <select data-f="gfrom" data-id="${g.id}">${opt(mo, g.from)}</select></label><label>até <select data-f="gto" data-id="${g.id}">${opt(mo, g.to)}</select></label>`}
    <label><input type="checkbox" data-f="gwide" data-id="${g.id}" ${g.wide ? 'checked' : ''}> Largura total</label>${['donut', 'pie'].includes(g.type) ? `<label>Rótulos <select data-f="glbl" data-id="${g.id}">${opt([['', 'Nenhum'], ['pct', 'Porcentagem'], ['val', 'Valor']], g.lbl || '')}</select></label>` : ''}</div>
    ${['donut', 'pie', 'hbar', 'radar', 'compare', 'comparey'].includes(g.type) || g.metric === 'cats' ? `<div class="row">${S.cats.map(k => `<label class="chip"><input type="checkbox" data-f="gcat" data-id="${g.id}" data-c="${k.id}" ${g.cats.includes(k.id) ? 'checked' : ''}><i style="background:${k.color}"></i>${esc(k.name)}</label>`).join('')}</div><small>Nenhuma categoria marcada = todas, exceto as de reserva.</small>` : ''}
    <div class="row" style="margin:10px 0 0"><button class="x" data-act="gdel" data-id="${g.id}">🗑 Remover gráfico</button></div></div>`;
  const card = g => `<div class="card gc ${g.wide ? 'wide' : ''}" data-id="${g.id}"><div class="gh"><span class="grip" draggable="true" title="Arraste para mover">⠿</span><h2>${esc(g.title)}</h2>
    <button class="x" data-act="gup" data-id="${g.id}" title="Mover para cima">▲</button><button class="x" data-act="gdn" data-id="${g.id}" title="Mover para baixo">▼</button><button class="x" data-ui="gedit" data-id="${g.id}" title="Configurar">⚙</button></div>
    ${dedit === g.id ? panel(g) : ''}<div class="chart"><canvas id="ch_${g.id}"></canvas></div>${g.type === 'compare' ? cmpSum(g) : g.type === 'comparey' ? cmpSumY(g) : ''}</div>`;
  return `<h1>Dashboard</h1><div class="grid">${kpi('Salário no ano', t('saldo'))}${kpi('Gastos no ano', t('g'))}${kpi('Reservado em ' + YR, t('sav'))}${kpi('Reserva total', resTot)}${kpi('Média mensal de gastos', act.length ? t('g') / act.length : 0)}${kpi('Disponível no ano', t('disp'), sgn(t('disp')))}</div>
  <div class="bar"><span style="color:var(--mut)">Arraste ⠿ ou use ▲▼ para reordenar · ⚙ para editar e filtrar</span><button class="b" data-act="gadd">+ Gráfico</button></div>
  <div class="charts">${S.dash.map(card).join('')}</div>`;
}

const budAlerts = () => {
  const i = ACTM(); if (i < 0) return '';
  const l = S.cats.filter(k => !k.saving && +k.limite > 0).map(k => { const sp = catMonth(k, i); return { k, sp, pc: sp / k.limite * 100 }; }).filter(x => x.pc >= 80);
  return l.length ? `<div class="ban"><span>⚠ Orçamento de ${MES[i]}: ${l.map(x => `<b>${esc(x.k.name)}</b> ${x.pc >= 100 ? 'passou do limite' : 'está em ' + x.pc.toFixed(0) + '%'} (${brl(x.sp)} de ${brl(x.k.limite)})`).join(' · ')}</span></div>` : '';
};
function home() {
  const T = [['dash', '📊', 'Dashboard', 'O ano em gráficos que você monta e filtra.'], ['mes', '🗓️', 'Mês', 'Gastos, saldo e parcelas do mês.'], ['cg', '📋', 'Controle Geral', 'Todos os meses lado a lado, por categoria.'],
    ['res', '💰', 'Reserva', 'Quanto você guardou e o que já saiu.'], ['sim', '🧮', 'Simulação', 'Teste contas e veja quanto sobra.'], ['notes', '📝', 'Anotações', 'Notas livres com texto formatado.'], ['parc', '📆', 'Parcelamentos', 'Linha do tempo de todas as parcelas.'], ['subs', '🔁', 'Assinaturas e benefícios', 'Contas recorrentes, VA, VR e próximas cobranças.'], ['plan', '🎯', 'Planejamento', 'Calcule e acompanhe planos de economia.'], ['cats', '🏷️', 'Categorias', 'Crie categorias e escolha as cores.'], ['share', '🤝', 'Compartilhar', 'Deixe outras pessoas verem a sua base.']];
  return `<h1>Olá${user ? ', ' + esc(uname(user)) : ''} 👋</h1>${budAlerts()}
  <div class="prv"><label class="tgl"><input type="checkbox" data-f="priv" ${PRIV ? 'checked' : ''}><i></i><span>Modo privacidade</span><b>${PRIV ? 'ON' : 'OFF'}</b></label><small>Oculta os valores em R$ em todas as telas (vale só para este aparelho).</small></div>
  <div class="card hero"><p>O <b>Oliveira Finance App</b> reúne o controle financeiro da família: registre os gastos de cada mês, acompanhe a reserva, simule as contas do próximo mês e veja tudo em gráficos. Os dados ficam salvos na nuvem, na sua conta.</p></div>
  <div class="tiles">${T.map(([v, i, n, d]) => `<button class="card tile" data-ui="go" data-v="${v}"><span class="ti">${i}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>
  <div style="margin-top:14px">${next7()}</div>`;
}

function mes() {
  const m = M(mi), c = calc(mi), md = m.modo || 'mensal', num = (f, v) => `<input type="number" step="0.01" data-f="${f}" value="${v || ''}" placeholder="0,00">`;
  const rc = md === 'quinzenal' ? `<label>1ª quinzena (R$) ${num('q1', m.q1)}</label><label>2ª quinzena (R$) ${num('q2', m.q2)}</label>`
    : md === 'semanal' ? `<label>Semanas no mês <input type="number" min="1" max="6" data-f="nsem" value="${m.nsem ?? wk(mi)}" style="width:80px"></label><label>Valor por semana (R$) ${num('vsem', m.vsem)}</label>`
    : `<label>Saldo inicial (R$) ${num('saldo', m.saldo)}</label>`;
  const bud = S.cats.filter(k => !k.saving && +k.limite > 0).map(k => { const sp = catMonth(k, mi); return { k, sp, pc: sp / k.limite * 100 }; });
  const budCard = bud.length ? `<div class="card" style="margin-bottom:14px"><h2>Limites por categoria</h2>${bud.map(({ k, sp, pc }) => `<div class="bgr"><div class="cmph"><span class="tag" style="background:${k.color}">${esc(k.name)}</span><span class="cmpv">${brl(sp)} <small style="color:var(--mut)">de ${brl(k.limite)}</small></span><b class="${pc >= 100 ? 'neg' : pc >= 80 ? 'wrn' : 'pos'}">${pc >= 100 ? '⚠ estourou' : pc >= 80 ? '⚠ perto' : '✓'} ${pc.toFixed(0)}%</b></div><div class="cmpb"><i style="width:${Math.min(pc, 100)}%;background:${pc >= 100 ? 'var(--red)' : pc >= 80 ? '#facc15' : k.color}"></i></div></div>`).join('')}</div>` : '';
  const oth = MES.map((_, j) => j).filter(j => j !== mi && calc(j).g > 0);
  const cmpHtml = !oth.length ? '<small style="color:var(--mut)">Sem outros meses com gastos para comparar.</small>' : S.cats.filter(k => !k.saving).map(k => ({ k, cur: catMonth(k, mi), ...catAvg(k, mi) })).filter(r => r.cur > 0 || r.avg > 0).sort((p, q) => q.cur - p.cur).map(({ k, cur, avg, n }) => {
    const d = cur - avg, up = d > 0, mx = Math.max(cur, avg) || 1, pc = avg ? Math.abs(d / avg * 100).toFixed(0) + '%' : 'novo';
    return `<div class="cmpr"><div class="cmph"><span class="tag" style="background:${k.color}">${esc(k.name)}</span><span class="cmpv">${brl(cur)}</span><b class="${up ? 'neg' : 'pos'}">${d === 0 ? '=' : up ? '▲' : '▼'} ${pc} (${up ? '+' : '−'}${brl(Math.abs(d))})</b></div><div class="cmpb"><i style="width:${cur / mx * 100}%;background:${k.color}"></i><u style="left:${avg / mx * 100}%"></u></div><small>média dos meses com gasto: ${brl(avg)} (${n} ${n === 1 ? 'mês' : 'meses'} · igual ao Controle Geral)</small></div>`;
  }).join('');
  post = () => {
    if ($('#cm')) donut('#cm', S.cats.map(k => ({ n: k.name, c: k.color, v: catMonth(k, mi) })).filter(x => x.v > 0), 'pct');
    const p2 = n => String(n).padStart(2, '0'), nd = new Date(YR, mi + 1, 0).getDate();
    const dl = [...new Set([...Array.from({ length: nd }, (_, i) => `${YR}-${p2(mi + 1)}-${p2(i + 1)}`), ...m.tx.map(x => x.date).filter(Boolean)])].sort();
    const ds = S.cats.filter(k => !k.saving).map(k => ({ label: k.name, backgroundColor: k.color, data: dl.map(d => sum(m.tx.filter(x => x.cat === k.id && x.date === d), x => x.valor)) })).filter(d => d.data.some(v => v));
    charts.push(new Chart($('#cd'), { type: 'bar', data: { labels: dl.map(d => d.slice(8) + '/' + d.slice(5, 7)), datasets: ds }, options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
      scales: { x: { stacked: true, title: { display: true, text: 'Data' } }, y: { stacked: true, ticks: { callback: v => brl(v) } } },
      plugins: { legend: { position: innerWidth < 720 ? 'bottom' : 'right' }, tooltip: { callbacks: { label: c => c.parsed.y ? `${c.dataset.label}: ${brl(c.parsed.y)}` : null, footer: it => 'Total: ' + brl(sum(it, i => i.parsed.y)) } } } } }));
  };
  const copt = S.cats.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join(''), popt = S.pags.map(p => `<option>${esc(p)}</option>`).join('');
  const srt = m.tx.filter(x => (!fPag.length || fPag.includes(x.pag)) && (!fCat.length || fCat.includes(cat(x.cat) ? x.cat : ''))).sort((p, q) => (p.date || '9999').localeCompare(q.date || '9999'));
  const rows = srt.map((x, i) => {
    const k = cat(x.cat), d = x.date || '', first = i === 0 || (srt[i - 1].date || '') !== d, last = i === srt.length - 1 || (srt[i + 1].date || '') !== d, e = f => `data-e="tx:${f}:${x.id}"`;
    return `<tr><td ${e('date')} class="${last ? '' : 'dm'}">${first && d ? d.split('-').reverse().join('/') : ''}</td><td ${e('valor')} class="n">${brl(x.valor)}</td><td ${e('pag')}>${esc(x.pag)}</td><td ${e('cat')}><span class="tag" style="background:${k?.color || '#94a3b8'}">${esc(k?.name || '—')}</span></td><td ${e('desc')} title="${esc(cmGet(x).join('\n'))}">${esc(x.desc)}${cmGet(x).length ? ' 💭' : ''}</td><td><button class="x" data-act="deltx" data-id="${x.id}">✕</button></td></tr>`;
  }).join('');
  const inst = m.inst.map(x => `<tr class="${x.pago ? 'paid' : ''}"><td><input type="checkbox" data-f="pago" data-id="${x.id}" ${x.pago ? 'checked' : ''}></td><td class="n" data-e="inst:valor:${x.id}">${brl(x.valor)}</td><td data-e="inst:pag:${x.id}">${esc(x.pag)}</td><td data-e="inst:desc:${x.id}" title="${esc(cmGet(x).join('\n'))}">${esc(x.desc)}${cmGet(x).length ? ' 💭' : ''}</td><td><button class="x" data-act="delinst" data-id="${x.id}">✕</button></td></tr>`).join('');
  const aPagar = sum(m.inst.filter(x => !x.pago), x => x.valor);
  const pfm = pform ? `<div class="gs"><div class="row"><input id="pv" type="number" step="0.01" placeholder="Valor" style="width:110px"><select id="pt"><option value="cada">de cada parcela</option><option value="total">total (dividir)</option></select><select id="pg2">${popt}</select><input id="pn" type="number" min="1" max="72" placeholder="Parcelas" style="width:100px"></div>
    <div class="row"><input id="pd" placeholder="Descrição (ex.: Viagem)" style="flex:1;min-width:140px"><button class="b" data-act="addparc">Criar parcelas</button></div><small>Começa em ${MES[mi]} e segue pelos meses seguintes, sem limite de ano.</small></div>` : '';
  const pm = mi > 0 ? M(mi - 1) : YR > 2026 ? MY(YR - 1, 11) : null, ppl = pm ? pm.inst.filter(x => !m.tx.some(y => y.from === x.id)) : [];
  const spl = S.sim.itens.filter(x => x.on !== false && !m.tx.some(y => y.from === 'sim:' + x.id));
  const pk = (l, act, arr, f) => `<div class="gs">${arr.length ? `<div><button class="x" data-act="${act}"><b>Todas</b> (${arr.length})</button></div>` + arr.map(x => `<div><button class="x" data-act="${act}" data-id="${x.id}">+ ${f(x)}</button></div>`).join('') : `<small>${l}</small>`}</div>`;
  const ppanel = pk('Nenhuma parcela pendente do mês anterior.', 'pullprev', ppl, x => `${esc(x.desc)} · ${brl(x.valor)} · ${esc(x.pag)}`);
  const spanel = pk('Nada pendente na simulação (só itens marcados em "Usar").', 'pullsim', spl, x => `${esc(x.desc)} · ${brl(x.valor)}`);
  const gpl = pm ? pm.tx.filter(x => (!x.from || /^(tx|sim):/.test(x.from)) && Number(x.valor) > 0 && !m.tx.some(y => y.from === 'tx:' + x.id)) : [];
  const gpanel = pk('Nenhum gasto pendente do mês anterior.', 'pullgasto', gpl, x => `${esc(x.desc || '—')} · ${brl(x.valor)} · ${esc(cat(x.cat)?.name || '—')}`);
  return `<h1>${MES[mi]} ${YR}</h1>${bud.some(x => x.pc >= 80) ? `<div class="ban"><span>⚠ ${bud.filter(x => x.pc >= 80).map(x => `<b>${esc(x.k.name)}</b> ${x.pc >= 100 ? 'passou do limite' : 'está em ' + x.pc.toFixed(0) + '% do limite'} (${brl(x.sp)} de ${brl(x.k.limite)})`).join(' · ')}</span></div>` : ''}
  <div class="row top"><div class="row" style="margin:0">${rc}</div><div class="seg">${[['mensal', 'Mensal'], ['quinzenal', 'Quinzenal'], ['semanal', 'Semanal']].map(([k, l]) => `<button data-act="modo" data-m="${k}" class="${md === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
  <div class="grid">${kpi('Saldo inicial', c.saldo)}${kpi('Gastos do mês', c.g)}${kpi('Disponível', c.disp, sgn(c.disp))}${kpi('Reservado', c.sav)}${kpi('Parcelas a pagar mês seguinte', aPagar, 'warn')}</div>
  <div class="cols"><div><div class="card"><h2>Despesas do mês</h2>
  <div><button class="b sm" data-ui="txform" style="margin-right:6px">${txForm ? '✕ Cancelar' : '+ Adicionar despesa'}</button><button class="x" data-ui="pp">${ppick ? '✕ Fechar' : '+ Puxar parcelas mês anterior'}</button><button class="x" data-ui="ps">${spick ? '✕ Fechar' : '+ Puxar simulação'}</button><button class="x" data-ui="pg">${gpick ? '✕ Fechar' : '+ Puxar gasto do mês anterior'}</button></div>${ppick ? ppanel : ''}${spick ? spanel : ''}${gpick ? gpanel : ''}
  ${txForm ? `<div class="addf"><div class="row"><input id="nd" type="date" value="${todayStr()}"><input id="nv" type="number" step="0.01" placeholder="Valor" style="width:110px"><select id="np">${popt}</select><select id="nc">${copt}</select><input id="ni" placeholder="Descrição" style="flex:1;min-width:140px"><button class="b" data-act="addtx">Adicionar</button></div></div>` : ''}
  <div class="scroll"><table><tr><th>Data</th><th class="n">Valor</th><th>${fbtn('pag', 'Pagamento', fPag)}</th><th>${fbtn('cat', 'Categoria', fCat)}</th><th>Descrição</th><th></th></tr>${rows}</table></div>${fPag.length || fCat.length ? `<p style="margin:8px 0 0">Filtrado: <b>${brl(sum(srt, x => x.valor))}</b> em ${srt.length} lançamento(s)</p>` : ''}</div>
  <div class="fech-pc">${closeCard()}</div></div>
  <div><div class="card" style="margin-bottom:14px"><div class="gh"><h2>Por categoria${cmpOn ? ' · vs média' : ''}</h2><button class="ibtn ${cmpOn ? 'on' : ''}" data-ui="cmp" title="Comparar com a média dos outros meses">i</button></div>${cmpOn ? `<div class="cmpl">${cmpHtml}</div>` : `<div class="chart" style="height:290px"><canvas id="cm"></canvas></div>`}</div>
  ${budCard}<div class="card"><h2>Próximo mês · parcelas</h2>
  <div><button class="x" data-ui="pf">${pform ? '✕ Fechar' : '+ Adicionar parcelamento'}</button></div>${pfm}
  <div class="row"><input id="iv" type="number" step="0.01" placeholder="Valor" style="width:100px"><select id="ip">${popt}</select><input id="id" placeholder="Descrição" style="flex:1;min-width:100px"><button class="b" data-act="addinst">Adicionar</button></div>
  <div class="scroll"><table><tr><th>Pago</th><th class="n">Valor</th><th>Pagamento</th><th>Descrição</th><th></th></tr>${inst}</table></div></div></div></div>
  <div class="card" style="margin-top:14px"><h2>Gastos por dia</h2><div class="chart"><canvas id="cd"></canvas></div></div>`;
}

function cg() {
  const row = (l, f, cls = '', dot = '') => { const v = MES.map((_, i) => f(i)), nz = v.filter(x => x); return `<tr class="${cls}"><td>${dot}${esc(l)}</td>${v.map(x => `<td class="n">${x ? brl(x) : '–'}</td>`).join('')}<td class="n"><b>${brl(sum(v, x => x))}</b></td><td class="n" style="color:var(--mut)">${brl(nz.length ? sum(nz, x => x) / nz.length : 0)}</td></tr>`; };
  return `<h1>Controle Geral</h1><div class="card scroll vs"><table class="cgt"><tr><th>Resumo</th>${MES.map(m => `<th class="n">${m.slice(0, 3)}</th>`).join('')}<th class="n">Total</th><th class="n" title="Média dos meses com valor">Média/mês</th></tr>
  ${row('Salário', i => calc(i).saldo)}${row('Gastos', i => calc(i).g)}${row('Reserva', i => calc(i).sav)}${row('Disponível', i => calc(i).disp, 'sum')}
  <tr class="h"><td colspan="15"><span class="sl">GASTOS POR CATEGORIA</span></td></tr>
  ${S.cats.map(c => row(c.name, i => catMonth(c, i), '', `<span class="tag" style="background:${c.color};margin-right:8px">&nbsp;</span>`)).join('')}
  ${row('Total saídas', i => calc(i).tot, 'sum')}</table></div>`;
}

function res() {
  const r = S.res, ex = MES.map((_, i) => sum(r.extras.filter(e => e.y === YR && e.m === i), e => e.valor)), sav = MES.map((_, i) => calc(i).sav), tot = sum(sav, x => x) + sum(ex, x => x), sai = sum(r.saidas, x => x.valor);
  let a = (+r.inicial || 0) + carry(); const acc = sav.map((v, i) => (a += v + ex[i]));
  post = () => charts.push(new Chart($('#cr'), { type: 'line',
    data: { labels: MES.map(m => m.slice(0, 3)), datasets: [{ label: 'Reserva acumulada', data: acc, borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,.15)', fill: true, tension: .3 }] },
    options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => brl(c.parsed.y) } } }, scales: { y: { ticks: { callback: v => brl(v) } } } } }));
  const rows = r.saidas.map(x => `<tr><td>${x.date ? x.date.split('-').reverse().join('/') : ''}</td><td class="n">${brl(x.valor)}</td><td>${esc(x.desc)}</td><td><button class="x" data-act="delres" data-id="${x.id}">✕</button></td></tr>`).join('');
  const xr = r.extras.filter(e => e.y === YR).sort((p, q) => p.m - q.m).map(e => `<tr><td>${MES[e.m]}</td><td class="n">${brl(e.valor)}</td><td>${esc(e.desc)}</td><td><button class="x" data-act="delextra" data-id="${e.id}">✕</button></td></tr>`).join('');
  const extraCard = `<div class="card" style="margin-bottom:14px"><div class="sbh"><h2 class="hg" style="margin:0">Adição extra</h2><button class="b sm" data-ui="xform">${xForm ? '✕ Cancelar' : '+ Adicionar extra'}</button></div>${xForm ? `<div class="addf"><div class="row"><select id="xm">${MES.map((m, i) => `<option value="${i}" ${i === Math.max(0, ACTM()) ? 'selected' : ''}>${m}</option>`).join('')}</select><input id="xv" type="number" step="0.01" placeholder="Valor" style="width:100px"><input id="xn" placeholder="Descrição" style="flex:1;min-width:100px"><button class="b" data-act="addextra">Adicionar</button></div></div>` : ''}
  <div class="scroll"><table><tr><th>Mês</th><th class="n">Valor</th><th>Descrição</th><th></th></tr>${xr}</table></div></div>`;
  return `<h1>Reserva</h1><div class="grid">
  <div class="card kpi"><span>Saldo inicial (R$)</span><input type="number" step="0.01" data-f="rinicial" value="${r.inicial || ''}" style="width:100%;margin-top:6px;font-size:18px;font-weight:700"></div>
  ${kpi('Guardado em ' + YR, tot)}${kpi('Saídas da reserva', sai, 'neg')}${kpi('Total atual', (+r.inicial || 0) + carry() + tot - sai, 'pos')}</div>
  <div class="cols"><div class="card"><h2>Reserva acumulada · passe o mouse nos pontos</h2><div class="chart"><canvas id="cr"></canvas></div></div>
  <div>${extraCard}<div class="card"><div class="sbh"><h2 class="hr" style="margin:0">Saídas da reserva</h2><button class="b sm" data-ui="rform">${rForm ? '✕ Cancelar' : '+ Adicionar saída'}</button></div>${rForm ? `<div class="addf"><div class="row"><input id="rd" type="date"><input id="rv" type="number" step="0.01" placeholder="Valor" style="width:100px"><input id="rn" placeholder="Descrição" style="flex:1;min-width:100px"><button class="b" data-act="addres">Adicionar</button></div></div>` : ''}
  <div class="scroll"><table><tr><th>Data</th><th class="n">Valor</th><th>Descrição</th><th></th></tr>${rows}</table></div></div></div></div>`;
}

function sim() {
  const s = S.sim, prev = sum(s.itens.filter(x => x.on !== false), x => x.valor), sobra = (+s.entrada || 0) - prev;
  const rows = s.itens.map(x => `<tr><td><input type="checkbox" data-f="son" data-id="${x.id}" ${x.on !== false ? 'checked' : ''}></td><td class="w" data-e="sim:desc:${x.id}">${esc(x.desc)}</td><td class="n" data-e="sim:valor:${x.id}">${brl(x.valor)}</td><td><button class="x" data-act="delsim" data-id="${x.id}">✕</button></td></tr>`).join('');
  const pm = simMi ?? mi, [gy, gi] = (sgM || YR + ':' + pm).split(':').map(Number);
  const pick = (act, list, empty) => list.length ? `<div><button class="x" data-act="${act}"><b>Todas</b> (${list.length})</button></div>` + list.map(x => `<div><button class="x" data-act="${act}" data-id="${x.id}">+ ${esc(x.desc || cat(x.cat)?.name || 'Gasto')} · ${brl(x.valor)}</button></div>`).join('') : `<small>${empty}</small>`;
  const sppanel = `<div class="gs">${pick('simparc', M(pm).inst.filter(x => !s.itens.some(q => q.from === 'pc:' + x.id)), 'Nenhuma parcela disponível nesse mês.')}</div>`;
  const sgpanel = `<div class="gs"><div class="row"><label>Mês <select id="sgm" data-f="sgm">${YRS().flatMap(y => MES.map((n, i) => `<option value="${y}:${i}" ${y === gy && i === gi ? 'selected' : ''}>${n} ${y}</option>`)).join('')}</select></label></div>${pick('simgasto', (MO(gy)[gi]?.tx || []).filter(x => !cat(x.cat)?.saving && +x.valor > 0 && !s.itens.some(q => q.from === 'mx:' + x.id)), 'Nenhum gasto disponível nesse mês.')}</div>`;
  post = () => donut('#cs', [{ n: 'Gastos previstos', c: '#f43f5e', v: prev }, { n: 'Disponível', c: '#22c55e', v: Math.max(sobra, 0) }].filter(x => x.v > 0), 'pct');
  return `<div class="bar"><h1 style="margin:0">Simulação</h1><select class="mbtn" data-f="simmes">${MES.map((n, i) => `<option value="${i}" ${i === (simMi ?? mi) ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="grid">
  <div class="card kpi"><span>Entrada prevista [salário] (R$)</span><input type="number" step="0.01" data-f="sentrada" value="${s.entrada || ''}" style="width:100%;margin-top:6px;font-size:18px;font-weight:700"></div>
  ${kpi('Gastos previstos', prev)}${kpi('Sobra prevista', sobra, sgn(sobra))}</div>
  <div class="simg"><div class="card"><h2>Contas e gastos previstos</h2>
  <div class="row"><input id="sd" placeholder="Descrição" style="flex:1;min-width:160px"><input id="sv" type="number" step="0.01" placeholder="Valor" style="width:110px"><button class="b" data-act="addsim">Adicionar</button>
  <button class="x" data-ui="spq">${spq ? '✕ Fechar' : '+ Trazer parcelas de ' + MES[simMi ?? mi]}</button><button class="x" data-ui="sg">${sgpick ? '✕ Fechar' : '+ Puxar gastos do mês'}</button><button class="x" data-act="simclear">Limpar tudo</button></div>${spq ? sppanel : ''}${sgpick ? sgpanel : ''}
  <div class="scroll"><table class="simt"><tr><th>Usar</th><th>Descrição</th><th class="n">Valor</th><th></th></tr>${rows}</table></div></div>
  <div class="card"><h2>Gastos × Disponível${sobra < 0 ? ' · gastos acima da entrada' : ''}</h2><div class="chart" style="height:320px"><canvas id="cs"></canvas></div></div></div>`;
}

// ---------- anotações (janela independente: nada daqui alimenta outras telas) ----------
const SAFE_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'BR', 'DIV', 'P', 'SPAN', 'UL', 'OL', 'LI', 'H3', 'FONT']);
const cleanHtml = h => {
  const d = new DOMParser().parseFromString('<body>' + (h || '') + '</body>', 'text/html');
  const w = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) return;
    if (c.nodeType !== 1) { c.remove(); return; }
    if (!SAFE_TAGS.has(c.tagName)) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|LINK|META)$/.test(c.tagName)) c.remove(); else { w(c); c.replaceWith(...c.childNodes); } return; }
    [...c.attributes].forEach(a => {
      if (a.name === 'style') c.setAttribute('style', a.value.split(';').map(x => x.trim()).filter(x => /^(color|background-color|font-weight|font-style|text-decoration(-line)?|text-align)\s*:/i.test(x) && !/url\(|expression|javascript/i.test(x)).join(';'));
      else if (!(c.tagName === 'FONT' && a.name === 'color')) c.removeAttribute(a.name);
    });
    w(c);
  });
  w(d.body); return d.body.innerHTML;
};
let lastR = null;
function notesV() {
  const n = S.notes, ro = !!viewing;
  const sw = (cmd, c) => `<button type="button" class="sw" data-nt="${cmd}" data-v="${c}" style="background:${c}" title="${c}"></button>`;
  const TC = ['#ededed', '#22c55e', '#f43f5e', '#f59e0b', '#3b82f6', '#a855f7', '#8a8a8a'], HC = ['#fde047', '#86efac', '#f9a8d4', '#93c5fd', '#fdba74', '#d8b4fe'];
  const tb = ro ? '' : `<div class="ntb" id="ntb">
    <button type="button" data-nt="bold" title="Negrito"><b>B</b></button><button type="button" data-nt="italic" title="Itálico"><i>I</i></button><button type="button" data-nt="underline" title="Sublinhado"><u>U</u></button><button type="button" data-nt="strikeThrough" title="Tachado"><s>S</s></button>
    <span class="sep"></span><button type="button" data-nt="h3" title="Título">T</button><button type="button" data-nt="insertUnorderedList" title="Lista">•≡</button><button type="button" data-nt="insertOrderedList" title="Lista numerada">1≡</button>
    <span class="sep"></span><small>Texto</small>${TC.map(c => sw('foreColor', c)).join('')}<input type="color" data-ntc="foreColor" value="#22c55e" title="Cor personalizada do texto">
    <span class="sep"></span><small>Destaque</small>${HC.map(c => sw('hlp', c)).join('')}<input type="color" data-ntc="hiliteColor" value="#fde047" title="Cor personalizada do fundo"><button type="button" data-nt="hl" data-v="transparent" title="Remover destaque">⊘</button>
    <span class="sep"></span><button type="button" data-nt="removeFormat" title="Limpar formatação">Tx</button></div>`;
  post = () => {
    const ed = $('#ned'); if (!ed) return;
    ed.innerHTML = cleanHtml(n.html);
    if (ro) return;
    const D = document, sv = () => { n.html = cleanHtml(ed.innerHTML); save(); };
    const ex = (c, v) => {
      ed.focus(); D.execCommand('styleWithCSS', false, true);
      const hl = (col) => D.execCommand('hiliteColor', false, col) || D.execCommand('backColor', false, col);
      if (c === 'hl') hl(v); else if (c === 'hlp') { hl(v); D.execCommand('foreColor', false, '#0a0a0a'); }
      else if (c === 'hiliteColor') hl(v);
      else if (c === 'h3') D.execCommand('formatBlock', false, String(D.queryCommandValue('formatBlock')).toLowerCase() === 'h3' ? 'div' : 'h3');
      else D.execCommand(c, false, v);
      sv();
    };
    let t; ed.oninput = () => { clearTimeout(t); t = setTimeout(sv, 500); }; ed.onblur = () => { clearTimeout(t); sv(); };
    ed.onpaste = e => { e.preventDefault(); D.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); };
    $('#ntb').onmousedown = e => { const b = e.target.closest('button[data-nt]'); if (b) { e.preventDefault(); ex(b.dataset.nt, b.dataset.v); } };
    $('#ntb').oninput = e => { const i = e.target.closest('input[data-ntc]'); if (!i) return; if (lastR) { const s = getSelection(); s.removeAllRanges(); s.addRange(lastR); } ex(i.dataset.ntc, i.value); };
    if (!window.__ntsel) { window.__ntsel = 1; D.addEventListener('selectionchange', () => { const e = $('#ned'), s = getSelection(); if (e && s.rangeCount && e.contains(s.anchorNode)) lastR = s.getRangeAt(0).cloneRange(); }); }
  };
  return `<h1>Anotações</h1><div class="card"><h2>Notas gerais</h2>${tb}<div id="ned" class="ned" contenteditable="${ro ? 'false' : 'true'}" data-ph="Escreva aqui suas anotações, metas e lembretes..."></div></div>`;
}

// ---------- assinaturas e benefícios ----------
function subCands() {
  const map = {};
  YRS().map(y => [MO(y), y]).forEach(([ms, y]) => Object.entries(ms).forEach(([i, m]) => (m.tx || []).forEach(x => {
    const k = nz(x.desc).trim();
    if (!k || /\d+\s*\/\s*\d+/.test(k) || (x.from && !/^(tx|sim|sub):/.test(x.from)) || cat(x.cat)?.saving || !(+x.valor > 0)) return;
    const c = (map[k] ??= { desc: x.desc, ms: new Set(), vals: [], cat: x.cat, pag: x.pag, dia: '' });
    c.ms.add(y + '-' + i); c.vals.push(+x.valor); c.cat = x.cat; c.pag = x.pag; if (x.date) c.dia = +x.date.slice(8, 10);
  })));
  const have = new Set(S.subs.map(x => nz(x.nome).trim()));
  return Object.entries(map).filter(([k, c]) => !have.has(k) && c.ms.size >= 3 && Math.max(...c.vals) <= Math.min(...c.vals) * 1.25)
    .map(([k, c]) => ({ ...c, n: c.ms.size, valor: c.vals.slice().sort((a, b) => a - b)[Math.floor(c.vals.length / 2)] })).sort((a, b) => b.n - a.n).slice(0, 6);
}
function lancSub(x, sm) {
  const m = M(sm), date = `${YR}-${p2(sm + 1)}-${p2(Math.min(+x.dia || 1, dim(YR, sm + 1)))}`;
  if (m.tx.some(y => y.from === 'sub:' + x.id)) return false;
  m.tx.push({ id: uid(), date, valor: +x.valor, pag: x.pag || (S.pags.find(p => nz(p) === 'pix') || S.pags[0]), cat: x.cat || (S.cats.find(c => nz(c.name) === 'contas') || S.cats.find(c => nz(c.name) === 'outros') || S.cats.find(c => !c.saving))?.id, desc: x.nome, from: 'sub:' + x.id });
  return true;
}
const SUBP = [
  { n: 'Netflix · Premium', v: 71.9, i: '🎬', c: '#e50914', h: 'lazer' }, { n: 'Prime Video', v: 19.9, i: '📦', c: '#00a8e1', h: 'lazer' },
  { n: 'Max · com anúncios', v: 29.9, i: '🎞️', c: '#7c3aed', h: 'lazer' }, { n: 'Max · Premium', v: 55.9, i: '🎞️', c: '#7c3aed', h: 'lazer' },
  { n: 'Globoplay', v: 22.9, i: '📺', c: '#f97316', h: 'lazer' }, { n: 'Apple TV+', v: 29.9, i: '🍎', c: '#9ca3af', h: 'lazer' },
  { n: 'Paramount+', v: 18.9, i: '⛰️', c: '#2563eb', h: 'lazer' }, { n: 'YouTube Premium', v: 23.9, i: '▶️', c: '#ff0000', h: 'lazer' }, { n: 'Spotify', v: 23.9, i: '🎧', c: '#1db954', h: 'lazer' },
  { n: 'Netflix · outro plano', v: '', i: '🎬', c: '#e50914', h: 'lazer' }, { n: 'Disney+', v: '', i: '✨', c: '#113ccf', h: 'lazer' }, { n: 'Apple Music', v: '', i: '🎵', c: '#fa243c', h: 'lazer' },
  { n: 'Deezer', v: '', i: '🎶', c: '#a238ff', h: 'lazer' }, { n: 'Amazon Prime', v: '', i: '📦', c: '#00a8e1', h: 'lazer' }, { n: 'iCloud+', v: '', i: '☁️', c: '#3b82f6', h: 'contas' },
  { n: 'Google One', v: '', i: '☁️', c: '#4285f4', h: 'contas' }, { n: 'Microsoft 365', v: '', i: '💼', c: '#0078d4', h: 'contas' }, { n: 'ChatGPT', v: '', i: '🤖', c: '#10a37f', h: 'outros' },
  { n: 'Canva', v: '', i: '🎨', c: '#00c4cc', h: 'outros' }, { n: 'Duolingo', v: '', i: '🦉', c: '#58cc02', h: 'outros' }, { n: 'Academia', v: '', i: '🏋️', c: '#f43f5e', h: 'lazer' }];
const BENP = ['Vale alimentação (VA)', 'Vale refeição (VR)', 'Vale transporte (VT)', 'Auxílio home office', 'Bolsa / auxílio', 'Plano de saúde', 'PLR / bônus'];
const MON3 = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const subLook = nome => SUBP.find(p => nz(nome).startsWith(nz(p.n.split(' · ')[0]))) || { i: '🔁', c: '#' + (['6366f1', '14b8a6', 'f59e0b', 'ec4899', '06b6d4'][(nome || '').length % 5]) };
const benIcon = nome => { const k = nz(nome); return /aliment/.test(k) ? '🍽️' : /refei/.test(k) ? '🥗' : /transp/.test(k) ? '🚌' : /home|office/.test(k) ? '🏠' : /bolsa|auxilio/.test(k) ? '🎓' : /saude/.test(k) ? '🩺' : '💰'; };
const catByHint = h => (S.cats.find(c => nz(c.name).startsWith(h)) || S.cats.find(c => nz(c.name) === 'outros'))?.id || '';
function subsV() {
  const ac = Math.max(0, ACTM()), sm = subM ?? ac, L = S.subs, act = L.filter(x => x.ativo !== false);
  const subs = act.filter(x => x.tipo !== 'ben'), bens = act.filter(x => x.tipo === 'ben'), tS = sum(subs, x => x.valor), tB = sum(bens, x => x.valor), sal = calc(ac).saldo;
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const nextD = x => { const d = +x.dia; if (!(d >= 1 && d <= 31)) return null; const mk = (y, mo) => new Date(y, mo, Math.min(d, dim(y, mo + 1))); let n = mk(t0.getFullYear(), t0.getMonth()); if (n < t0) n = mk(t0.getFullYear(), t0.getMonth() + 1); return n; };
  const fmt = n => `${p2(n.getDate())}/${p2(n.getMonth() + 1)}`, dias = n => Math.round((n - t0) / 864e5), em = n => dias(n) === 0 ? 'hoje' : dias(n) === 1 ? 'amanhã' : 'em ' + dias(n) + ' dias';
  const nx = arr => arr.map(x => ({ x, n: nextD(x) })).filter(r => r.n).sort((a, b) => a.n - b.n);
  const proxS = nx(subs)[0], proxB = nx(bens)[0];
  const copt = v => `<option value="">—</option>` + S.cats.map(c => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const popt = v => `<option value="">—</option>` + S.pags.map(p => `<option ${p === v ? 'selected' : ''}>${esc(p)}</option>`).join('');
  const kp = (l, v, extra = '', cls = '', full = '') => `<div class="card kpi ${full}"><span>${l}</span><b class="${cls}">${v}</b>${extra ? `<small style="color:var(--mut)">${extra}</small>` : ''}</div>`;
  const top = `<div class="sbtop"><div class="sbg"><h2 class="hg">Benefícios</h2><div class="g2">
    ${kp('Recebo por mês', brl(tB), 'VA, VR e outros', 'pos')}${kp('Benefícios ativos', String(bens.length), bens.length === 1 ? 'benefício' : 'benefícios')}
    ${kp('Próximo recebimento', proxB ? `${fmt(proxB.n)} · ${esc(proxB.x.nome)}` : '—', proxB ? `${brl(proxB.x.valor)} · ${em(proxB.n)}` : 'defina o dia de recebimento', '', 'full')}</div></div><div class="dv"></div>
    <div class="sbg"><h2 class="hs">Assinaturas</h2><div class="g2">
    ${kp('Gasto por mês', brl(tS), sal > 0 ? (tS / sal * 100).toFixed(0) + '% do salário de ' + MES[ac] : subs.length + ' ativa' + (subs.length === 1 ? '' : 's'))}${kp('Gasto por ano', brl(tS * 12), subs.length + ' ativa' + (subs.length === 1 ? '' : 's'))}
    ${kp('Próxima cobrança', proxS ? `${fmt(proxS.n)} · ${esc(proxS.x.nome)}` : '—', proxS ? `${brl(proxS.x.valor)} · ${em(proxS.n)}` : 'defina o dia de cobrança', '', 'full')}</div></div></div>`;

  // ---- benefícios ----
  const bl = L.filter(x => x.tipo === 'ben').map(x => ({ x, n: nextD(x) })).sort((p, q) => (p.x.ativo === false) - (q.x.ativo === false) || (p.n ? p.n : 9e15) - (q.n ? q.n : 9e15));
  const benCol = nome => { const k = nz(nome); return /aliment/.test(k) ? '#22c55e' : /refei/.test(k) ? '#f59e0b' : /transp/.test(k) ? '#3b82f6' : /home|office/.test(k) ? '#a855f7' : /bolsa|auxilio/.test(k) ? '#14b8a6' : /saude/.test(k) ? '#ef4444' : /plr|bonus/.test(k) ? '#eab308' : '#22c55e'; };
  const bcards = bl.map(({ x, n }) => {
    const d = n ? dias(n) : null, soon = x.ativo !== false && d !== null && d <= 7, c = benCol(x.nome);
    const chip = x.ativo === false ? 'PAUSADO' : d === null ? 'SEM DATA' : d === 0 ? 'HOJE' : d <= 7 ? `EM ${d} DIA${d > 1 ? 'S' : ''}` : `${n.getDate()} DE ${MON3[n.getMonth()]}`;
    return `<button class="sbcard ${subEdit === x.id ? 'sel' : ''} ${x.ativo === false ? 'off' : ''}" data-ui="sbe" data-id="${x.id}"><span class="sbi" style="background:${c}22;border-color:${c}66">${benIcon(x.nome)}</span><small>${esc(x.nome)}</small><b>${x.valor ? brl(x.valor) : 'Sem valor'}</b><u class="${soon ? 'soon' : ''}">${chip}</u></button>`;
  }).join('');
  const dueB = nx(bens).filter(r => dias(r.n) <= 7);
  const bmsg = !bens.length ? 'Toque em "+ Adicionar benefício" para acompanhar os recebimentos.'
    : dueB.length ? `Seu benefício ${esc(dueB[0].x.nome)} será recebido ${em(dueB[0].n)}${dueB.length > 1 ? `. Mais ${dueB.length - 1} ${dueB.length > 2 ? 'caem' : 'cai'} nos próximos 7 dias` : ''}.`
    : proxB ? `Nenhum recebimento nos próximos 7 dias. O próximo é ${esc(proxB.x.nome)}, ${em(proxB.n)} (${fmt(proxB.n)}).` : 'Informe o dia de recebimento de cada benefício para ver os avisos.';
  const edB = subEdit && L.find(q => q.id === subEdit && q.tipo === 'ben'), idb = edB ? `data-id="${edB.id}"` : '';
  const editB = edB ? `<div class="card sbed"><div class="row"><b>${benIcon(edB.nome)} ${esc(edB.nome)}</b><span style="flex:1"></span><button class="x" data-ui="sbe" data-id="${edB.id}">Fechar ✕</button></div>
    <div class="row"><label>Nome <input data-f="sbn" ${idb} value="${esc(edB.nome)}"></label><label>Valor <input type="number" step="0.01" data-f="sbv" ${idb} value="${edB.valor || ''}" style="width:100px"></label><label>Dia <input type="number" min="1" max="31" data-f="sbd" ${idb} value="${edB.dia || ''}" style="width:70px"></label><label class="chk"><input type="checkbox" data-f="sba" ${idb} ${edB.ativo !== false ? 'checked' : ''}> Ativo</label></div>
    <div class="row"><button class="x" data-act="delsub" ${idb}>🗑 Remover</button></div></div>` : '';
  const benSec = `<div class="card sec"><div class="sbh"><span>💰 Seus benefícios</span><span class="hr2"><span class="cnt">${bens.length} ativo${bens.length === 1 ? '' : 's'}</span><button class="b sm" data-ui="bform">${benForm ? '✕ Cancelar' : '+ Adicionar benefício'}</button></span></div>
  ${benForm ? `<div class="addf"><div class="row"><select id="bfpre" data-f="bfpre"><option value="">Escolha um benefício…</option>${BENP.map(n => `<option>${n}</option>`).join('')}<option value="__outro">Outro (digitar)</option></select>
  <input id="bfn" placeholder="Nome do benefício" style="flex:1;min-width:150px"><input id="bfv" type="number" step="0.01" placeholder="Valor" style="width:100px"><input id="bfd" type="number" min="1" max="31" placeholder="Dia" style="width:70px"><button class="b" data-act="addben">Adicionar</button></div></div>` : ''}
  ${bcards ? `<div class="sbcar">${bcards}</div>` : ''}
  <div class="sbmsg"><span>✨</span><p>${bmsg}</p></div>${editB}
  <small style="color:var(--mut)">Benefícios são só para controle: não entram no saldo do mês.</small></div>`;

  // ---- assinaturas (estilo Pierre) ----
  const sl = L.filter(x => x.tipo !== 'ben').map(x => ({ x, n: nextD(x) })).sort((a, b) => (a.x.ativo === false) - (b.x.ativo === false) || (a.n ? a.n : 9e15) - (b.n ? b.n : 9e15));
  const cards = sl.map(({ x, n }) => { const lk = subLook(x.nome), d = n ? dias(n) : null, soon = x.ativo !== false && d !== null && d <= 7;
    const chip = x.ativo === false ? 'PAUSADA' : d === null ? 'SEM DATA' : d === 0 ? 'HOJE' : d <= 7 ? `EM ${d} DIA${d > 1 ? 'S' : ''}` : `${n.getDate()} DE ${MON3[n.getMonth()]}`;
    return `<button class="sbcard ${subEdit === x.id ? 'sel' : ''} ${x.ativo === false ? 'off' : ''}" data-ui="sbe" data-id="${x.id}"><span class="sbi" style="background:${lk.c}22;border-color:${lk.c}66">${lk.i}</span><small>${esc(x.nome)}</small><b>${x.valor ? brl(x.valor) : 'Sem valor'}</b><u class="${soon ? 'soon' : ''}">${chip}</u></button>`; }).join('');
  const due = nx(subs).filter(r => dias(r.n) <= 7);
  const msg = !subs.length ? 'Toque em "+ Adicionar assinatura" para acompanhar as cobranças.'
    : due.length ? `Sua assinatura de ${esc(due[0].x.nome.split(' · ')[0])} será paga ${em(due[0].n)}.${due[0].x.pag ? ' Forma de pagamento: ' + esc(due[0].x.pag) + '.' : ''}${due.length > 1 ? ` Mais ${due.length - 1} ${due.length > 2 ? 'vencem' : 'vence'} nos próximos 7 dias.` : ''} Tudo certo.`
    : proxS ? `Nenhuma cobrança nos próximos 7 dias. A próxima é ${esc(proxS.x.nome)}, ${em(proxS.n)} (${fmt(proxS.n)}).` : 'Informe o dia de cobrança de cada assinatura para ver os avisos.';
  const ed = subEdit && L.find(q => q.id === subEdit && q.tipo !== 'ben'), id = ed ? `data-id="${ed.id}"` : '';
  const edit = ed ? `<div class="card sbed"><div class="row"><b>${subLook(ed.nome).i} ${esc(ed.nome)}</b><span style="flex:1"></span><button class="x" data-ui="sbe" data-id="${ed.id}">Fechar ✕</button></div>
    <div class="row"><label>Nome <input data-f="sbn" ${id} value="${esc(ed.nome)}"></label><label>Valor <input type="number" step="0.01" data-f="sbv" ${id} value="${ed.valor || ''}" style="width:100px"></label><label>Dia <input type="number" min="1" max="31" data-f="sbd" ${id} value="${ed.dia || ''}" style="width:70px"></label>
    <label>Categoria <select data-f="sbc" ${id}>${copt(ed.cat)}</select></label><label>Pagamento <select data-f="sbp" ${id}>${popt(ed.pag)}</select></label><label class="chk"><input type="checkbox" data-f="sba" ${id} ${ed.ativo !== false ? 'checked' : ''}> Ativa</label></div>
    <div class="row"><button class="b" data-act="sublanc" ${id}>Lançar em ${MES[sm]}</button><button class="x" data-act="delsub" ${id}>🗑 Remover</button></div></div>` : '';
  const grp = (t, ar) => `<optgroup label="${t}">${ar.map(p => `<option value="${p.n}">${p.n}${p.v ? ' · ref. R$ ' + p.v.toFixed(2).replace('.', ',') : ''}</option>`).join('')}</optgroup>`;
  const subAddForm = `<div class="addf"><div class="row"><select id="sbpre" data-f="sbpre"><option value="">Escolha na lista…</option>${grp('Com valor de referência', SUBP.filter(p => p.v))}${grp('Informe o valor do seu plano', SUBP.filter(p => !p.v))}<option value="__outro">Outra (digitar)</option></select>
  <input id="sbn" placeholder="Nome" style="flex:1;min-width:140px"><input id="sbv" type="number" step="0.01" placeholder="Valor" style="width:100px"><input id="sbd" type="number" min="1" max="31" placeholder="Dia" style="width:70px"><select id="sbc">${copt('')}</select><select id="sbp">${popt('')}</select><button class="b" data-act="addsub">Adicionar</button></div>
  <small style="color:var(--mut)">Valores de referência (plano de entrada, de matérias de 2025/2026): os preços mudam, confirme o do seu plano antes de salvar.</small></div>`;
  const subSec = `<div class="card sec"><div class="sbh"><span>🔁 Suas assinaturas</span><span class="hr2"><span class="cnt">${subs.length} assinatura${subs.length === 1 ? '' : 's'}</span><button class="b sm" data-ui="sform">${subForm ? '✕ Cancelar' : '+ Adicionar assinatura'}</button></span></div>
  ${subForm ? subAddForm : ''}
  ${cards ? `<div class="sbcar">${cards}</div>` : ''}
  <div class="sbmsg"><span>✨</span><p>${msg}</p></div>${edit}
  <div class="row" style="margin-top:14px"><b>Lançar no mês</b><select data-f="subm">${MES.map((n, i) => `<option value="${i}" ${i === sm ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="b" data-act="sublancall">Lançar todas as assinaturas ativas</button></div>
  <small style="color:var(--mut)">Cada assinatura entra como despesa na data de cobrança desse mês e não duplica o que já foi lançado.</small>
  </div>`;

  // ---- detecção (separada, no fim) ----
  const cand = subCands(), cl = cand.map((c, i) => `<div class="sug"><span><b>${esc(c.desc)}</b> · ~${brl(c.valor)} · ${c.n} meses${c.dia ? ' · dia ' + c.dia : ''}</span><button class="b" data-act="subsug" data-id="${i}">Adicionar</button></div>`).join('');
  const det = `<div class="card sbdet"><div class="row" style="margin:0"><h2 style="margin:0">🔎 Detecção automática</h2><span style="flex:1"></span>${cand.length ? `<button class="x" data-ui="sug">${sugOpen ? 'Ocultar' : 'Ver ' + cand.length + ' sugest' + (cand.length > 1 ? 'ões' : 'ão')}</button>` : ''}</div>
  <small style="color:var(--mut)">${cand.length ? 'Gastos que se repetem em 3 meses ou mais com valor parecido. Parcelamentos ficam de fora.' : 'Nenhuma sugestão no momento.'}</small>${sugOpen && cand.length ? cl : ''}</div>`;
  return `<h1>Assinaturas e benefícios</h1>${top}${benSec}${subSec}${det}`;
}

const csel = () => Math.max(0, Math.min(cardSel, S.cards.length - 1));
function catsV() {
  const prow = S.pags.map((p, i) => `<tr><td><input data-f="pname" data-id="${i}" value="${esc(p)}"></td><td><button class="x" data-act="delpag" data-id="${i}">✕</button></td></tr>`).join('');
  const rows = S.cats.map(c => `<tr><td><input type="color" data-f="ccolor" data-id="${c.id}" value="${/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#94a3b8'}"></td><td><input data-f="cname" data-id="${c.id}" value="${esc(c.name)}"></td>
  <td class="n"><input type="number" step="0.01" min="0" data-f="climite" data-id="${c.id}" value="${c.limite ?? ''}" placeholder="sem limite" style="width:110px"></td><td><label title="Não conta como gasto"><input type="checkbox" data-f="csave" data-id="${c.id}" ${c.saving ? 'checked' : ''}> É reserva</label></td><td><span class="tag" id="pv_${c.id}" style="background:${c.color}">${esc(c.name)}</span></td><td><button class="x" data-act="delcat" data-id="${c.id}">✕</button></td></tr>`).join('');
  return `<h1>Categorias</h1><div class="catg"><div class="card"><button class="b sm tgb" data-ui="catf">${catForm ? '✕ Cancelar' : '+ Nova categoria'}</button><div class="addm ${catForm ? 'open' : ''}"><div class="row"><input type="color" id="ncc" value="#22c55e"><input id="ncn" placeholder="Nova categoria"><button class="b" data-act="addcat">Adicionar</button></div></div>
  <div class="scroll"><table class="ct"><tr><th>Cor</th><th>Nome</th><th class="n">Limite mensal (R$)</th><th>Tipo</th><th>Como aparece no Mês</th><th></th></tr>${rows}</table></div></div>
  <div class="card"><h2>Formas de pagamento</h2><button class="b sm tgb" data-ui="pagf">${pagForm ? '✕ Cancelar' : '+ Nova forma de pagamento'}</button><div class="addm ${pagForm ? 'open' : ''}"><div class="row"><input id="npg" placeholder="Nova forma de pagamento"><button class="b" data-act="addpag">Adicionar</button></div></div><div class="scroll"><table class="ct"><tr><th>Nome</th><th></th></tr>${prow}</table></div></div>
  <div class="card"><h2>Cartões (parcelamentos)</h2>
  <div class="row"><select data-f="cardsel" style="flex:1;min-width:150px">${S.cards.map((c, i) => `<option value="${i}" ${i === csel() ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
  ${S.cards.length ? `<div class="row"><input type="color" data-f="cdcolor" data-id="${csel()}" value="${/^#[0-9a-f]{6}$/i.test(S.cards[csel()].color) ? S.cards[csel()].color : '#94a3b8'}"><input data-f="cdname" data-id="${csel()}" value="${esc(S.cards[csel()].name)}" style="flex:1;min-width:120px"><button class="x" data-act="delcard" data-id="${csel()}" title="Remover cartão">✕ Remover</button></div><div class="row"><label>Fecha dia <input type="number" min="1" max="31" data-f="cdfech" data-id="${csel()}" value="${S.cards[csel()].fech || ''}" style="width:80px"></label><label>Vence dia <input type="number" min="1" max="31" data-f="cdvenc" data-id="${csel()}" value="${S.cards[csel()].venc || ''}" style="width:80px"></label></div><small style="color:var(--mut)">Com o dia de vencimento, a fatura das parcelas desse cartão aparece no Calendário e nos Próximos 7 dias. Os cartões são atribuídos em Parcelamentos.</small>` : '<small style="color:var(--mut)">Nenhum cartão cadastrado.</small>'}
  <h2 class="ncdh">Novo cartão</h2><button class="b sm tgb" data-ui="cardf">${cardForm ? '✕ Cancelar' : '+ Novo cartão'}</button><div class="addm ${cardForm ? 'open' : ''}"><div class="row"><input type="color" id="ncdc" value="#8a05be"><input id="ncd" placeholder="Nome do novo cartão" style="flex:1;min-width:120px"><button class="b" data-act="addcard">Adicionar</button></div></div></div></div>`;
}

function loginV() {
  return `<div class="login card"><div class="lg">💰</div><h1>Oliveira <b>Finance</b> App</h1><p>Entre para acessar o controle financeiro da família.</p>
  <input id="nm" placeholder="Seu nome (só para criar conta)" autocomplete="name"><input id="em" type="email" placeholder="E-mail" autocomplete="username"><input id="pw" type="password" placeholder="Senha (mín. 6 caracteres)" autocomplete="current-password">
  <button class="b" data-act="login">Entrar</button><button class="x" data-act="signup">Criar conta com e-mail</button></div>`;
}

const dref = (uid, id) => fb.doc(fb.db, 'users', uid, 'app', id);
const load = (d, id) => { const x = fix(d); x.cats ??= DEF().cats; x.nome ??= id === 'state' ? 'Base 1' : 'Base 2'; return x; };
function userBox() {
  $('#user').innerHTML = `<div class="uc"><span class="av">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc((uname(user)[0] || '?').toUpperCase())}</span><span class="ui"><b>${esc(uname(user))}</b><small>${esc(user.email)}</small></span><button class="x" id="ed" title="Editar meu nome">✎</button></div><button class="b out" id="out">Sair</button>`;
  $('#out').onclick = logout;
  $('#ed').onclick = () => { const n = (prompt('Seu nome:', uname(user)) || '').trim(); if (n) fb.au.updateProfile(user, { displayName: n }).then(() => { userBox(); render(); }).catch(e => alert(ERR(e))); };
}
async function flush() { if (timer) { clearTimeout(timer); timer = null; await cloud().catch(() => {}); } }
async function openOwn(id) {
  if (viewing) { S = mine; viewing = null; mine = null; }
  if (id !== curId) { await Promise.race([flush(), wait(4000)]); document.getElementById('undo')?.remove(); curId = id; S = fix(DEF()); S.nome = bnames[id] || ''; listen(id); }
  view = 'home'; YR = gAct().y; mi = Math.max(0, ACTM()); render();
}
async function openShared(x) {
  if (!viewing) await Promise.race([flush(), wait(4000)]);
  try { const r = await fb.getDoc(dref(x.uid, x.bid)); if (!r.exists()) return alert('Esta base está vazia.'); if (!viewing) mine = S; S = load(r.data(), x.bid); viewing = x; view = 'home'; YR = gAct().y; mi = Math.max(0, ACTM()); }
  catch (er) { alert('Sem permissão para abrir esta base: ' + (er.code || er.message)); }
  render();
}
async function loadShared() {
  shared = [];
  try {
    const q = await fb.getDocs(fb.collection(fb.db, 'shared', (user.email || '').toLowerCase(), 'from'));
    q.docs.forEach(d => { const v = d.data(); Object.entries(v.bases ?? { state: 'Base 1' }).forEach(([bid, label]) => shared.push({ uid: d.id, bid, label, email: v.ownerEmail, owner: v.ownerName || v.ownerEmail })); });
  } catch (e) { shared = null; }
}
async function bmenu(btn) {
  const m = $('#bmenu'); if (!m.hidden) { m.hidden = true; return; } if (!(fb && user)) return;
  for (const id of ['state', 'state2']) if (!(id in bnames)) { const d = id === 'state' ? 'Base 1' : 'Base 2'; try { const r = await fb.getDoc(dref(user.uid, id)); bnames[id] = (r.exists() && r.data().nome) || d; } catch (e) { bnames[id] = d; } }
  await loadShared();
  const own = ['state', 'state2'].map(id => `<div class="bi ${!viewing && curId === id ? 'on' : ''}"><button data-own="${id}">${esc(bnames[id])}</button><button class="x" data-ren="${id}" title="Renomear">✎</button></div>`).join('');
  const sh = shared === null ? '<small>Não foi possível carregar.</small>' : shared.length ? shared.map((x, i) => `<div class="bi ${viewing && viewing.uid === x.uid && viewing.bid === x.bid ? 'on' : ''}"><button data-sh="${i}">${esc(x.label)} <small>· ${esc(x.owner)}</small></button></div>`).join('') : '<small>Nada compartilhado com você.</small>';
  m.innerHTML = `<div class="seg">${YRS().map(y => `<button data-yr="${y}" class="${YR === y ? 'on' : ''}">${y}</button>`).join('')}</div><h2>Minhas bases</h2>${own}<h2>Compartilhadas comigo</h2>${sh}`;
  const r = btn.getBoundingClientRect(); m.style.top = r.bottom + 6 + 'px'; m.style.left = Math.max(8, Math.min(r.left, innerWidth - 300)) + 'px'; m.hidden = false;
}
const ban = () => `<div class="ban"><span>👁 Você está vendo <b>${esc(viewing.label)}</b> de ${esc(viewing.owner)} · somente leitura</span><button class="b" data-act="backmine">Voltar para minha base</button></div>`;
function shareV() {
  if (!(fb && user)) return '<h1>Compartilhar</h1><div class="card">Disponível apenas com login na nuvem.</div>' + bkCard();
  const mineL = S.shareEmails.map((e, i) => `<tr><td>${esc(e)}</td><td>${esc(S.shareLabels[e] || '')}</td><td><button class="x" data-act="delshare" data-id="${i}">✕</button></td></tr>`).join('');
  const sh = shared === null ? '<p style="color:var(--red)">Não foi possível carregar. Verifique se seu e-mail está verificado.</p>'
    : shared.length ? `<div class="scroll"><table><tr><th>Base</th><th>Compartilhada por</th><th></th></tr>${shared.map((x, i) => `<tr><td>${esc(x.label)}</td><td>${esc(x.owner)}</td><td class="n"><button class="b" data-act="openshare" data-i="${i}">Abrir</button></td></tr>`).join('')}</table></div>` : '<p style="color:var(--mut)">Ninguém compartilhou uma base com você ainda.</p>';
  return `<h1>Compartilhar</h1>
  ${user.emailVerified ? '' : `<div class="card" style="margin-bottom:14px"><h2>Verifique seu e-mail</h2><p>Para ver bases compartilhadas com você, seu e-mail precisa estar verificado.</p><div class="row"><button class="b" data-act="verify">Enviar e-mail de verificação</button><button class="x" data-act="verified">Já verifiquei</button></div></div>`}
  <div class="card" style="margin-bottom:14px"><h2>Base atual: ${esc(S.nome || '')} · quem pode ver (somente leitura)</h2><div class="row"><input id="shr" type="email" placeholder="E-mail da pessoa" style="flex:1;min-width:170px"><input id="shl" placeholder="Nome que ela verá (ex.: Dados 1)" style="flex:1;min-width:170px"><button class="b" data-act="addshare">Compartilhar</button></div>
  <div class="scroll"><table>${mineL}</table></div></div>
  <div class="card"><h2>Bases compartilhadas comigo</h2>${sh}</div>${bkCard()}`;
}

function parcV() {
  const re = /^\s*(\d+)\s*\/\s*(\d+)\s*-\s*(.+?)\s*$/, G = new Map(), N = YRS().length * 12, tot = Array(N).fill(0), mo = (y, i) => MO(y)[i];
  YRS().forEach((y, yi) => MES.forEach((_, i) => (mo(y, i)?.inst || []).forEach(x => {
    const m = re.exec(x.desc || ''); if (!m) return;
    const k = +m[1], n = +m[2], idx = yi * 12 + i + 1, key = x.g || m[3].toLowerCase() + '|' + n, g = G.get(key) || { key, desc: m[3], n, start: 1e9, at: {} };
    g.start = Math.min(g.start, idx - (k - 1)); g.at[idx] = x; if (idx < N) tot[idx] += +x.valor || 0; G.set(key, g);
  })));
  const rows = [...G.values()].filter(g => g.start + g.n - 1 >= 0 && g.start < N).sort((a, b) => a.start - b.start || a.desc.localeCompare(b.desc));
  const cur = curIdx();
  const PAL = ['#b0486a', '#1f9d6b', '#8e4fb0', '#2f7fd0', '#e08a1e', '#d1495b', '#3aa6a6'];
  const lbl = i => i < 0 ? 'antes de 2026' : i >= N ? 'depois' : MES[i % 12].slice(0, 3) + '/' + (2026 + Math.floor(i / 12));
  const cells = f => Array.from({ length: N }, (_, c) => `<div class="${c === cur ? 'cur' : ''}">${f(c)}</div>`).join('');
  const body = rows.map((g, r) => {
    const end = g.start + g.n - 1, a = Math.max(g.start, 0), b = Math.min(end, N - 1);
    const segs = Array.from({ length: b - a + 1 }, (_, j) => { const idx = a + j, it = g.at[idx], k = idx - g.start + 1; return `<span class="${it?.pago ? 'pg' : ''}" title="${esc(g.desc)} · parcela ${k}/${g.n}${it ? ' · ' + brl(it.valor) : ''}">${it?.pago ? '✓ ' : ''}${k}/${g.n}</span>`; }).join('');
    return `<div class="gr" style="--r:${r + 3}"><div class="gl"><b>${esc(g.desc)}</b><small>${g.n}x · ${lbl(g.start)} → ${lbl(end)}</small></div><div class="gln">${cells(() => '')}</div><div class="gbar" style="grid-column:${a + 2} / span ${b - a + 1};background:${PAL[r % PAL.length]}">${segs}</div></div>`;
  }).join('');
  const lastV = g => { const ks = Object.keys(g.at).map(Number).sort((p, q) => p - q); return +g.at[ks[ks.length - 1]].valor || 0; };
  const info = rows.filter(g => g.start + g.n - 1 >= cur).map(g => {
    const end = g.start + g.n - 1, a0 = Math.max(cur, g.start); let rest = 0, rem = 0, ahead = 0;
    for (let i = a0; i <= end; i++) { if (g.at[i]?.pago) { if (i > cur) ahead++; } else { rem++; rest += +(g.at[i]?.valor ?? lastV(g)) || 0; } }
    return { g, rem, rest, ahead, k: Math.min(Math.max(cur - g.start + 1, 1), g.n), mon: +g.at[cur]?.valor || 0, paid: !!g.at[cur]?.pago, card: S.parcCard[g.key] || '' };
  }).filter(x => x.rem > 0);
  const buckets = [...S.cards.map(c => c.name), ''].map(c => ({ c, items: info.filter(x => x.card === c) })).filter(b => b.items.length);
  const cardsHtml = `<h2 style="margin:18px 0 6px">Dívidas por cartão · só parcelamentos em vigor</h2><div class="card"><div class="row" style="color:var(--mut)"><small>Escolha o cartão de cada parcelamento. Para adicionar ou editar cartões, use a janela <b>Categorias</b>.</small></div>
  <div class="scroll"><table class="ct"><tr><th>Parcelamento</th><th>Parcela</th><th class="n">Restante</th><th>Cartão</th></tr>${info.map(x => `<tr><td>${esc(x.g.desc)}</td><td>${x.k}/${x.g.n} · restam ${x.rem}${x.paid ? ' <small style="color:var(--g)">✓ paga neste mês</small>' : ''}${x.ahead ? ` <small style="color:var(--g)">✓ ${x.ahead} adiantada${x.ahead > 1 ? 's' : ''}</small>` : ''}</td><td class="n">${brl(x.rest)}</td><td><select data-f="parcard" data-id="${encodeURIComponent(x.g.key)}"><option value="">— sem cartão —</option>${S.cards.map(c => `<option ${c.name === x.card ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></td></tr>`).join('') || '<tr><td colspan="4" style="color:var(--mut)">Nenhum parcelamento em vigor.</td></tr>'}</table></div></div>
  <div class="plsv" style="margin-top:12px">${buckets.map(b => `<div class="card" style="${b.c ? 'border:2px solid ' + (S.cards.find(c => c.name === b.c)?.color || '#94a3b8') : ''}"><h2 style="margin:0 0 4px">${b.c ? esc(b.c) : 'Sem cartão definido'}</h2><b style="font-size:20px;color:var(--g)">${brl(sum(b.items, x => x.rest))}</b><small style="color:var(--mut)"> restante · ${brl(sum(b.items, x => x.mon))} neste mês</small>${fechInfo(b.c)}${b.items.map(x => `<div style="color:var(--mut);margin-top:4px">${esc(x.g.desc)} · ${x.k}/${x.g.n} · ${brl(x.rest)}</div>`).join('')}</div>`).join('')}</div>`;
  return `<h1>Parcelamentos</h1><div class="card scroll vs" style="padding:0"><div class="gantt" style="--n:${N}">
  <div class="gr gy" style="--r:1"><div class="gl"></div><div class="gln" style="grid-template-columns:repeat(${N / 12},1fr)">${YRS().map(y => `<div>${y}</div>`).join('')}</div></div>
  <div class="gr gh" style="--r:2"><div class="gl">Parcelamento</div><div class="gln">${cells(c => MES[c % 12].slice(0, 3))}</div></div>
  ${body || '<div style="padding:18px;color:var(--mut)">Nenhum parcelamento encontrado. Eles aparecem aqui quando a descrição está no formato "x/y - Descrição".</div>'}
  <div class="gr gt" style="--r:${rows.length + 3}"><div class="gl">Total do mês (R$)</div><div class="gln">${cells(c => tot[c] ? Math.round(tot[c]).toLocaleString('pt-BR') : '')}</div></div></div></div>
  <p style="color:var(--mut);font-size:13px">Cada coluna mostra a parcela paga naquele mês (o que você lança em “Próximo mês · parcelas” aparece no mês seguinte). ✓ = parcela marcada como paga. O mês destacado é o mês ativo. Passe o mouse (ou toque) para ver o valor.</p>${cardsHtml}`;
}

const proxFech = name => {
  const d = +S.cards.find(c => c.name === name)?.fech; if (!(d >= 1)) return null;
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const em = k => new Date(t.getFullYear(), t.getMonth() + k, Math.min(d, new Date(t.getFullYear(), t.getMonth() + k + 1, 0).getDate()));
  return em(0) >= t ? em(0) : em(1);
};
const fechInfo = name => { if (!name) return ''; const d = proxFech(name); return `<div style="margin:6px 0">📅 ${d ? `Próximo fechamento: <b>${d.toLocaleDateString('pt-BR')}</b>` : '<small style="color:var(--mut)">Dia de fechamento não definido (cadastre em Categorias)</small>'}</div>`; };
const mlb = i => MES[i % 12].slice(0, 3).toUpperCase() + ' ' + (2026 + Math.floor(i / 12));
const resNow = () => (+S.res.inicial || 0) + YRS().reduce((t, y) => t + inY(y, () => sum(MES.map((_, i) => i), i => calc(i).sav)), 0) + sum(S.res.extras, e => e.valor) - sum(S.res.saidas, x => x.valor);
function guideRes(g) {
  const rows = g.cats.filter(x => x.cut > 0.005).map(x => `<tr><td><span class="tag" style="background:${x.c}">${esc(x.n)}</span></td><td class="n">${brl(x.avg)}</td><td class="n">${brl(x.cut)}</td><td class="n">${brl(x.avg - x.cut)}</td></tr>`).join('');
  return `<div style="margin-top:10px"><p style="margin:4px 0">Para ter <b>${brl(g.M0)}</b> até <b>${mlb(g.T)}</b> (${g.n} ${g.n === 1 ? 'mês' : 'meses'}) você precisa guardar <b style="color:var(--g)">${brl(g.V)}</b> por mês.</p>
  <p style="margin:4px 0;color:var(--mut)">Folga média hoje: ${brl(g.folga)}/mês${g.ids ? ` (média do Disponível dos últimos ${g.ids} meses)` : ' (sem histórico)'}. ${g.falta > 0 ? `Faltam <b style="color:var(--tx)">${brl(g.falta)}</b>/mês.` : 'A folga já cobre o valor mensal.'}</p>
  ${g.falta > 0 ? `<div class="scroll"><table class="ct"><tr><th>Categoria</th><th class="n">Média/mês</th><th class="n">Corte sugerido</th><th class="n">Novo teto</th></tr>${rows}<tr class="sum"><td>Total</td><td></td><td class="n">${brl(g.cortes)}</td><td></td></tr></table></div>${g.sobra > 0.005 ? `<p style="color:#facc15">Mesmo cortando até 30% das categorias flexíveis, ainda faltam ${brl(g.sobra)}/mês. Considere um prazo maior ou um aporte extra.</p>` : ''}` : ''}
  <p style="color:var(--mut);font-size:13px">O plano abaixo foi preenchido com esses números; ajuste e salve se quiser. Sugestão baseada na média dos últimos meses (corte máximo de 30% por categoria; Contas, Parcelados e Investimentos ficam de fora).</p></div>`;
}
const newPlan = () => ({ nome: '', cor: '#22c55e', inicial: '', meses: '', valor: '', juros: '', marc: [] });
const curIdx = () => { const G = gAct(); return (G.y - 2026) * 12 + G.i; };
function planCalc(p) {
  const P = +p.inicial || 0, n = Math.min(600, Math.max(0, Math.floor(+p.meses || 0))), V = +p.valor || 0, r = (+p.juros || 0) / 100, ser = [P]; let b = P;
  for (let i = 1; i <= n; i++) { b = b * (1 + r) + V; ser.push(b); }
  return { ser, fim: b, inv: P + V * n, jur: b - (P + V * n), n, P, V };
}
function planRes(p = plan) {
  const c = planCalc(p);
  return `<div class="grid">${kpi('Você terá ao final', c.fim, 'pos')}${kpi('Total aportado', c.inv)}${+p.juros > 0 ? kpi('Juros acumulados', c.jur, 'pos') : ''}</div>`;
}
function planV() {
  const p = plan, c = planCalc(p), cur = curIdx(), mk = [...p.marc].sort((a, b) => a - b), lb = i => MES[i % 12].slice(0, 3).toUpperCase() + ' ' + (2026 + Math.floor(i / 12));
  post = () => charts.push(new Chart($('#plc'), { type: 'line', data: { labels: c.ser.map((_, i) => i), datasets: [
    { label: 'Saldo acumulado', data: c.ser, borderColor: p.cor, backgroundColor: p.cor + '33', fill: true, tension: .2, pointRadius: 2 },
    { label: 'Total aportado', data: c.ser.map((_, i) => c.P + c.V * i), borderColor: '#a3a3a3', borderDash: [5, 5], pointRadius: 0 }] },
    options: { maintainAspectRatio: false, scales: { x: { title: { display: true, text: 'Meses' } }, y: { ticks: { callback: v => brl(v) } } }, plugins: { legend: { labels: { font: { size: 14 } } }, tooltip: { callbacks: { label: x => `${x.dataset.label}: ${brl(x.parsed.y)}` } } } } }));
  const inp = (f, l, ph) => `<label>${l}<input type="number" step="0.01" data-f="pl_${f}" value="${p[f] ?? ''}" placeholder="${ph}"></label>`;
  const dots = YRS().map((_, y) => `<div class="dyc"><div class="dy">${2026 + y}</div><div class="drow">${MES.map((m, i) => { const k = y * 12 + i; return `<button class="dotb ${p.marc.includes(k) ? 'on' : ''}" data-ui="pdot" data-m="${k}"><i></i><span>${m.slice(0, 3).toUpperCase()}</span></button>`; }).join('')}</div></div>`).join('');
  const saved = S.plans.map(q => {
    const k = planCalc(q), m2 = [...q.marc].sort((a, b) => a - b), done = m2.filter(m => m <= cur).length;
    return `<div class="card plc" style="border-left:6px solid ${esc(q.cor)}"><div class="bar"><h2 style="margin:0">${esc(q.nome)}</h2><span><button class="x" data-ui="plopen" data-id="${q.id}">✎ Abrir</button><button class="x" data-act="pldel" data-id="${q.id}">🗑</button></span></div>
    <p style="color:var(--mut);margin:6px 0">${brl(+q.inicial || 0)} + ${brl(+q.valor || 0)} × ${q.meses} meses${+q.juros ? ` · juros de ${q.juros}% ao mês` : ''}</p><b style="font-size:20px;color:var(--g)">${brl(k.fim)}</b>
    ${m2.length ? `<div style="margin-top:8px;color:var(--mut)">${lb(m2[0])} até ${lb(m2[m2.length - 1])} · mês ${done}/${m2.length}${done ? ` · deveria ter ${brl(k.ser[Math.min(done, k.n)])}` : ' · ainda não começou'}<div class="pgb"><i style="width:${Math.round(done / m2.length * 100)}%;background:${esc(q.cor)}"></i></div>${realInfo(q, cur, k)}</div>` : ''}</div>`;
  }).join('');
  const gdo = []; for (let k = cur + 1; k < YRS().length * 12; k++) gdo.push(`<option value="${k}" ${+gd.ate === k ? 'selected' : ''}>${lb(k)}</option>`);
  const guia = `<div class="card guia"><h2>Plano de economia guiado</h2><div class="gdr"><label>Quero guardar (R$)<input type="number" step="0.01" data-f="gd_meta" value="${gd.meta}" placeholder="5000"></label><label>Até<select data-f="gd_ate">${gdo.join('')}</select></label><label>Reserva atual (R$)<input type="number" step="0.01" data-f="gd_ini" value="${gd.ini}" placeholder="${resNow().toFixed(2)}"></label><label>Juros ao mês (%)<input type="number" step="0.01" data-f="gd_juros" value="${gd.juros}" placeholder="0"></label><button class="b" data-act="guide">Calcular e preencher</button></div>${gres ? guideRes(gres) : ''}</div>`;
  return `<h1>Planejamento</h1><h2 style="margin:6px 0">Planos salvos</h2><div class="plsv">${saved || '<p style="color:var(--mut)">Nenhum plano salvo ainda.</p>'}</div>${guia}
  <div class="plgrid" id="plform" style="--pc:${esc(p.cor)}"><div class="card"><h2>Calcular um plano</h2>
  <div class="plf plg">${inp('inicial', 'Valor inicial (R$)', '0,00')}${inp('meses', 'Quantidade de meses', '12')}${inp('valor', 'Valor por mês (R$)', '0,00')}${inp('juros', 'Juros ao mês (%) · opcional', '0')}</div>
  <h2 style="margin-top:12px">Meses do plano · opcional</h2><div class="dyrs">${dots}</div><p style="color:var(--mut);margin:6px 0">${mk.length ? `${lb(mk[0])} até ${lb(mk[mk.length - 1])} · ${mk.length} ${mk.length === 1 ? 'mês marcado' : 'meses marcados'}${mk.length !== c.n && c.n ? ` (o plano tem ${c.n})` : ''}` : 'Nenhum mês marcado.'}</p>
  <div class="plf" style="align-items:flex-end;margin-top:8px"><label>Nome do plano<input data-f="pl_nome" value="${esc(p.nome)}" placeholder="Ex.: Viagem 2027" style="width:220px"></label><label>Cor<input type="color" data-f="pl_cor" value="${esc(p.cor)}"></label>
  <button class="b" data-act="plsave">${p.id ? 'Atualizar plano' : 'Salvar plano'}</button>${p.id ? '<button class="x" data-act="plsave" data-novo="1">Salvar como novo</button>' : ''}<button class="x" data-ui="plnew">Limpar</button></div></div>
  <div class="card"><div id="plr">${planRes()}</div><div class="chart" style="height:250px;margin-top:10px"><canvas id="plc"></canvas></div>
  <p style="color:var(--mut);font-size:13px;margin:8px 0 0">Cálculo: valor inicial + valor por mês × meses. Com juros, o saldo rende a % ao mês e o valor mensal entra no fim de cada mês.</p></div></div>`;
}

const cmGet = x => x.cm || (x.note ? [x.note] : []);
let cmRef = null;
const cmX = () => cmRef && (cmRef.kind === 'tx' ? M(mi).tx : M(mi).inst).find(r => r.id === cmRef.id);
const cmClose = () => { cmRef = null; $('#cmenu').hidden = true; };
function cmFill() {
  const x = cmX(); if (!x) return cmClose();
  $('#cmenu').innerHTML = `<h2>💭 Comentários</h2>${cmGet(x).map((t, i) => `<div class="row"><input data-cm="${i}" value="${esc(t)}" style="flex:1"><button class="x" data-cmdel="${i}">✕</button></div>`).join('')}<div class="row"><input id="cmn" placeholder="Novo comentário" style="flex:1"><button class="b" data-cmadd="1">Adicionar</button></div>`;
}
function cmPlace(td) {
  const r = td.getBoundingClientRect(), b = $('#cmenu'); b.style.maxHeight = '';
  const h = b.offsetHeight, below = innerHeight - r.bottom - 8, above = r.top - 8; let top;
  if (h <= below) top = r.bottom + 4;
  else if (h <= above) top = r.top - h - 4;
  else if (below >= above) { b.style.maxHeight = Math.max(120, below - 4) + 'px'; top = r.bottom + 4; }
  else { b.style.maxHeight = Math.max(120, above - 4) + 'px'; top = r.top - b.offsetHeight - 4; }
  b.style.top = top + 'px'; b.style.left = Math.max(8, Math.min(r.left, innerWidth - b.offsetWidth - 8)) + 'px';
}
const cmPlace2 = () => { const td = cmRef && document.querySelector(`#main td[data-e="${cmRef.kind}:desc:${cmRef.id}"]`); if (td) cmPlace(td); };
function cmOpen(td) {
  const [kind, , id] = td.dataset.e.split(':'); cmRef = { kind, id }; cmFill();
  $('#cmenu').hidden = false; cmPlace(td); $('#cmn')?.focus({ preventScroll: true });
}
const cmSet = f => { const x = cmX(); if (!x) return; const a = [...cmGet(x)]; f(a); x.cm = a.filter(Boolean); delete x.note; save(); render(); cmFill(); cmPlace2(); };
$('#cmenu').onclick = e => {
  const a = e.target.closest('[data-cmadd]'), d = e.target.closest('[data-cmdel]');
  if (a) { const t = ($('#cmn').value || '').trim(); if (t) cmSet(L => L.push(t)); } else if (d) cmSet(L => L.splice(+d.dataset.cmdel, 1));
};
$('#cmenu').onchange = e => { const i = e.target.dataset.cm; if (i !== undefined) cmSet(L => { L[+i] = e.target.value.trim(); }); };
$('#cmenu').onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'cmn') { const t = e.target.value.trim(); if (t) cmSet(L => L.push(t)); } if (e.key === 'Escape') cmClose(); };
$('#main').addEventListener('click', e => {
  const td = e.target.closest('td[data-e]');
  if (td && /^(tx|inst):desc:/.test(td.dataset.e) && !td.querySelector('input') && innerWidth >= 720 && !viewing) cmOpen(td);
});
document.addEventListener('click', e => { const td = e.target.closest('td[data-e]'); if (!e.target.closest('#cmenu') && !(td && /:desc:/.test(td.dataset.e))) cmClose(); });
addEventListener('scroll', e => { if (!e.target.closest?.('#cmenu')) cmClose(); }, true);

// ---------- filtros com várias opções (estilo Excel) ----------
const fbtn = (k, label, sel) => `<button class="fil ${sel.length ? 'on' : ''}" data-flt="${k}">${label}${sel.length ? ' (' + sel.length + ')' : ''} ▾</button>`;
document.body.insertAdjacentHTML('beforeend', '<div id="fmenu" hidden></div>');
let fKind = null, fPos = '';
const fClose = () => { fKind = null; $('#fmenu').hidden = true; };
const fAt = () => { const r = document.querySelector(`#main [data-flt="${fKind}"]`)?.getBoundingClientRect(); return r ? Math.round(r.left) + ':' + Math.round(r.top) : ''; };
function fSync() {
  const all = [...$('#fmenu').querySelectorAll('[data-fv]')], n = all.filter(x => x.checked).length, t = $('#fall');
  t.checked = n === all.length; t.indeterminate = n > 0 && n < all.length; $('#fok').disabled = !n;
}
function fOpen(btn) {
  const k = btn.dataset.flt; if (fKind === k) return fClose();
  const tx = M(mi).tx, sel = k === 'pag' ? fPag : fCat;
  const opts = k === 'pag' ? [...new Set([...S.pags, ...tx.map(x => x.pag)])].map(p => [p, p || '— sem pagamento'])
    : [...S.cats.map(c => [c.id, c.name]), ...(tx.some(x => !cat(x.cat)) ? [['', '— sem categoria']] : [])];
  fKind = k; fPos = fAt(); const b = $('#fmenu');
  b.innerHTML = `<label><input type="checkbox" id="fall"> <b>(Selecionar tudo)</b></label><div class="fl">${opts.map(([v, l]) => `<label><input type="checkbox" data-fv="${esc(v)}" ${!sel.length || sel.includes(v) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div><div class="fa"><button class="b sm" id="fok">Aplicar</button><button class="x" id="fno">Cancelar</button></div>`;
  b.hidden = false; fSync();
  const r = btn.getBoundingClientRect(); b.style.left = Math.max(8, Math.min(r.left, innerWidth - b.offsetWidth - 8)) + 'px';
  b.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - b.offsetHeight - 8)) + 'px';
}
$('#fmenu').onchange = e => { if (e.target.id === 'fall') $('#fmenu').querySelectorAll('[data-fv]').forEach(x => { x.checked = e.target.checked; }); fSync(); };
$('#fmenu').onclick = e => {
  if (e.target.id === 'fno') return fClose();
  if (e.target.id !== 'fok') return;
  const all = [...$('#fmenu').querySelectorAll('[data-fv]')], on = all.filter(x => x.checked).map(x => x.dataset.fv), v = on.length === all.length ? [] : on;
  if (fKind === 'pag') fPag = v; else fCat = v;
  fClose(); render();
};
document.addEventListener('click', e => { const b = e.target.closest('[data-flt]'); if (b) fOpen(b); else if (!e.target.closest('#fmenu')) fClose(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') fClose(); });
addEventListener('scroll', () => { if (fKind && fAt() !== fPos) fClose(); }, true);

function offerUndo(before) {
  const after = clone(S), id = curId; if (eq(before, after)) return;
  document.getElementById('undo')?.remove();
  const e = document.createElement('div'); e.id = 'undo'; e.innerHTML = 'Excluído · <button>Desfazer</button>'; document.body.appendChild(e);
  const t = setTimeout(() => e.remove(), 8000);
  e.querySelector('button').onclick = () => { clearTimeout(t); e.remove(); if (viewing || id !== curId) return; S = merge3(after, S, before); save(); render(); };
}
// ---------- próximos 7 dias ----------
function next7() {
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const L = (S.subs || []).filter(x => x.ativo !== false && +x.dia >= 1).map(x => { const mk = m => new Date(t0.getFullYear(), m, Math.min(+x.dia, new Date(t0.getFullYear(), m + 1, 0).getDate())); let d = mk(t0.getMonth()); if (d < t0) d = mk(t0.getMonth() + 1); return { x, d, n: Math.round((d - t0) / 864e5) }; }).filter(r => r.n <= 7).sort((a, b) => a.n - b.n);
  const G = gAct(), pi = (G.i + 11) % 12, py = G.i === 0 ? G.y - 1 : G.y, P = py < 2026 ? [] : (MO(py)[pi]?.inst || []).filter(x => !x.pago);
  const li = (w, n, v, c = '') => `<div class="n7"><span>${w}</span><b>${esc(n)}</b><em class="${c}">${brl(v || 0)}</em></div>`;
  return `<div class="card" style="margin-bottom:14px"><h2>Próximos 7 dias</h2>${L.map(({ x, d, n }) => li(`${n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : d.getDate() + '/' + (d.getMonth() + 1)} · ${x.tipo === 'ben' ? 'Benefício' : 'Assinatura'}`, x.nome, x.valor, x.tipo === 'ben' ? 'pos' : '')).join('') || '<p style="color:var(--mut)">Nenhuma assinatura ou benefício nos próximos 7 dias.</p>'}${F7(t0)}
  ${P.length ? `<h2 style="margin-top:12px">Parcelas em aberto de ${MES[G.i]} (sem dia definido)</h2>${P.map(x => li('Parcela', x.desc, x.valor)).join('')}` : ''}</div>`;
}
// ---------- busca (Controle Geral) ----------
const sq = { t: '', c: '', min: '', max: '', y: null };
function searchRes() {
  if (!(sq.t || sq.c || sq.min || sq.max)) return '<p style="color:var(--mut)">Digite um texto, escolha uma categoria ou informe um valor.</p>';
  const q = nz(sq.t), y0 = sq.y ?? String(YR), out = [];
  YRS().forEach(y => { if (y0 && +y0 !== y) return; MES.forEach((n, i) => (MO(y)[i]?.tx || []).forEach(x => {
    if ((q && !nz(x.desc || '').includes(q)) || (sq.c && x.cat !== sq.c) || (sq.min !== '' && +x.valor < +sq.min) || (sq.max !== '' && +x.valor > +sq.max)) return;
    out.push({ x, m: n + ' ' + y });
  })); });
  return `<p><b style="font-size:22px">${brl(sum(out, r => r.x.valor))}</b> em ${out.length} lançamento${out.length === 1 ? '' : 's'}</p><div class="scroll" style="max-height:360px;overflow:auto"><table><tr><th>Mês</th><th>Data</th><th>Descrição</th><th>Categoria</th><th class="n">Valor</th></tr>${out.map(({ x, m }) => `<tr><td>${m}</td><td>${x.date ? x.date.split('-').reverse().join('/') : ''}</td><td>${esc(x.desc)}</td><td>${esc(cat(x.cat)?.name || '—')}</td><td class="n">${brl(x.valor)}</td></tr>`).join('')}</table></div>`;
}
const cgS = () => `${cg()}<div class="card" style="margin-top:14px"><h2>Buscar lançamentos</h2><div class="row"><input id="sqt" placeholder="Texto (ex.: Uber)" value="${esc(sq.t)}"><select id="sqc"><option value="">Todas as categorias</option>${S.cats.map(c => `<option value="${c.id}" ${sq.c === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><input id="sqmin" type="number" step="0.01" placeholder="Valor mín." value="${sq.min}" style="width:110px"><input id="sqmax" type="number" step="0.01" placeholder="Valor máx." value="${sq.max}" style="width:110px"><select id="sqy">${[['', 'Todos os anos'], ...YRS().map(y => [String(y), String(y)])].map(([v, l]) => `<option value="${v}" ${(sq.y ?? String(YR)) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div><div id="sres">${searchRes()}</div></div>`;
$('#main').addEventListener('input', e => { const k = { sqt: 't', sqc: 'c', sqmin: 'min', sqmax: 'max', sqy: 'y' }[e.target.id]; if (k) { sq[k] = e.target.value; delete drf[e.target.id]; $('#sres').innerHTML = searchRes(); } });

// ---------- parcelas por mês (todos os anos) e faturas ----------
function pGroups() {
  const re = /^\s*(\d+)\s*\/\s*(\d+)\s*-\s*(.+?)\s*$/, G = new Map(), plain = {};
  YRS().forEach(y => MES.forEach((_, i) => (MO(y)[i]?.inst || []).forEach(x => {
    const m = re.exec(x.desc || ''), idx = (y - 2026) * 12 + i + 1;
    if (!m) return void (plain[idx] ??= []).push(x);
    const key = x.g || m[3].toLowerCase() + '|' + +m[2], g = G.get(key) || { key, desc: m[3], n: +m[2], start: 1e9, at: {} };
    g.start = Math.min(g.start, idx - (+m[1] - 1)); g.at[idx] = x; G.set(key, g);
  })));
  return { list: [...G.values()], plain };
}
function parcAt(idx, P = pGroups()) {
  const a = P.list.filter(g => idx >= g.start && idx < g.start + g.n).map(g => { const known = Object.keys(g.at).map(Number).sort((p, q) => p - q), x = g.at[idx]; return { key: g.key, desc: g.desc, valor: +(x ?? g.at[known[known.length - 1]]).valor || 0, pago: !!x?.pago, fim: idx === g.start + g.n - 1 }; });
  return a.concat((P.plain[idx] || []).map(x => ({ desc: x.desc, valor: +x.valor || 0, pago: !!x.pago })));
}
function faturas(y, m) {
  const idx = (y - 2026) * 12 + m; if (idx < 0) return [];
  const items = parcAt(idx), dim = new Date(y, m + 1, 0).getDate();
  return (S.cards || []).filter(c => +c.venc >= 1).map(c => { const l = items.filter(x => x.key && S.parcCard[x.key] === c.name); return { name: c.name, day: Math.min(+c.venc, dim), total: sum(l, x => x.valor), paid: l.length > 0 && l.every(x => x.pago) }; }).filter(f => f.total > 0);
}
function F7(t0) {
  return [0, 1].flatMap(k => { const d = new Date(t0.getFullYear(), t0.getMonth() + k, 1); return faturas(d.getFullYear(), d.getMonth()).map(f => ({ ...f, d: new Date(d.getFullYear(), d.getMonth(), f.day) })); })
    .filter(f => !f.paid && f.d >= t0 && (f.d - t0) / 864e5 <= 7).map(f => `<div class="n7"><span>${f.d.getDate()}/${f.d.getMonth() + 1} · Fatura</span><b>${esc(f.name)}</b><em>${brl(f.total)}</em></div>`).join('');
}
// ---------- projeção dos próximos 6 meses ----------
let projSal = null;
const moLbl = i => MES[i % 12].slice(0, 3) + '/' + (2026 + Math.floor(i / 12));
function projCard() {
  const G = gAct(), i0 = curIdx(), P = pGroups(), base = projSal ?? inY(G.y, () => sal(G.i)), subs = sum((S.subs || []).filter(x => x.ativo !== false && x.tipo !== 'ben'), x => x.valor);
  const rows = [1, 2, 3, 4, 5, 6].map(k => { const l = parcAt(i0 + k, P), par = sum(l, x => x.valor), free = base - par - subs; return `<tr><td>${moLbl(i0 + k)}</td><td class="n">${brl(par)}</td><td class="n">${brl(subs)}</td><td class="n ${sgn(free)}">${brl(free)}</td><td class="w">${l.filter(x => x.fim).map(x => esc(x.desc)).join(', ')}</td></tr>`; }).join('');
  return `<div class="card" style="margin-bottom:14px"><h2>Projeção dos próximos 6 meses</h2><div class="row"><label>Salário previsto (R$) <input type="number" step="0.01" class="pjs" value="${base || ''}" style="width:130px"></label></div>
  <div class="scroll"><table><tr><th>Mês</th><th class="n">Parcelas</th><th class="n">Assinaturas</th><th class="n">Livre</th><th>Parcelas que terminam</th></tr>${rows}</table></div><small style="color:var(--mut)">"Livre" é o salário menos parcelas e assinaturas ativas. Não desconta os demais gastos.</small></div>`;
}
const planS = () => projCard() + planV();
$('#main').addEventListener('change', e => { if (e.target.classList.contains('pjs')) { projSal = e.target.value === '' ? null : +e.target.value; render(); } });
// ---------- metas ligadas à Reserva ----------
function realInfo(q, cur, k) {
  const done = q.marc.filter(m => m <= cur).sort((a, b) => a - b); if (!done.length) return '';
  const real = (+q.inicial || 0) + sum(done, idx => {
    const y = 2026 + Math.floor(idx / 12), i = idx % 12, pre = `${y}-${String(i + 1).padStart(2, '0')}`;
    const mov = inY(y, () => calc(i).sav) + sum(S.res.extras.filter(e => e.y === y && e.m === i), e => e.valor) - sum(S.res.saidas.filter(x => (x.date || '').startsWith(pre)), x => x.valor);
    const tot = sum(S.plans.filter(p => p.marc.includes(idx)), p => p.valor); return mov * (tot ? (+q.valor || 0) / tot : 1);
  }), exp = k.ser[Math.min(done.length, k.n)], d = real - exp;
  return `<div style="margin-top:6px">Guardado na Reserva: <b class="${d >= -0.005 ? 'pos' : 'neg'}">${brl(real)}</b> · ${d >= -0.005 ? 'no ritmo' : 'faltam ' + brl(-d)}</div>`;
}
// ---------- fechamento do mês ----------
function closeCard() {
  const c = calc(mi), done = S.res.extras.find(e => e.fech === YR + '-' + mi);
  return `<div class="card" style="margin-top:14px"><h2>Fechamento de ${MES[mi]}</h2><p>Entrada <b>${brl(c.saldo)}</b> · Gastos <b>${brl(c.g)}</b> · Reservado <b>${brl(c.sav)}</b> · Sobra <b class="${sgn(c.disp)}">${brl(c.disp)}</b></p>
  ${done ? `<p>✓ ${brl(done.valor)} enviados para a Reserva. <button class="x" data-act="delfech">Desfazer fechamento</button></p>` : c.disp > 0 ? '<button class="b" data-act="addfech">Mandar sobra para a Reserva</button>' : '<small style="color:var(--mut)">Sem sobra para enviar.</small>'}</div>`;
}
const mesS = () => `${mes()}<div class="fech-m">${closeCard()}</div>`;
// ---------- backup (somente as bases do próprio usuário) ----------
const bkCard = () => (viewing ? '' : `<div class="card" style="margin-top:14px"><h2>Backup dos meus dados</h2><p style="color:var(--mut)">Inclui somente as suas bases. Bases que outras pessoas compartilharam com você não entram.</p><div class="row"><button class="b" data-ui="bkdown">Baixar backup</button><label class="x" style="cursor:pointer">Restaurar de um arquivo<input type="file" class="bkf" accept=".json" hidden></label></div></div>`);
async function bkData() {
  const bases = {};
  if (fb && user) {
    if (!ready) throw new Error('Aguarde a leitura da nuvem.');
    for (const id of ['state', 'state2']) {
      if (id === curId) bases[id] = clone(viewing ? mine : S);
      else { const d = await fb.getDoc(fb.doc(fb.db, 'users', user.uid, 'app', id)); if (d.exists()) bases[id] = d.data(); }
    }
  } else bases.state = clone(S);
  Object.values(bases).forEach(b => { delete b.shareEmails; delete b.shareLabels; });
  return { app: 'oliveira-finance', v: 14, email: user?.email || '', bases };
}
function bkSave(d, suf = '') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' }));
  a.download = `backup-oliveira${suf}-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function bkRestore(text) {
  if (viewing || locked()) return;
  let d; try { d = JSON.parse(text); } catch (e) {}
  const ids = ['state', 'state2'].filter(id => d?.bases?.[id]?.cats);
  if (d?.app !== 'oliveira-finance' || !ids.length) return alert('Arquivo de backup inválido.');
  if (user && d.email !== user.email) return alert('Este backup é de outra conta e não pode ser restaurado aqui.');
  if (!confirm('Restaurar substitui os seus dados atuais pelos do arquivo. Antes, uma cópia do estado atual será baixada. Continuar?')) return;
  try {
    bkSave(await bkData(), '-antes-de-restaurar');
    for (const id of ids) {
      if (id === curId) { S = { ...load(clone(d.bases[id]), id), shareEmails: S.shareEmails, shareLabels: S.shareLabels }; save(); }
      else if (fb && user) { const ref = fb.doc(fb.db, 'users', user.uid, 'app', id), now = await fb.getDoc(ref), o = now.exists() ? now.data() : {}; await fb.setDoc(ref, clone({ ...load(clone(d.bases[id]), id), shareEmails: o.shareEmails || [], shareLabels: o.shareLabels || {} })); }
    }
    YR = gAct().y; mi = Math.max(0, ACTM()); render(); alert('Backup restaurado.');
  } catch (e) { alert('Não foi possível restaurar: ' + (e.code || e.message)); }
}
$('#main').addEventListener('change', e => { if (e.target.classList.contains('bkf') && e.target.files[0]) e.target.files[0].text().then(bkRestore); });

function render() {
  charts.forEach(c => c.destroy()); charts = []; post = null; side(); document.body.classList.toggle('lock', !!(fb && !user)); document.body.classList.toggle('priv', PRIV); { const q = $('#qkf'); if (q) q.hidden = !!((fb && !user) || viewing); }
  if (fb && !user) { $('#main').innerHTML = loginV(); return; }
  if (viewing && view === 'share') view = 'home';
  $('#main').innerHTML = (viewing ? ban() : locked() ? '<div class="ban"><span>⏳ Lendo a nuvem. As alterações ficam desativadas até a leitura dar certo.</span><button class="b" data-ui="retry">Tentar de novo</button></div>' : '') + { home, dash, mes: mesS, cg: cgS, res, sim, notes: notesV, subs: subsV, cats: catsV, share: shareV, parc: parcV, plan: planS }[view]();
  Object.entries(drf).forEach(([k, v]) => { const el = $('#' + k); if (el && el.tagName !== 'DIV') el.value = v; });
  post?.();
  if (viewing || locked()) $('#main').querySelectorAll('input,select,textarea,[data-act]').forEach(el => { if (el.dataset.act !== 'backmine' && el.dataset.f !== 'priv' && !el.id.startsWith('sq')) el.disabled = true; });
}

// ---------- eventos ----------
const val = id => $(id)?.value;
const ACT = {
  login() { fb.au.signInWithEmailAndPassword(fb.auth, val('#em'), val('#pw')).catch(e => alert(ERR(e))); },
  signup() { const n = val('#nm').trim(); if (!n) return alert('Informe seu nome para criar a conta.'); fb.au.createUserWithEmailAndPassword(fb.auth, val('#em'), val('#pw')).then(c => fb.au.updateProfile(c.user, { displayName: n })).then(() => { userBox(); render(); }).catch(e => alert(ERR(e))); },
  addtx() { const v = +val('#nv'); if (v) { M(mi).tx.push({ id: uid(), date: val('#nd'), valor: v, pag: val('#np'), cat: val('#nc'), desc: val('#ni') }); txForm = false; } },
  deltx(d) { M(mi).tx = M(mi).tx.filter(x => x.id !== d.id); },
  addinst() { const v = +val('#iv'); if (v) M(mi).inst.push({ id: uid(), valor: v, pag: val('#ip'), desc: val('#id'), pago: false }); },
  delinst(d) {
    const it = M(mi).inst.find(x => x.id === d.id);
    if (it?.g && confirm('Remover também as parcelas seguintes deste parcelamento?')) YRS().forEach(y => { if (y >= YR) MES.forEach((_, i) => { if (y > YR || i >= mi) MY(y, i).inst = MY(y, i).inst.filter(x => x.g !== it.g); }); });
    else M(mi).inst = M(mi).inst.filter(x => x.id !== d.id);
  },
  addparc() {
    const v = +val('#pv'), n = Math.max(1, Math.min(72, parseInt(val('#pn')) || 1)), ds = (val('#pd') || '').trim(), tot = val('#pt') === 'total';
    if (!v || !ds) return alert('Informe o valor e a descrição.');
    const per = tot ? Math.floor(v / n * 100) / 100 : v, g = uid(), pag = val('#pg2'); let lost = 0;
    for (let k = 0; k < n; k++) {
      const t = mi + k, y = YR + Math.floor(t / 12); 
      const vl = tot && k === n - 1 ? Math.round((v - per * (n - 1)) * 100) / 100 : per;
      MY(y, t % 12).inst.push({ id: uid(), valor: vl, pag, desc: `${k + 1}/${n} - ${ds}`, pago: false, g });
    }
    if (lost) alert(`${lost} parcela(s) passariam de dezembro de 2027 e não foram criadas.`);
    pform = false;
  },
  pullsim(d0) {
    const m = M(mi), d = todayStr();
    const ct = S.cats.find(c => c.name === 'Outros') || S.cats.find(c => !c.saving), pg = S.pags.includes('PIX') ? 'PIX' : S.pags[0];
    const novos = S.sim.itens.filter(x => x.on !== false && (!d0?.id || x.id === d0.id) && !m.tx.some(y => y.from === 'sim:' + x.id));
    if (!novos.length) return alert(S.sim.itens.length ? 'Os itens marcados da simulação já foram puxados.' : 'A simulação está vazia.');
    novos.forEach(x => m.tx.push({ id: uid(), date: d, valor: +x.valor, pag: pg, cat: ct?.id, desc: x.desc, from: 'sim:' + x.id }));
    if (!d0?.id) spick = false;
  },
  pullprev(d0) {
    if (mi === 0 && YR === 2026) return alert('Não há mês anterior.');
    const m = M(mi), pv = (mi > 0 ? M(mi - 1) : MY(YR - 1, 11)).inst, ct = S.cats.find(c => c.name === 'Parcelados') || S.cats.find(c => !c.saving);
    const d = todayStr(), novos = pv.filter(x => (!d0?.id || x.id === d0.id) && !m.tx.some(y => y.from === x.id));
    if (!novos.length) return alert(pv.length ? 'As parcelas do mês anterior já foram puxadas.' : 'O mês anterior não tem parcelas planejadas.');
    novos.forEach(x => m.tx.push({ id: uid(), date: d, valor: x.valor, pag: x.pag, cat: ct?.id, desc: x.desc, from: x.id })); if (!d0?.id) ppick = false;
  },
  pullgasto(d0) {
    if (mi === 0 && YR === 2026) return alert('Não há mês anterior.');
    const m = M(mi), pv = (mi > 0 ? M(mi - 1) : MY(YR - 1, 11)).tx.filter(x => (!x.from || /^(tx|sim):/.test(x.from)) && Number(x.valor) > 0), d = todayStr();
    const novos = pv.filter(x => (!d0?.id || x.id === d0.id) && !m.tx.some(y => y.from === 'tx:' + x.id));
    if (!novos.length) return alert(pv.length ? 'Os gastos do mês anterior já foram puxados.' : 'O mês anterior não tem gastos lançados.');
    novos.forEach(x => m.tx.push({ id: uid(), date: d, valor: +x.valor, pag: x.pag, cat: x.cat, desc: x.desc, from: 'tx:' + x.id }));
    if (!d0?.id) gpick = false;
  },
  simgasto(d) {
    const [y, i] = (val('#sgm') || '').split(':').map(Number); if (!(y >= 2026 && i >= 0 && i < 12)) return;
    MY(y, i).tx.filter(x => (!d.id || x.id === d.id) && !cat(x.cat)?.saving && +x.valor > 0 && !S.sim.itens.some(q => q.from === 'mx:' + x.id))
      .forEach(x => S.sim.itens.push({ id: uid(), desc: x.desc || cat(x.cat)?.name || 'Gasto', valor: +x.valor, on: true, from: 'mx:' + x.id }));
  },
  addsub() { const n = (val('#sbn') || '').trim(); if (n) { S.subs.push({ id: uid(), tipo: 'sub', nome: n, valor: +val('#sbv') || 0, dia: +val('#sbd') || '', cat: val('#sbc') || '', pag: val('#sbp') || '', ativo: true }); subForm = false; } },
  addben() { const n = (val('#bfn') || '').trim(); if (n) { S.subs.push({ id: uid(), tipo: 'ben', nome: n, valor: +val('#bfv') || 0, dia: +val('#bfd') || '', cat: '', pag: '', ativo: true }); benForm = false; } },
  delsub(d) { S.subs = S.subs.filter(x => x.id !== d.id); if (subEdit === d.id) subEdit = null; },
  subsug(d) { const c = subCands()[+d.id]; if (c) S.subs.push({ id: uid(), tipo: 'sub', nome: c.desc, valor: c.valor, dia: c.dia || '', cat: c.cat || '', pag: c.pag || '', ativo: true }); },
  sublanc(d) { const x = S.subs.find(q => q.id === d.id), sm = subM ?? Math.max(0, ACTM()); if (x && !lancSub(x, sm)) alert(`"${x.nome}" já foi lançada em ${MES[sm]}.`); },
  sublancall() {
    const sm = subM ?? Math.max(0, ACTM()), l = S.subs.filter(x => x.ativo !== false && x.tipo !== 'ben'); if (!l.length) return alert('Nenhuma assinatura ativa.');
    const n = l.filter(x => lancSub(x, sm)).length; alert(n ? `${n} assinatura(s) lançada(s) em ${MES[sm]}.${n < l.length ? ' As outras já estavam lançadas.' : ''}` : `Todas já estavam lançadas em ${MES[sm]}.`);
  },
  addextra() { const v = +val('#xv'); if (v) { S.res.extras.push({ id: uid(), y: YR, m: +val('#xm'), valor: v, desc: val('#xn') || '' }); xForm = false; } },
  delextra(d) { S.res.extras = S.res.extras.filter(x => x.id !== d.id); },
  addres() { const v = +val('#rv'); if (v) { S.res.saidas.push({ id: uid(), date: val('#rd'), valor: v, desc: val('#rn') }); rForm = false; } },
  delres(d) { S.res.saidas = S.res.saidas.filter(x => x.id !== d.id); },
  addsim() { const v = +val('#sv'); if (v) S.sim.itens.push({ id: uid(), desc: val('#sd'), valor: v, on: true }); },
  delsim(d) { S.sim.itens = S.sim.itens.filter(x => x.id !== d.id); },
  simparc(d) { M(simMi ?? mi).inst.filter(x => (!d.id || x.id === d.id) && !S.sim.itens.some(q => q.from === 'pc:' + x.id)).forEach(x => S.sim.itens.push({ id: uid(), desc: x.desc, valor: +x.valor, on: true, from: 'pc:' + x.id })); },
  simclear() { if (confirm('Limpar toda a simulação?')) S.sim.itens = []; },
  gadd() { const g = { id: uid(), title: 'Novo gráfico', type: 'bar', metric: 'cats', cats: [], from: 0, to: 11, wide: 0 }; S.dash.push(g); dedit = g.id; },
  gdel(d) { if (confirm('Remover este gráfico?')) S.dash = S.dash.filter(g => g.id !== d.id); },
  gup(d) { mv(d.id, -1); }, gdn(d) { mv(d.id, 1); },
  modo(d) { M(mi).modo = d.m; },
  addpag() { const n = val('#npg').trim(); if (n && !S.pags.includes(n)) { S.pags.push(n); pagForm = false; } },
  delpag(d) { const n = S.pags[+d.id]; if (YRS().some(y => MES.some((_, i) => [...MY(y, i).tx, ...MY(y, i).inst].some(x => x.pag === n)))) return alert('Esta forma de pagamento tem lançamentos. Altere-os antes de excluir.'); S.pags.splice(+d.id, 1); fPag = fPag.filter(v => v !== n); },
  addshare() { const e = val('#shr').trim().toLowerCase(), lb = val('#shl').trim() || S.nome; if (!e.includes('@') || e === user.email.toLowerCase() || S.shareEmails.includes(e)) return alert('Informe um e-mail válido, diferente do seu e ainda não compartilhado.'); S.shareEmails.push(e); S.shareLabels[e] = lb; fb.setDoc(fb.doc(fb.db, 'shared', e, 'from', user.uid), { ownerEmail: user.email, ownerName: uname(user), bases: { [curId]: lb } }, { merge: true }).catch(er => alert(ERR(er))); },
  delshare(d) { const e = S.shareEmails.splice(+d.id, 1)[0]; delete S.shareLabels[e]; fb.setDoc(fb.doc(fb.db, 'shared', e, 'from', user.uid), { bases: { [curId]: fb.deleteField() } }, { merge: true }).catch(() => {}); },
  verify() { fb.au.sendEmailVerification(user).then(() => alert('E-mail de verificação enviado. Confira também o spam.')).catch(er => alert(ERR(er))); },
  verified() { user.reload().then(() => user.getIdToken(true)).then(loadShared).then(render).catch(er => alert(ERR(er))); },
  openshare(d) { openShared(shared[+d.i]); },
  backmine() { S = mine; viewing = null; mine = null; YR = gAct().y; mi = Math.max(0, ACTM()); view = 'home'; },
  guide() {
    const cur = curIdx(), T = +gd.ate, M0 = +gd.meta, n = T - cur, yr = k => 2026 + Math.floor(k / 12);
    if (!(M0 > 0) || !(n >= 1)) return alert('Informe a meta e um mês final depois do mês atual.');
    const P = gd.ini === '' ? resNow() : +gd.ini, r = (+gd.juros || 0) / 100;
    if (P >= M0) return alert('Você já tem o valor da meta.');
    const f = Math.pow(1 + r, n), V = Math.ceil((r ? (M0 - P * f) * r / (f - 1) : (M0 - P) / n) * 100) / 100;
    const ids = []; for (let k = cur; k >= 0 && ids.length < 3; k--) if (inY(yr(k), () => calc(k % 12).g) > 0) ids.push(k);
    const avg = fn => ids.length ? sum(ids, k => inY(yr(k), () => fn(k % 12))) / ids.length : 0, FIX = ['contas', 'parcelados', 'reserva', 'investimentos'];
    const folga = Math.max(0, avg(i => calc(i).disp)), falta = Math.max(0, V - folga);
    const cats = S.cats.filter(c => !c.saving && !FIX.includes(c.name.toLowerCase())).map(c => ({ n: c.name, c: c.color, avg: avg(i => catMonth(c, i)) })).filter(x => x.avg > 0), tw = sum(cats, x => x.avg) || 1;
    cats.forEach(x => { x.cut = Math.min(x.avg * 0.3, falta * x.avg / tw); });
    const cortes = sum(cats, x => x.cut);
    gres = { M0, T, n, V, folga, falta, cats, cortes, sobra: Math.max(0, falta - cortes), ids: ids.length };
    plan = { ...newPlan(), nome: `Meta ${mlb(T)}`, inicial: P.toFixed(2), meses: n, valor: V.toFixed(2), juros: gd.juros, marc: Array.from({ length: n }, (_, j) => cur + 1 + j) };
  },
  plsave(d) {
    const nm = (plan.nome || '').trim(); if (!nm) return alert('Dê um nome ao plano.'); if (!(+plan.meses > 0)) return alert('Informe a quantidade de meses.');
    const id = plan.id && !d.novo ? plan.id : uid(), q = JSON.parse(JSON.stringify({ ...plan, nome: nm, id })), i = S.plans.findIndex(x => x.id === id);
    if (i < 0) S.plans.push(q); else S.plans[i] = q; plan = JSON.parse(JSON.stringify(q));
  },
  pldel(d) { if (confirm('Excluir este plano?')) { S.plans = S.plans.filter(x => x.id !== d.id); if (plan.id === d.id) plan.id = null; } },
  addcard() { const n = (val('#ncd') || '').trim(); if (n && !S.cards.some(c => c.name.toLowerCase() === n.toLowerCase())) { S.cards.push({ name: n, color: val('#ncdc') || '#94a3b8' }); cardSel = S.cards.length - 1; cardForm = false; } },
  delcard(d) { cardSel = 0; const n = S.cards[+d.id]?.name; S.cards.splice(+d.id, 1); Object.keys(S.parcCard).forEach(k => { if (S.parcCard[k] === n) delete S.parcCard[k]; }); },
  addfech() { const v = Math.round(calc(mi).disp * 100) / 100, key = YR + '-' + mi; if (v > 0 && !S.res.extras.some(e => e.fech === key) && confirm(`Enviar ${brl(v)} para a Reserva?`)) S.res.extras.push({ id: uid(), y: YR, m: mi, valor: v, desc: 'Sobra de ' + MES[mi], fech: key }); },
  delfech() { S.res.extras = S.res.extras.filter(e => e.fech !== YR + '-' + mi); },
  addcat() { const n = val('#ncn').trim(); if (n) { S.cats.push({ id: uid(), name: n, color: val('#ncc'), saving: false }); catForm = false; } },
  delcat(d) {
    const ys = YRS().filter(y => MES.some((_, i) => (MO(y)[i]?.tx || []).some(x => x.cat === d.id)));
    if (ys.length) return alert(`Esta categoria tem lançamentos em ${ys.join(', ')}. Mova-os antes de excluir.`);
    S.cats = S.cats.filter(c => c.id !== d.id); fCat = fCat.filter(v => v !== d.id);
  }
};
const goto = v => { if (v === 'mes') { open = true; mi = Math.max(0, ACTM()); } view = v; if (v === 'share' && user) loadShared().then(render); };
const UI = { go: d => goto(d.v), catf: () => { catForm = !catForm; drf = {}; }, pagf: () => { pagForm = !pagForm; drf = {}; }, cardf: () => { cardForm = !cardForm; drf = {}; }, bform: () => { benForm = !benForm; drf = {}; }, txform: () => { txForm = !txForm; drf = {}; }, xform: () => { xForm = !xForm; drf = {}; }, rform: () => { rForm = !rForm; drf = {}; }, sform: () => { subForm = !subForm; drf = {}; }, sbe: d => { subEdit = subEdit === d.id ? null : d.id; }, sug: () => { sugOpen = !sugOpen; }, gedit: d => { dedit = dedit === d.id ? null : d.id; }, pf: () => { pform = !pform; }, pp: () => { ppick = !ppick; spick = false; gpick = false; }, ps: () => { spick = !spick; ppick = false; gpick = false; }, pg: () => { gpick = !gpick; ppick = false; spick = false; }, sg: () => { sgpick = !sgpick; },
  pdot: d => { const a = plan.marc, m = +d.m, i = a.indexOf(m); i < 0 ? a.push(m) : a.splice(i, 1); },
  plnew: () => { plan = newPlan(); },
  cmp: () => { cmpOn = !cmpOn; },
  spq: () => { spq = !spq; sgpick = false; }, retry: () => listen(curId), bkdown: () => { bkData().then(d => bkSave(d)).catch(e => alert(e.message || e.code)); },
  plopen: d => { const q = S.plans.find(x => x.id === d.id); if (q) { plan = JSON.parse(JSON.stringify(q)); setTimeout(() => $('#plform')?.scrollIntoView({ behavior: 'smooth' }), 60); } } };
let drag = null;
$('#main').ondragstart = e => { drag = e.target.classList?.contains('grip') ? e.target.closest('.gc').dataset.id : null; };
$('#main').ondragover = e => { if (drag) e.preventDefault(); };
$('#main').ondrop = e => {
  const to = e.target.closest('.gc')?.dataset.id; if (viewing || !drag || !to || to === drag) return;
  const a = S.dash, i = a.findIndex(x => x.id === drag), j = a.findIndex(x => x.id === to); a.splice(j, 0, a.splice(i, 1)[0]); drag = null; save(); render();
};
$('#main').onclick = e => {
  const u = e.target.closest('[data-ui]'); if (u) { UI[u.dataset.ui](u.dataset); render(); return; }
  const a = e.target.closest('[data-act]'); if (!a || ((viewing || locked()) && a.dataset.act !== 'backmine')) return;
  if (/^add/.test(a.dataset.act)) drf = {};
  const bf = /^(del(?!share)|gdel|pldel|simclear)/.test(a.dataset.act) ? clone(S) : null; ACT[a.dataset.act](a.dataset); if (bf) offerUndo(bf); save(); render(); };
$('#main').onchange = e => {
  const t = e.target, f = t.dataset.f; if (!f) return;
  if (f === 'priv') { PRIV = t.checked; localStorage.setItem('fin_priv', PRIV ? '1' : '0'); return render(); }
  if (viewing || locked()) return render();
  if (f === 'cdfech' || f === 'cdvenc') { S.cards[+t.dataset.id][f.slice(2)] = t.value === '' ? '' : Math.min(31, Math.max(1, Math.round(+t.value))); save(); return render(); }
  if (f === 'sgm') { sgM = t.value; return render(); }
  if (f === 'cardsel') { cardSel = +t.value; return render(); }
  if (f === 'subm') { subM = +t.value; return render(); }
  if (f === 'sbpre') { const p = SUBP.find(q => q.n === t.value); drf.sbpre = t.value; drf.sbn = p ? p.n : ''; drf.sbv = p && p.v ? String(p.v) : ''; drf.sbc = p ? catByHint(p.h) : ''; return render(); }
  if (f === 'bfpre') { drf.bfpre = t.value; drf.bfn = t.value && t.value !== '__outro' ? t.value : ''; return render(); }
  if (/^sb[tnvdcpa]$/.test(f)) { const x = S.subs.find(q => q.id === t.dataset.id); if (x) { if (f === 'sbt') x.tipo = t.value; else if (f === 'sbn') x.nome = t.value; else if (f === 'sbv') x.valor = +t.value; else if (f === 'sbd') x.dia = +t.value || ''; else if (f === 'sbc') x.cat = t.value; else if (f === 'sbp') x.pag = t.value; else x.ativo = t.checked; save(); } return render(); }
  if (f.startsWith('gd_')) { gd[f.slice(3)] = t.value; return render(); }
  if (f.startsWith('pl_')) { plan[f.slice(3)] = t.value; return render(); }
  const g = S.dash.find(x => x.id === t.dataset.id), c = cat(t.dataset.id), i = M(mi).inst.find(x => x.id === t.dataset.id), s = S.sim.itens.find(x => x.id === t.dataset.id);
  if (f === 'saldo') M(mi).saldo = +t.value;
  else if (f === 'pago') i.pago = t.checked;
  else if (f === 'cname') c.name = t.value;
  else if (f === 'ccolor') c.color = t.value;
  else if (f === 'csave') c.saving = t.checked;
  else if (f === 'rinicial') S.res.inicial = +t.value;
  else if (f === 'sentrada') S.sim.entrada = +t.value;
  else if (f === 'son') s.on = t.checked;
  else if (f === 'q1' || f === 'q2' || f === 'vsem') M(mi)[f] = +t.value;
  else if (f === 'nsem') M(mi).nsem = t.value === '' ? undefined : +t.value;
  else if (f === 'pname') { const n = +t.dataset.id, old = S.pags[n], nv = t.value.trim() || old; YRS().forEach(y => MES.forEach((_, i) => [...MY(y, i).tx, ...MY(y, i).inst].forEach(x => { if (x.pag === old) x.pag = nv; }))); S.subs.forEach(x => { if (x.pag === old) x.pag = nv; }); fPag = fPag.map(v => v === old ? nv : v); S.pags[n] = nv; }
  else if (f === 'gtitle') g.title = t.value;
  else if (f === 'gtype') g.type = t.value;
  else if (f === 'glbl') g.lbl = t.value;
  else if (f === 'climite') c.limite = t.value === '' ? undefined : +t.value;
  else if (f === 'cdcolor') S.cards[+t.dataset.id].color = t.value;
  else if (f === 'cdname') { const c = S.cards[+t.dataset.id], old = c.name, n = t.value.trim(); if (n) { c.name = n; Object.keys(S.parcCard).forEach(k => { if (S.parcCard[k] === old) S.parcCard[k] = n; }); } }
  else if (f === 'parcard') { const k = decodeURIComponent(t.dataset.id); if (t.value) S.parcCard[k] = t.value; else delete S.parcCard[k]; }
  else if (f === 'simmes') simMi = +t.value;
  else if (f === 'gmetric') g.metric = t.value;
  else if (f === 'gfrom') { g.from = +t.value; g.to = Math.max(g.to, g.from); }
  else if (f === 'gto') { g.to = +t.value; g.from = Math.min(g.from, g.to); }
  else if (f === 'gm1') g.m1 = +t.value;
  else if (f === 'gm2') g.m2 = +t.value;
  else if (f === 'gya') g.ya = +t.value;
  else if (f === 'gmb') g.mb = +t.value;
  else if (f === 'gyb') g.yb = +t.value;
  else if (f === 'gwide') g.wide = +t.checked;
  else if (f === 'gcat') g.cats = t.checked ? [...g.cats, t.dataset.c] : g.cats.filter(x => x !== t.dataset.c);
  save(); render();
};
$('#nav').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.m !== undefined) { mi = +b.dataset.m; view = 'mes'; }
  else if (b.dataset.t) { open = !open; if (open) view = 'mes'; }
  else view = b.dataset.v;
  if (view === 'share' && user) loadShared().then(render);
  if (!b.dataset.t) $('#side').classList.remove('show');
  render();
};
$('#main').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pw') ACT.login(); });
document.querySelectorAll('.bsw').forEach(b => b.onclick = () => bmenu(b));
document.addEventListener('click', e => { if (!e.target.closest('#bmenu,.bsw')) $('#bmenu').hidden = true; });
$('#bmenu').onclick = async e => {
  const o = e.target.closest('[data-own]'), r = e.target.closest('[data-ren]'), x = e.target.closest('[data-sh]'), y = e.target.closest('[data-yr]'), m = $('#bmenu');
  if (y) { YR = +y.dataset.yr; simMi = undefined; mi = Math.max(0, ACTM()); m.hidden = true; render(); return; }
  if (r) {
    const id = r.dataset.ren, n = (prompt('Nome da base:', bnames[id]) || '').trim(); if (!n) return;
    try { await fb.setDoc(dref(user.uid, id), { nome: n }, { merge: true }); bnames[id] = n; if (id === curId) (viewing ? mine : S).nome = n; } catch (er) { alert(ERR(er)); }
    m.hidden = true; side();
  } else if (o || x) { m.hidden = true; $('#side').classList.remove('show'); if (o) openOwn(o.dataset.own); else openShared(shared[+x.dataset.sh]); }
};
let hl = [];
const hlClear = () => { hl.forEach(el => el.classList.remove('hl', 'hc')); hl = []; };
$('#main').onmouseover = e => {
  const td = e.target.closest('.cgt td'); hlClear(); if (!td) return;
  const tb = td.closest('table'), i = td.cellIndex;
  hl = [...td.parentElement.cells, ...[...tb.rows].map(r => r.cells[i]).filter(Boolean)];
  hl.forEach(el => el.classList.add('hl')); td.classList.add('hc');
};
$('#main').onmouseout = e => { if (!e.relatedTarget?.closest?.('.cgt')) hlClear(); };
$('#burger').onclick = () => $('#side').classList.toggle('show');
$('#bd').onclick = () => $('#side').classList.remove('show');

$('#main').ondblclick = e => {
  cmClose();
  const td = e.target.closest('td[data-e]'); if (viewing || !td || td.querySelector('input,select')) return;
  const [kind, k, id] = td.dataset.e.split(':'), x = (kind === 'tx' ? M(mi).tx : kind === 'inst' ? M(mi).inst : S.sim.itens).find(r => r.id === id); if (!x) return;
  const el = document.createElement(k === 'pag' || k === 'cat' ? 'select' : 'input');
  if (k === 'pag') el.innerHTML = S.pags.map(p => `<option>${esc(p)}</option>`).join('');
  else if (k === 'cat') el.innerHTML = S.cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  else { el.type = k === 'date' ? 'date' : k === 'valor' ? 'number' : 'text'; if (k === 'valor') el.step = '0.01'; }
  el.value = x[k] ?? ''; el.style.maxWidth = '100%'; td.textContent = ''; td.append(el); el.focus();
  let fin = false;
  const done = ok => { if (fin) return; fin = true; if (ok) { x[k] = k === 'valor' ? +el.value || 0 : el.value; save(); } render(); };
  el.onblur = () => done(true); el.onchange = () => el.tagName === 'SELECT' && done(true);
  el.onkeydown = ev => { if (ev.key === 'Enter') done(true); if (ev.key === 'Escape') done(false); };
};
$('#main').oninput = e => {
  const t = e.target, p = t.dataset.id && $('#pv_' + t.dataset.id);
  if (t.id && !t.dataset.f && /^(INPUT|SELECT)$/.test(t.tagName) && !/^(em|pw|nm)$/.test(t.id)) drf[t.id] = t.value;
  if (t.dataset.f?.startsWith('pl_')) { plan[t.dataset.f.slice(3)] = t.value; const r = $('#plr'); if (r) r.innerHTML = planRes(); return; }
  if (!p) return;
  if (t.dataset.f === 'ccolor') p.style.background = t.value; else if (t.dataset.f === 'cname') p.textContent = t.value || '—';
};
// ---------- lançamento rápido por texto ----------
const nz = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const STOP = new Set(['de', 'do', 'da', 'no', 'na', 'com', 'em', 'para', 'pra', 'por', 'pelo', 'pela', 'o', 'a', 'um', 'uma', 'paguei', 'gastei', 'comprei', 'foi', 'deu', 'reais', 'real', 'e', 'via', 'pago', 'paga']);
const PREP = new Set(['no', 'na', 'com', 'via', 'em', 'pelo', 'pela', 'de', 'por', 'pago', 'paga']);
const ALIAS = [['credito', ['cartao', 'de', 'credito']], ['debito', ['cartao', 'de', 'debito']], ['credito', ['cartao', 'credito']], ['debito', ['cartao', 'debito']],
  ['credito', ['credito']], ['credito', ['cred']], ['credito', ['cc']], ['debito', ['debito']], ['debito', ['deb']], ['pix', ['pix']],
  ['dinheiro', ['dinheiro']], ['dinheiro', ['especie']], ['dinheiro', ['cash']], ['transfer', ['transferencia']], ['transfer', ['transf']], ['transfer', ['ted']], ['transfer', ['doc']],
  ['boleto', ['boleto']], ['credito', ['cartao']]];
const DICT = { transporte: 'uber 99 taxi onibus metro gasolina combustivel estacionamento pedagio passagem trem bilhete', alimentacao: 'mercado supermercado ifood restaurante lanche almoco jantar cafe padaria pizza hamburguer acai sorvete feira marmita comida',
  lazer: 'cinema netflix spotify bar balada show jogo steam festa streaming ingresso teatro', vestuario: 'roupa camisa camiseta tenis sapato calca vestido bermuda jaqueta meia',
  contas: 'luz agua internet aluguel condominio claro vivo tim telefone gas energia celular', saude: 'farmacia remedio medico consulta dentista exame' };
const WD = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 };
const NUM = /^(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)$/;
const toNum = t => /,/.test(t) ? parseFloat(t.replace(/\./g, '').replace(',', '.')) : /^\d{1,3}(\.\d{3})+$/.test(t) ? parseFloat(t.replace(/\./g, '')) : parseFloat(t);
const p2 = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const dim = (y, m) => new Date(y, m, 0).getDate();
function histScore(words) {
  const sc = {}, ps = {};
  YRS().map(MO).forEach(ms => Object.values(ms).forEach(m => (m.tx || []).forEach(x => {
    const ws = nz(x.desc).split(/\s+/); const hit = words.filter(w => ws.includes(w)).length;
    if (hit) { sc[x.cat] = (sc[x.cat] || 0) + hit; ps[x.pag] = (ps[x.pag] || 0) + hit; }
  })));
  const top = o => Object.entries(o).sort((p, q) => q[1] - p[1])[0]?.[0];
  return { cat: top(sc), pag: top(ps) };
}
function qparse(raw) {
  const tk = String(raw || '').trim().split(/\s+/).filter(Boolean), n = tk.map(w => nz(w).replace(/[.,;:!?()]+$/, '').replace(/^\(+/, '')), used = new Set(), now = new Date();
  const free = i => i >= 0 && i < tk.length && !used.has(i), use = (a, b = a) => { for (let i = a; i <= b; i++) used.add(i); };
  let date = null, pag = null, cid = null, valor = null;
  // data
  for (let i = 0; i < tk.length && !date; i++) {
    if (!free(i)) continue; const w = n[i]; let m;
    if (w === 'hoje') { date = dstr(now); use(i); }
    else if (w === 'ontem' || w === 'anteontem' || w === 'amanha') { const d = new Date(now); d.setDate(d.getDate() + (w === 'ontem' ? -1 : w === 'anteontem' ? -2 : 1)); date = dstr(d); use(i); }
    else if (w === 'dia' && free(i + 1) && /^\d{1,2}$/.test(n[i + 1]) && +n[i + 1] >= 1 && +n[i + 1] <= dim(now.getFullYear(), now.getMonth() + 1)) { date = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(+n[i + 1])}`; use(i, i + 1); }
    else if ((m = w.match(/^(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?$/)) && +m[2] >= 1 && +m[2] <= 12) {
      const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : now.getFullYear();
      if (+m[1] >= 1 && +m[1] <= dim(y, +m[2])) { date = `${y}-${p2(+m[2])}-${p2(+m[1])}`; use(i); }
    } else if (WD[w.replace(/-feira$/, '')] !== undefined) {
      const d = new Date(now); d.setDate(d.getDate() - ((now.getDay() - WD[w.replace(/-feira$/, '')] + 7) % 7)); date = dstr(d); use(i);
      if (free(i + 1) && /^(passad[oa]|feira)$/.test(n[i + 1])) use(i + 1);
    }
  }
  // pagamento: nomes cadastrados primeiro, depois apelidos (pix, crédito, débito, dinheiro...)
  const hit = (seq, i) => seq.every((w, k) => free(i + k) && n[i + k] === w);
  const takePrep = i => { if (free(i - 1) && PREP.has(n[i - 1])) use(i - 1); };
  for (const p of S.pags) { const pt = nz(p).split(/\s+/).filter(Boolean); for (let i = 0; i < tk.length && !pag; i++) if (pt.length && hit(pt, i)) { pag = p; takePrep(i); use(i, i + pt.length - 1); } }
  if (!pag) for (let i = 0; i < tk.length && !pag; i++) for (const [kind, seq] of [...ALIAS].sort((a, b) => b[1].length - a[1].length)) {
    const real = S.pags.find(p => nz(p).includes(kind)); if (real && hit(seq, i)) { pag = real; takePrep(i); use(i, i + seq.length - 1); break; }
  }
  // valor
  const cands = [];
  for (let i = 0; i < tk.length; i++) {
    if (!free(i)) continue; const w = n[i];
    if ((w === 'r$' || w === 'rs') && free(i + 1) && NUM.test(n[i + 1])) cands.push({ i, j: i + 1, v: n[i + 1], mk: true });
    else { const s2 = w.replace(/^r\$/, ''); if (NUM.test(s2)) cands.push({ i, j: i, v: s2, mk: w.startsWith('r$') || /^(reais|real|conto|contos|pila|pilas)$/.test(n[i + 1] || '') }); }
  }
  const c = cands.find(x => x.mk) || cands[cands.length - 1];
  if (c) { valor = toNum(c.v); use(c.i, c.j); if (free(c.j + 1) && /^(reais|real|conto|contos|pila|pilas)$/.test(n[c.j + 1])) use(c.j + 1); }
  // categoria: nome citado > histórico > palavras comuns > padrão
  for (let i = 0; i < tk.length && !cid; i++) { if (!free(i)) continue; const k = S.cats.find(x => nz(x.name) === n[i]); if (k) { cid = k.id; use(i); } }
  const rest = tk.map((w, i) => i).filter(i => free(i)), words = rest.map(i => n[i]).filter(w => w.length >= 3 && !STOP.has(w));
  const h = histScore(words);
  if (!cid && h.cat && cat(h.cat)) cid = h.cat;
  if (!cid) for (const [key, list] of Object.entries(DICT)) { if (words.some(w => list.split(' ').includes(w))) { const k = S.cats.find(x => nz(x.name).startsWith(key)); if (k) { cid = k.id; break; } } }
  if (!cid) cid = (S.cats.find(x => nz(x.name) === 'outros') || S.cats.find(x => !x.saving) || S.cats[0])?.id;
  if (!pag) pag = (h.pag && S.pags.includes(h.pag)) ? h.pag : (S.pags.find(p => nz(p) === 'pix') || S.pags[0]);
  let d = rest.slice(); while (d.length && STOP.has(n[d[0]])) d.shift(); while (d.length && STOP.has(n[d[d.length - 1]])) d.pop();
  let desc = d.map(i => tk[i]).join(' '); desc = desc ? desc[0].toUpperCase() + desc.slice(1) : (cat(cid)?.name || '');
  return { valor, desc: raw && String(raw).trim() ? desc : '', pag, cat: cid, date: date || dstr(now) };
}
const qEl = id => document.getElementById(id);
function toast(t) { const e = qEl('qktoast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, 3500); }
document.body.insertAdjacentHTML('beforeend', `<button id="qkf" aria-label="Lançamento rápido" title="Lançamento rápido (atalho: tecla /)">⚡</button>
<div id="qkm" hidden><div class="qb"><div class="bar"><h2 class="hg" style="margin:0">⚡ Lançamento rápido</h2><button class="x" id="qkx" aria-label="Fechar">✕</button></div>
<input id="qkt" autocomplete="off" placeholder="Ex.: Uber 25 pix · pix mercado 150 ontem · almoço 32,50 crédito dia 12">
<small class="qh">Entendo valor, descrição, pagamento (PIX, crédito, débito, dinheiro…), data (hoje, ontem, dia 12, 12/11, sábado) e a categoria pelo seu histórico. Revise os campos antes de adicionar.</small>
<small class="qh">Lança no mês ativo: <b id="qkam" style="color:var(--g)"></b></small>
<div class="qg"><label>Data<input id="qkd" type="date"></label><label>Valor<input id="qkv" type="number" step="0.01"></label><label class="qw">Descrição<input id="qkn"></label><label>Pagamento<select id="qkg"></select></label><label>Categoria<select id="qkc"></select></label></div>
<div class="row" style="margin:12px 0 0"><button class="b" id="qka">Adicionar</button><button class="x" id="qkcl">Cancelar</button></div></div></div><div id="qktoast" hidden></div>`);
function qFill() {
  const r = qparse(qEl('qkt').value);
  qEl('qkd').value = r.date; qEl('qkv').value = r.valor ?? ''; qEl('qkn').value = r.desc;
  if (r.pag) qEl('qkg').value = r.pag; if (r.cat) qEl('qkc').value = r.cat;
}
function qOpen() {
  if (viewing || (fb && !user) || locked()) return;
  qEl('qkg').innerHTML = S.pags.map(p => `<option>${esc(p)}</option>`).join('');
  qEl('qkc').innerHTML = S.cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  qEl('qkam').textContent = MES[Math.max(0, ACTM())] + ' ' + YR;
  qEl('qkt').value = ''; qFill(); qEl('qkm').hidden = false; setTimeout(() => qEl('qkt').focus(), 30);
}
const qClose = () => { qEl('qkm').hidden = true; };
function qAdd() {
  const v = +qEl('qkv').value; if (!(v > 0)) return alert('Não encontrei o valor. Ex.: "Uber 25 pix".');
  const date = qEl('qkd').value || todayStr(), am = Math.max(0, ACTM());
  M(am).tx.push({ id: uid(), date, valor: v, pag: qEl('qkg').value, cat: qEl('qkc').value, desc: qEl('qkn').value.trim() });
  save(); qClose(); render(); toast(`Adicionado em ${MES[am]}: ${brl(v)} · ${qEl('qkn').value.trim() || cat(qEl('qkc').value)?.name || ''}`);
}
qEl('qkf').onclick = qOpen; qEl('qkx').onclick = qClose; qEl('qkcl').onclick = qClose; qEl('qka').onclick = qAdd; qEl('qkt').oninput = qFill;
qEl('qkm').onclick = e => { if (e.target.id === 'qkm') qClose(); };
qEl('qkm').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); qAdd(); } else if (e.key === 'Escape') qClose(); };
document.addEventListener('keydown', e => { const a = document.activeElement; if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.isContentEditable && !e.ctrlKey && !e.metaKey) { e.preventDefault(); qOpen(); } });
Chart.defaults.color = '#8a8a8a';
Chart.defaults.borderColor = '#262626';
render();
initFb();

// ---------- toque numa parcela (celular) ----------
function tipShow(el, t) {
  let b = document.getElementById('tip'); if (!b) { b = document.createElement('div'); b.id = 'tip'; document.body.appendChild(b); }
  b.textContent = t; b.hidden = false; const r = el.getBoundingClientRect();
  b.style.left = Math.max(8, Math.min(r.left + r.width / 2 - b.offsetWidth / 2, innerWidth - b.offsetWidth - 8)) + 'px';
  b.style.top = Math.max(8, r.top - b.offsetHeight - 8) + 'px';
  clearTimeout(tipShow.t); tipShow.t = setTimeout(() => { b.hidden = true; }, 3500);
}
$('#main').addEventListener('click', e => { const sp = e.target.closest('.gbar span'); if (sp && innerWidth < 720 && sp.title) tipShow(sp, sp.title + (/R\$/.test(sp.title) ? '' : ' · valor ainda não lançado')); });
addEventListener('scroll', () => { const b = document.getElementById('tip'); if (b) b.hidden = true; }, true);

// ---------- calculadora ----------
function cEval(src) {
  const t = String(src).replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.');
  const tk = t.match(/\d*\.?\d+|\d+\.?|[-+*/()]/g), bad = () => { throw new Error('x'); };
  if (!tk || tk.join('') !== t) bad();
  let p = 0; const peek = () => tk[p], nxt = () => tk[p++];
  const ex = () => { let v = tm(); while (peek() === '+' || peek() === '-') { const o = nxt(), r = tm(); v = o === '+' ? v + r : v - r; } return v; };
  const tm = () => { let v = fc(); for (;;) { const o = peek(); if (o === '*' || o === '/') { nxt(); const r = fc(); if (o === '/' && r === 0) bad(); v = o === '*' ? v * r : v / r; } else if (o === '(') v *= fc(); else break; } return v; };
  const fc = () => { const o = peek(); if (o === '-') { nxt(); return -fc(); } if (o === '+') { nxt(); return fc(); } if (o === '(') { nxt(); const v = ex(); if (nxt() !== ')') bad(); return v; } if (o === undefined || !/^[\d.]/.test(o)) bad(); nxt(); const v = parseFloat(o); if (isNaN(v)) bad(); return v; };
  const v = ex(); if (p < tk.length) bad(); return Math.round(v * 1e10) / 1e10;
}

const CLH = 'fin_calc_hist', COPS = '+−×÷';
let cEx = '', cDone = false, cLast = null, cShowH = false, cBad = false, cHist = [];
try { cHist = JSON.parse(localStorage.getItem(CLH)) || []; } catch (e) { cHist = []; }
const cTry = x => { try { return cEval(x); } catch (e) { return null; } };
const fN = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 10 });
const cDisp = x => x.replace(/\./g, ',');
const cStr = v => (Math.abs(v) >= 1e21 ? String(v) : v.toFixed(10).replace(/\.?0+$/, '')).replace('-', '−');
const CK = [['C', 'C', 'fn'], ['⌫', 'B', 'fn'], ['(', '(', 'fn'], [')', ')', 'fn'], ['7', '7'], ['8', '8'], ['9', '9'], ['÷', '÷', 'op'], ['4', '4'], ['5', '5'], ['6', '6'], ['×', '×', 'op'], ['1', '1'], ['2', '2'], ['3', '3'], ['−', '−', 'op'], ['0', '0'], [',', '.'], ['=', '=', 'eq'], ['+', '+', 'op'], ['Registrar Cálculo', 'R', 'rg']];
document.body.insertAdjacentHTML('beforeend', `<button id="clf" aria-label="Calculadora" title="Calculadora">🔢</button>
<div id="clm" hidden><div class="clh"><b>🔢 Calculadora</b><span><button class="x" id="clhb">🕘 Histórico</button><button class="x" id="clx" aria-label="Fechar">✕</button></span></div>
<div class="cld"><div id="cle"></div><div id="clr"></div></div><div id="clhist" hidden></div>
<div class="clk" id="clk">${CK.map(([l, k, c]) => `<button data-k="${k}" class="${c || ''}">${l}</button>`).join('')}</div></div>`);
const clq = id => document.getElementById(id);
const cHistHtml = () => cHist.length ? `<div class="clhd"><small>${cHist.length} registrada${cHist.length > 1 ? 's' : ''}</small><button class="x" data-hc="1">Limpar tudo</button></div>` + cHist.map((h, i) => `<div class="clhi"><div><small>${esc(h.e)} =</small><b>${fN(h.r)}</b></div><span><button class="x" data-hu="${i}" title="Usar o resultado">↩</button><button class="x" data-hd="${i}" title="Apagar">✕</button></span></div>`).join('') : '<p style="color:var(--mut)">Nenhuma conta registrada. Use o botão Registrar Cálculo.</p>';
function cDraw() {
  const has = /[+−×÷()]/.test(cEx.replace(/^−/, '')), v = cTry(cEx);
  clq('cle').textContent = cDone && cLast ? cDisp(cLast.e) + ' =' : cDisp(cEx) || '0';
  clq('clr').textContent = cBad ? 'Conta inválida' : cDone && cLast ? fN(cLast.r) : v !== null && has ? '= ' + fN(v) : '';
  clq('clhist').hidden = !cShowH; clq('clk').hidden = cShowH; clq('clhb').textContent = cShowH ? '⬅ Teclado' : '🕘 Histórico';
  if (cShowH) clq('clhist').innerHTML = cHistHtml();
}
function cReg() {
  let e, r;
  if (cDone && cLast) ({ e, r } = cLast);
  else { e = cEx; r = cTry(cEx); if (r === null || !/[+−×÷()]/.test(cEx.replace(/^−/, ''))) return toast('Faça uma conta para registrar.'); }
  const de = cDisp(e); if (cHist[0] && cHist[0].e === de && cHist[0].r === r && Date.now() - cHist[0].t < 3000) return;
  cHist.unshift({ e: de, r, t: Date.now() }); cHist = cHist.slice(0, 100); localStorage.setItem(CLH, JSON.stringify(cHist)); toast(`Registrado: ${de} = ${fN(r)}`);
}
function cPress(k) {
  cBad = false; const last = cEx.slice(-1), isOp = c => COPS.includes(c);
  if (/\d/.test(k) || k === '.' || k === '(') {
    if (cDone) { cEx = ''; cDone = false; }
    if (k === '.') { const seg = cEx.split(/[+−×÷()]/).pop(); if (seg.includes('.')) return; if (seg === '') k = '0.'; }
    if ((/\d/.test(k) || k === '(') && cEx.slice(-1) === ')') cEx += '×';
    cEx += k;
  } else if (k === ')') { if ((cEx.match(/\(/g) || []).length > (cEx.match(/\)/g) || []).length && last && !isOp(last) && last !== '(') cEx += ')'; }
  else if (isOp(k)) {
    cDone = false;
    if (!cEx) { if (k === '−') cEx = '−'; }
    else if (last === '(') { if (k === '−') cEx += k; }
    else if (isOp(last)) { if (k === '−' && (last === '×' || last === '÷')) cEx += k; else cEx = cEx.slice(0, -1) + k; }
    else cEx += k;
  } else if (k === 'C') { cEx = ''; cDone = false; cLast = null; }
  else if (k === 'B') { if (cDone) { cEx = ''; cDone = false; } else cEx = cEx.slice(0, -1); }
  else if (k === '=') { if (cEx && !cDone) { const v = cTry(cEx); if (v === null) cBad = true; else { cLast = { e: cEx, r: v }; cEx = cStr(v); cDone = true; } } }
  else if (k === 'R') cReg();
  cDraw();
}
clq('clf').onclick = () => { const m = clq('clm'); m.hidden = !m.hidden; if (!m.hidden) cDraw(); };
clq('clx').onclick = () => { clq('clm').hidden = true; };
clq('clhb').onclick = () => { cShowH = !cShowH; cDraw(); };
clq('clm').onclick = e => {
  const k = e.target.closest('[data-k]'), u = e.target.closest('[data-hu]'), d = e.target.closest('[data-hd]'), c = e.target.closest('[data-hc]');
  if (k) cPress(k.dataset.k);
  else if (u) { cEx = cStr(cHist[+u.dataset.hu].r); cDone = false; cShowH = false; cDraw(); }
  else if (d) { cHist.splice(+d.dataset.hd, 1); localStorage.setItem(CLH, JSON.stringify(cHist)); cDraw(); }
  else if (c && confirm('Apagar todo o histórico da calculadora?')) { cHist = []; localStorage.setItem(CLH, '[]'); cDraw(); }
};
document.addEventListener('keydown', e => {
  const m = clq('clm'); if (m.hidden || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
  if (e.key === 'Escape') { m.hidden = true; return; }
  const k = ({ '*': '×', '/': '÷', '-': '−', x: '×', X: '×', ',': '.', Enter: '=', Backspace: 'B', Delete: 'C', c: 'C', C: 'C' })[e.key] || e.key;
  if (/^[0-9.+−×÷()=BC]$/.test(k)) { e.preventDefault(); e.stopPropagation(); cPress(k); }
}, true);

// ---------- calendário ----------
let cvY = new Date().getFullYear(), cvM = new Date().getMonth(), cvD = null;
document.body.insertAdjacentHTML('beforeend', '<button id="caf" aria-label="Calendário" title="Calendário">📅</button><div id="cam" hidden></div>');
function calDraw() {
  const p = n => String(n).padStart(2, '0'), pre = `${cvY}-${p(cvM + 1)}-`, dim = new Date(cvY, cvM + 1, 0).getDate(), now = new Date();
  const tx = YRS().flatMap(y => MES.flatMap((_, i) => MO(y)[i]?.tx || [])).filter(x => (x.date || '').startsWith(pre));
  const day = d => ({ t: tx.filter(x => +x.date.slice(8) === d), s: (S.subs || []).filter(x => x.ativo !== false && +x.dia >= 1 && Math.min(+x.dia, dim) === d), f: fat.filter(x => x.day === d) });
  const fat = faturas(cvY, cvM);
  const cells = Array(new Date(cvY, cvM, 1).getDay()).fill('<i></i>').concat(Array.from({ length: dim }, (_, i) => {
    const d = i + 1, k = day(d), today = now.getFullYear() === cvY && now.getMonth() === cvM && now.getDate() === d;
    return `<button data-d="${d}" class="${today ? 'td' : ''} ${cvD === d ? 'sel' : ''}">${d}<span>${k.t.length ? '<u class="r"></u>' : ''}${k.s.some(x => x.tipo !== 'ben') ? '<u class="bl"></u>' : ''}${k.s.some(x => x.tipo === 'ben') ? '<u class="gr2"></u>' : ''}${k.f.length ? '<u class="yl"></u>' : ''}</span></button>`;
  }));
  const k = cvD ? day(cvD) : null, row = (n, v) => `<div class="n7"><b>${esc(n)}</b><em>${brl(v || 0)}</em></div>`;
  $('#cam').innerHTML = `<div class="clh"><button class="x" data-mv="-1">‹</button><b>${MES[cvM]} ${cvY}</b><button class="x" data-mv="1">›</button><button class="x" data-cx="1" aria-label="Fechar">✕</button></div>
  <div class="calg">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<small>${x}</small>`).join('')}${cells.join('')}</div>
  <small class="leg"><u class="r"></u> gasto <u class="bl"></u> assinatura <u class="gr2"></u> benefício <u class="yl"></u> fatura</small>
  ${k ? `<div class="cald">${k.f.map(x => row('Fatura ' + x.name, x.total)).join('')}${k.s.map(x => row((x.tipo === 'ben' ? 'Benefício · ' : 'Assinatura · ') + x.nome, x.valor)).join('')}${k.t.map(x => row(x.desc || cat(x.cat)?.name || 'Gasto', x.valor)).join('') || (k.s.length || k.f.length ? '' : '<small>Nada neste dia.</small>')}</div>` : ''}`;
}
$('#caf').onclick = () => { const m = $('#cam'); m.hidden = !m.hidden; if (!m.hidden) { $('#clm').hidden = true; calDraw(); } };
$('#clf').addEventListener('click', () => { $('#cam').hidden = true; });
$('#cam').onclick = e => {
  const d = e.target.closest('[data-d]'), v = e.target.closest('[data-mv]');
  if (e.target.closest('[data-cx]')) { $('#cam').hidden = true; return; }
  if (d) cvD = +d.dataset.d; else if (v) { const n = new Date(cvY, cvM + +v.dataset.mv, 1); cvY = n.getFullYear(); cvM = n.getMonth(); cvD = null; } else return;
  calDraw();
};
