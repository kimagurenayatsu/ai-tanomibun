'use strict';
const app = document.getElementById('app');
const homeBtn = document.getElementById('home');
const dlg = document.getElementById('leave');

// 答えはこの変数の中だけ。どこにも送らず、保存もしない
let cur = null;        // { id, sid, ans:{番号: 文字 or 配列}, checks:[], checkedFor:'' }
let sid = 0;
let view = { s: 'home' };
let depth = 0;

const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(x => x != null && x !== false));
  return e;
};
const icon = c => { const s = el('span', { class: 'ico', 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24">${c.icon}</svg>`; return s; };
const item = () => ITEMS.find(i => i.id === cur.id);
const steps = () => [...item().q, ASK];
const filled = v => Array.isArray(v) ? v.length > 0 : !!(v && v.trim());
const show = v => Array.isArray(v) ? v.join('、') : v.trim();

// ---- 個人情報らしい文字の確認。「置きかえる」か「大丈夫」を選ぶまで pending に残る
const skipKind = i => steps()[i].k === '会社名' ? '会社名' : null;   // 企業調べの会社名は、聞いているので対象外
const hitsOf = i => {
  const v = cur.ans[i], opts = steps()[i].o || [];
  return [v].flat().filter(x => x && !opts.includes(x)).flatMap(x => findPrivate(x, skipKind(i)));
};
const isOk = h => cur.okd.includes(h.kind + h.text);
const pending = i => hitsOf(i).filter(h => !isOk(h));

// ---- 頼み文を組み立てる。f:true は自分の答えが入った部分
function build() {
  const it = item(), qs = it.q, out = [];
  const add = (t, f, i) => out.push({ t, f: !!f, i });
  add(it.intro + '\n');
  // 自由に書いた答えも、人数や時間などの条件と同じ所に並べる。長い文章や改行のある文章は、見出しを付けて条件のすぐ下に置く
  const isLong = (q, v) => q.big && filled(v) && (v.trim().includes('\n') || v.trim().length > 100);
  const rows = qs.map((q, i) => ({ q, i, v: cur.ans[i] })).filter(({ q, v }) => q.big || filled(v));
  const lines = rows.filter(({ q, v }) => !isLong(q, v));
  if (lines.length) add('\n');
  for (const { q, i, v } of lines) {
    add(`・${q.k}：`);
    if (filled(v)) add(show(v), 1, i); else add('このあと伝えます。まず質問してください。');
    add('\n');
  }
  for (const { q, i, v } of rows.filter(({ q, v }) => isLong(q, v))) { add(`\n【${q.k}】\n`); add(show(v), 1, i); add('\n'); }
  add('\n【お願い】\n');
  it.rules.forEach(r => add(`・${r}\n`));
  const a = cur.ans[qs.length];
  add('・'); add(ASK_TEXT[a] || ASK_TEXT['おまかせ'], !!a && a !== 'おまかせ'); add('\n');
  add(`・${NO_GUESS}`);
  return out;
}
const promptText = () => build().map(x => x.t).join('');

// ---- 画面の移動。スマホの「戻る」操作でも1つ前の画面に戻る
function go(v) {
  view = v; depth++;
  history.pushState({ v, depth, sid }, '');
  render();
}
function back() { if (depth > 0) history.back(); else { view = { s: 'home' }; render(); } }
addEventListener('popstate', e => {
  const st = e.state;
  if (!st) { view = { s: 'home' }; depth = 0; }
  else { depth = st.depth; view = st.v; }
  if (['q', 'slip', 'done'].includes(view.s) && (!cur || st.sid !== sid)) {
    view = { s: 'home' }; history.replaceState({ v: view, depth, sid }, '');
  }
  if (dlg.open) dlg.close();
  render();
});
function start(id) {
  if (!cur || cur.id !== id) { sid++; cur = { id, ans: {}, checks: [], checkedFor: '', okd: [], names: {} }; }
  go({ s: 'q', n: 0 });
}
function goHome() { cur = null; sid++; go({ s: 'home' }); }
homeBtn.addEventListener('click', () => {
  if (['q', 'slip', 'done'].includes(view.s)) dlg.showModal(); else goHome();
});
document.getElementById('stay').addEventListener('click', () => dlg.close());
document.getElementById('go-home').addEventListener('click', () => { dlg.close(); goHome(); });

function render() {
  homeBtn.hidden = view.s === 'home';
  const s = { home, cat, q: question, slip, done }[view.s]();
  app.className = 's-' + view.s;
  app.replaceChildren(...[s].flat());
  scrollTo(0, 0);
  const h = app.querySelector('[data-focus]');
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  cue();
}
const foot = (...b) => el('div', { class: 'foot' }, cueBtn, b);

// 下に見えていないものがあるときだけ出す案内
const CUE = { home: ['.rows', 'つづきは下にあります'], cat: ['.rows', '下にもあります'], q: ['.opts', '下にも選択肢があります'], slip: ['.order', '下に頼み文があります'], done: ['.after', 'つづきは下にあります'] };
const cueBtn = el('button', { class: 'cue', type: 'button', hidden: true, on: { click: () => {
  const t = app.querySelector(CUE[view.s][0]);
  if (view.s === 'slip' || view.s === 'done') t.scrollIntoView({ block: 'start', behavior: calm() });
  else scrollBy({ top: innerHeight * .6, behavior: calm() });
} } });
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
function cue() {
  const t = app.querySelector(CUE[view.s][0]);
  const f = app.querySelector('.foot');
  const floor = f ? Math.min(innerHeight, f.getBoundingClientRect().top) : innerHeight;
  const r = t && t.getBoundingClientRect();
  // 頼み文は長いので、書き出しが見えていれば案内を消す
  cueBtn.hidden = !t || (view.s === 'slip' ? r.top + 130 : r.bottom) <= floor + 12;
  cueBtn.textContent = CUE[view.s][1];
}
addEventListener('scroll', cue, { passive: true });
addEventListener('resize', cue);
const backBtn = () => el('button', { class: 'btn', type: 'button', on: { click: back } }, 'もどる');
const row = (name, desc, fn, extra, ic) => el('li', {}, el('button', { class: 'row', type: 'button', on: { click: fn } },
  ic, el('span', { class: 'row-t' }, el('b', {}, name, extra ? el('i', { class: 'tag' }, extra) : null), desc ? el('small', {}, desc) : null)));

function home() {
  return [
    el('div', { class: 'hero' },
      el('h1', { 'data-focus': true }, 'AIになんて言えばいい？'),
      el('p', {}, '選んでいくだけで、AIにそのまま貼れる頼み文ができます。')),
    el('section', { class: 'paper' },
      el('h2', { class: 'paper-h' }, '何を手伝ってほしい？'),
      el('ul', { class: 'rows' }, CATS.map(c => row(c.name, c.desc, () => c.id === 'free' ? start('free') : go({ s: 'cat', c: c.id }), null, icon(c))))),
    el('p', { class: 'note' }, '無料、登録なし。書いた内容はどこにも送らず、画面を閉じると消えます。使われた回数や、どのサイトから来たかだけを、個人がわからない形で数えています。'),
    el('p', { class: 'note' }, 'AIがはじめての人は、', el('a', { href: 'https://kimagurenayatsu.github.io/hajimete-ai/', target: '_blank', rel: 'noopener' }, 'はじめてのAI'), 'で安全な使い方から学べます。'),
    el('p', { class: 'to-box' }, el('a', { href: 'https://kimagurenayatsu.github.io/ai-dougubako/' }, 'ほかのAIの道具を見る（AI道具箱）')),
    el('div', { class: 'foot bare' }, cueBtn)
  ];
}
function cat() {
  const c = CATS.find(x => x.id === view.c);
  return [
    el('section', { class: 'paper' },
      el('h1', { class: 'paper-h', 'data-focus': true }, icon(c), c.name),
      el('ul', { class: 'rows two' }, ITEMS.filter(i => i.cat === c.id).map(i => row(i.name, i.desc, () => start(i.id), i.tag)))),
    foot(backBtn())
  ];
}

// 途中経過の注文票
function memo(n) {
  const st = steps();
  return el('aside', { class: 'paper memo', 'aria-label': 'ここまでの注文票' },
    el('p', { class: 'memo-h' }, el('span', {}, '注文票'), el('b', {}, item().name)),
    el('dl', {}, st.map((q, i) => {
      const v = cur.ans[i];
      return el('div', { class: i === n ? 'now' : '' }, el('dt', {}, q.k),
        el('dd', {}, filled(v) ? el('mark', {}, show(v)) : (i === n ? '記入中' : '')));
    })));
}
// 書き方の例。前の答えに合うものだけを集める
function examples(q) {
  if (typeof q.ex === 'string') return [q.ex];
  if (Array.isArray(q.ex)) return q.ex;
  const hit = [cur.ans[q.by]].flat().filter(o => q.ex[o]).flatMap(o => q.ex[o]);
  return hit.length ? hit : Object.values(q.ex).flat();
}
function exampleBox(n, q) {
  const list = examples(q), key = list.join();
  cur.ex = cur.ex || {};
  // 「表計算の関数」のように例がそろっている頼みごとは、前の質問で見ていた番号に合わせる
  if (!cur.ex[n] || cur.ex[n].key !== key) cur.ex[n] = { key, i: (cur.exAt || 0) % list.length };
  const t = el('span', {}, list[cur.ex[n].i]);
  const more = list.length > 1 ? el('button', { class: 'more-eg', type: 'button', on: { click: () => {
    cur.ex[n].i = (cur.ex[n].i + 1) % list.length; cur.exAt = cur.ex[n].i; t.textContent = list[cur.ex[n].i];
  } } }, 'ほかの例を見る') : null;
  return el('div', { class: 'eg' }, el('b', {}, '書き方の例'), t, more);
}
function question() {
  const n = view.n, st = steps(), q = st[n], v = cur.ans[n];
  const next = () => {
    if (pending(n).length) { toWarn(); return; }
    if (view.edit) back();
    else go(n + 1 < st.length ? { s: 'q', n: n + 1 } : { s: 'slip' });
  };
  const head = [
    el('p', { class: 'count' }, view.edit ? '答えを直す' : `${n + 1} / ${st.length}`),
    el('h1', { 'data-focus': true, id: 'qt' }, q.t)
  ];
  let body, nextBtn;
  if (q.o) {
    let own = null;
    const picked = () => Array.isArray(cur.ans[n]) ? cur.ans[n] : cur.ans[n] ? [cur.ans[n]] : [];
    let ownText = picked().find(x => !q.o.includes(x)) || '';
    nextBtn = el('button', { class: 'btn main', type: 'button', on: { click: next } });
    const box = el('div', { class: 'opts' + (q.o.length > 6 ? ' many' : ''), role: 'group', 'aria-labelledby': 'qt' });
    const input = el('input', { id: 'own', type: 'text', placeholder: '自分の言葉で書く', 'aria-label': '自分の言葉で書く', maxlength: 60, autocomplete: 'off' });
    input.value = ownText;
    const warn = el('div');
    const save = () => {
      const base = q.m ? q.o.filter(o => picked().includes(o)) : [];
      if (own && input.value.trim()) base.push(input.value.trim());
      cur.ans[n] = q.m ? base : base[0];
      warn.replaceChildren(...warning(input, save, n)); sync();
    };
    input.addEventListener('input', save);
    const sync = () => {
      box.querySelectorAll('button[data-o]').forEach(b => b.setAttribute('aria-pressed', picked().includes(b.dataset.o)));
      if (ownBtn) ownBtn.setAttribute('aria-pressed', !!own);
      ownWrap.hidden = !own;
      nextState(nextBtn, n);
      const d = app.querySelector('.memo'); if (d) d.replaceWith(memo(n));
    };
    q.o.forEach(o => box.append(el('button', { class: 'opt' + (q.m ? ' multi' : ''), type: 'button', 'data-o': o, on: { click: () => {
      if (q.m) {
        const p = picked(); cur.ans[n] = p.includes(o) ? p.filter(x => x !== o) : [...p, o]; sync();
      } else if (cur.ans[n] === o) { cur.ans[n] = undefined; sync(); }
      else { cur.ans[n] = o; own = null; sync(); setTimeout(() => { if (view.s === 'q' && view.n === n && cur && cur.ans[n] === o) next(); }, 260); }
    } } }, o)));
    const ownBtn = q.ask ? null : el('button', { class: 'opt own' + (q.m ? ' multi' : ''), type: 'button', on: { click: () => {
      own = own ? null : 1; save(); if (own) input.focus();
    } } }, '自分で書く');
    if (ownBtn) box.append(ownBtn);
    if (ownText) own = 1;
    const ownWrap = el('div', { class: 'own-wrap' }, input, warn);
    body = [q.m ? el('p', { class: 'hint' }, 'いくつでも選べます') : null, box, ownWrap];
    warn.replaceChildren(...warning(input, save, n));
    sync();
  } else {
    const ta = el('textarea', { id: 'w', rows: q.big ? 7 : 4, 'aria-labelledby': 'qt', placeholder: 'ひと言やメモで大丈夫' });
    ta.value = v || '';
    const warn = el('div');
    nextBtn = el('button', { class: 'btn main', type: 'button', on: { click: next } });
    const save = () => {
      cur.ans[n] = ta.value;
      warn.replaceChildren(...warning(ta, save, n));
      nextState(nextBtn, n);
      const d = app.querySelector('.memo'); if (d) d.replaceWith(memo(n));
    };
    ta.addEventListener('input', save);
    body = [
      exampleBox(n, q),
      ta, warn,
      el('p', { class: 'hint' }, '名前、住所、電話番号、パスワードは書かないでください。人の名前は「Aさん」にすると安心です。')
    ];
    save();
  }
  return [
    el('div', { class: 'split' }, el('section', { class: 'ask' }, head, body), memo(n)),
    foot(backBtn(), nextBtn)
  ];
}
// 1か所ずつ、置きかえるか、そのままにするかを選ぶ
function warning(input, after, i) {
  const hits = findPrivate(input.value, skipKind(i));
  if (!hits.length) return [];
  const left = hits.filter(h => !isOk(h)), okd = [...new Set(hits.filter(isOk).map(h => h.text))];
  const card = h => {
    const w = maskWord(h, cur.names, input.value), word = w.word || w;
    const pre = input.value.slice(Math.max(0, h.at - 6), h.at), post = input.value.slice(h.at + h.text.length, h.at + h.text.length + 6);
    return el('li', { class: 'hit' },
      el('p', {}, el('b', {}, h.kind === 'パスワードなど' ? 'パスワードや番号かも？' : `${h.kind}かも？`), el('span', { class: 'ctx' }, h.at > 6 ? '…' : '', pre, el('mark', { class: 'pin' }, h.text), post, h.at + h.text.length + 6 < input.value.length ? '…' : '')),
      el('div', { class: 'hit-btns' },
        el('button', { class: 'btn main', type: 'button', on: { click: () => {
          if (w.word) cur.names[w.base] = w.letter;
          input.value = input.value.slice(0, h.at) + word + input.value.slice(h.at + h.text.length); after();
        } } }, `「${word}」に置きかえる`),
        el('button', { class: 'btn', type: 'button', on: { click: () => { cur.okd.push(h.kind + h.text); after(); } } }, '大丈夫')));
  };
  return [el('div', { class: 'warn' + (left.length ? '' : ' calm'), role: 'status' },
    left.length ? [el('p', {}, el('b', {}, `${left.length}か所、確認してください`)), el('ul', {}, left.map(card))] : null,
    okd.length ? el('p', { class: 'okd' }, 'そのままにする文字：', okd.map(t => el('button', { class: 'undo', type: 'button', 'aria-label': `${t}をもう一度確認する`, on: { click: () => {
      cur.okd = cur.okd.filter(k => !hits.some(h => h.text === t && h.kind + h.text === k)); after();
    } } }, t, el('small', {}, '取り消す')))) : null)];
}
// 「つぎへ」の文字と動き。確認が残っている間は進めない
function nextState(btn, n) {
  const left = pending(n).length, has = filled(cur.ans[n]);
  btn.textContent = left ? `あと${left}か所 確認する` : has ? (view.edit ? '直した' : 'つぎへ') : 'とばす';
  btn.classList.toggle('main', has && !left);
  btn.classList.toggle('wait', left > 0);
}
function toWarn() { const w = app.querySelector('.warn'); if (w) w.scrollIntoView({ block: 'center', behavior: calm() }); }

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* 下の方法で試す */ }
  const t = el('textarea', { readonly: true, class: 'off' }); t.value = text;
  document.body.append(t); t.select(); t.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  t.remove(); return ok;
}

function slipBody() {
  const pre = el('div', { class: 'order-text' });
  for (const p of build()) {
    if (!p.f) { pre.append(p.t); continue; }
    const m = el('mark'); let at = 0;
    const hits = p.i == null ? [] : findPrivate(p.t, skipKind(p.i)).filter(h => !isOk(h) && pending(p.i).some(x => x.text === h.text));
    for (const h of hits) { m.append(p.t.slice(at, h.at), el('span', { class: 'pin' }, h.text)); at = h.at + h.text.length; }
    m.append(p.t.slice(at)); pre.append(m);
  }
  return pre;
}
function slip() {
  const text = promptText(), st = steps();
  if (cur.checkedFor !== text) { cur.checkedFor = text; cur.checks = []; }
  const pre = slipBody();
  // 「もどる」で確認をとばして来たときのための、最後の止め
  const bad = st.findIndex((q, i) => pending(i).length);
  const list = [...CHECKS, item().check];
  const msg = el('p', { class: 'hint', role: 'status' });
  // チェックが全部付くまでは、コピーも文字の選択もできない
  const btn = el('button', { class: 'btn copy', type: 'button', on: { click: async () => {
    if (bad >= 0) { go({ s: 'q', n: bad, edit: 1 }); return; }
    if (cur.checks.length < list.length) {
      const box = app.querySelector('.checks'); box.classList.add('miss');
      box.scrollIntoView({ block: 'center', behavior: calm() }); return;
    }
    if (await copy(text)) { countEvent(`tanomibun-copy-${cur.id}`, `頼み文をコピー：${item().name}`); go({ s: 'done' }); }
    else { msg.textContent = 'コピーできませんでした。頼み文を長押しして、選んでコピーしてください。'; msg.scrollIntoView({ block: 'center' }); }
  } } });
  const lockNote = el('p', { class: 'hint' });
  // チェックは1つずつ出す。全部付いたら1行に縮め、押すと開いて見直せる
  const box = el('section', { class: 'checks' });
  const ul = el('ul', { id: 'check-list' });
  const num = el('span', { class: 'left' });
  const undo = el('button', { class: 'step-back', type: 'button', on: { click: () => {
    if (busy) return;
    const i = now() - 1; cur.checks = cur.checks.filter(x => x !== i); sync(); lay(); boxes[i].querySelector('input').focus({ preventScroll: true });
  } } }, '1つ戻る');
  const bar = el('button', { class: 'checks-bar', type: 'button', 'aria-controls': 'check-list', on: { click: () => { if (!busy) lay(!box.classList.contains('fold')); } } });
  let busy = false;      // 続けて押しても、読まないまま次のチェックが付かないようにする
  const now = () => list.findIndex((c, i) => !cur.checks.includes(i));
  const lay = fold => {
    const n = now();
    box.classList.toggle('step', n >= 0);
    box.classList.toggle('all', n < 0);
    box.classList.toggle('fold', n < 0 && fold);
    boxes.forEach((b, i) => { b.classList.toggle('now', i === n); b.querySelector('input').checked = cur.checks.includes(i); });
    undo.hidden = n < 1;
    bar.setAttribute('aria-expanded', String(!fold));
    bar.replaceChildren(bad >= 0 ? `${list.length}つチェック済み` : '確認できました', el('span', {}, fold ? '見直す' : '閉じる'));
    if (box.isConnected) cue();
  };
  const next = () => {
    busy = true;
    setTimeout(() => {   // チェックが付いたのが見えてから進める
      const n = now(); lay(n < 0);
      box.classList.remove('miss');
      if (box.isConnected) {
        (n < 0 ? bar : boxes[n].querySelector('input')).focus({ preventScroll: true });
        if (n < 0) scrollTo({ top: 0, behavior: calm() });
      }
      setTimeout(() => { busy = false; }, 600);
    }, 450);
  };
  const sync = () => {
    const left = list.length - cur.checks.length, open = left === 0 && bad < 0;
    if (left) num.textContent = `あと${left}つ`;
    btn.classList.toggle('main', open);
    btn.style.setProperty('--p', `${cur.checks.length / list.length * 100}%`);
    btn.textContent = open ? '頼み文をコピー' : bad >= 0 ? 'ピンクの文字を確認する' : `あと${left}つチェックでコピー`;
    pre.classList.toggle('locked', !open);
    lockNote.replaceChildren(el('mark', {}, '黄色'), open ? 'が、あなたの答えが入ったところです。' : 'が、あなたの答えです。文字を選べるのは、チェックの後です。');
  };
  const boxes = list.map((c, i) => {
    const cb = el('input', { type: 'checkbox', id: 'c' + i, on: { click: e => { if (busy) e.preventDefault(); }, change: () => {
      cur.checks = cur.checks.filter(x => x !== i); if (cb.checked) cur.checks.push(i); sync();
      if (cb.checked) next(); else lay();
    } } });
    return el('li', {}, el('label', { for: 'c' + i }, cb, el('span', {}, c)));
  });
  ul.append(...boxes);
  sync(); lay(now() < 0);
  return [
    el('div', { class: 'split wide' },
      el('div', {},
        (box.append(...[
          el('h1', { 'data-focus': true }, `${list.length}つチェックすると、コピーできます`),
          bad >= 0 ? el('div', { class: 'warn' }, el('p', {}, '頼み文の', el('mark', { class: 'pin' }, 'ピンクの文字'), 'は、個人情報かもしれません。先に確認してください。'), el('button', { class: 'btn main small', type: 'button', on: { click: () => go({ s: 'q', n: bad, edit: 1 }) } }, '確認する')) : null,
          bar, el('div', { class: 'check-box' }, el('p', { class: 'step-top' }, num, undo), ul), msg].filter(Boolean)), box)),
      el('section', { class: 'paper order' },
        el('h2', { class: 'paper-h' }, 'できた頼み文'), lockNote, pre)),
    el('section', { class: 'fix' }, el('h2', {}, '答えを直す'),
          el('div', { class: 'chips' }, st.map((q, i) => el('button', { class: 'chip', type: 'button', on: { click: () => go({ s: 'q', n: i, edit: 1 }) } }, q.k)))),
    foot(backBtn(), btn)
  ];
}
// 紹介用の文。書いた内容も、アドレスの計測用の目印（?ref=x など）も入れない
const SHARE_TEXT = 'AIへの頼み文が、質問に答えるだけで作れた！\nhttps://kimagurenayatsu.github.io/ai-tanomibun/\n#頼み文メーカー';
async function share(msg) {
  msg.textContent = '';
  if (navigator.share) {
    try { await navigator.share({ text: SHARE_TEXT }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; /* 共有できないときは、下のコピーにする */ }
  }
  msg.textContent = await copy(SHARE_TEXT) ? '紹介文をコピーしました。SNSやメッセージに貼ってください。' : '共有できませんでした。';
}
function done() {
  const say = el('p', { class: 'hint', role: 'status' });
  const shareMsg = el('p', { class: 'hint', role: 'status' });
  return [
    el('section', { class: 'paper fin' },
      el('div', { class: 'stamp', 'aria-hidden': 'true' }, 'コピー済'),
      el('h1', { class: 'paper-h', 'data-focus': true }, 'コピーしました'),
      el('ol', { class: 'how' }, el('li', {}, '使っているAIを開く'), el('li', {}, '新しいチャットに貼り付けて送る'), el('li', {}, 'AIの質問に答える')),
      el('div', { class: 'chips' }, AIS.map(([n, u]) => el('a', { class: 'chip', href: u, target: '_blank', rel: 'noopener' }, n)))),
    el('section', { class: 'after' },
      el('h2', {}, '返事がしっくりこないときは'),
      el('p', { class: 'hint' }, '押すとコピーできます。同じチャットに貼ってください。'),
      el('ul', { class: 'says' }, (item().follow || FOLLOW).map(f => el('li', {}, el('button', { class: 'say', type: 'button', on: { click: async e => {
        const b = e.currentTarget; const ok = await copy(f);
        app.querySelectorAll('.say').forEach(x => x.classList.remove('ok')); if (ok) b.classList.add('ok');
        say.textContent = ok ? `「${f}」をコピーしました。` : 'コピーできませんでした。文字を長押しして選んでください。';
      } } }, f)))), say),
    el('section', { class: 'share' },
      el('h2', {}, 'このページを紹介する'),
      el('p', { class: 'hint' }, 'あなたが書いた内容は入りません。'),
      el('button', { class: 'btn', type: 'button', on: { click: () => share(shareMsg) } }, 'SNSや友だちに紹介する'), shareMsg),
    foot(backBtn(), el('button', { class: 'btn main', type: 'button', on: { click: () => dlg.showModal() } }, '別のことを頼む'))
  ];
}

history.replaceState({ v: view, depth: 0, sid }, '');
render();
