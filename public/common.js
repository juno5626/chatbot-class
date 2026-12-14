// Shared helpers for the student and teacher screens.
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// All URLs are relative so the app also works behind a path prefix (e.g. /class/).
async function api(path, { method = 'GET', body, pin } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (pin) headers['x-pin'] = pin;
  const res = await fetch('api/' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || '문제가 생겼어요.'); e.status = res.status; throw e; }
  return data;
}

// ---- rule bot: the first rule whose keyword appears in the message answers ----
const norm = s => String(s).toLowerCase().replace(/[\s.,!?~]/g, '');
function matchRule(bot, text) {
  const t = norm(text);
  for (let i = 0; i < bot.rules.length; i++) {
    const r = bot.rules[i];
    if (!r.answer) continue;
    const key = r.keys.find(k => norm(k) && t.includes(norm(k)));
    if (key) return { idx: i, key, answer: r.answer };
  }
  return { idx: -1, answer: bot.fallback || '잘 모르겠어요.' };
}
const ruleMeta = m => m.idx >= 0
  ? `<span class="tag rule">규칙 ${m.idx + 1}번</span> "${esc(m.key)}" 단어를 찾았어요`
  : `<span class="tag none">맞는 규칙 없음</span> 정해 둔 기본 대답을 했어요`;
const aiMeta = (kind, ms) => (kind === 'learned'
  ? '<span class="tag learned">📚 배운 문장에서 찾은 답</span>'
  : '<span class="tag guess">🎲 배운 적 없는 내용 · AI가 만들어 낸 답</span>') + ` ${(ms / 1000).toFixed(1)}초 걸렸어요`;

// ---- chat box ----
function Chat(el, { kind, title, sub, emoji, onSend, placeholder }) {
  el.className = 'card chat ' + kind;
  el.innerHTML = `
    <div class="chat-head"><div class="av"></div><div><b></b><small></small></div><button class="clear" type="button">대화 지우기</button></div>
    <div class="msgs"></div>
    <form class="chat-in"><input class="field" maxlength="200" placeholder="${esc(placeholder || '말을 걸어 보세요')}" autocomplete="off"><button class="btn ${kind}">보내기</button></form>`;
  const msgs = $('.msgs', el), input = $('input', el), btn = $('.chat-in .btn', el);
  const self = {
    history: [],
    setHead(e, t, s) { $('.av', el).textContent = e; $('.chat-head b', el).textContent = t; $('.chat-head small', el).textContent = s; },
    add(cls, html) {
      const d = document.createElement('div'); d.className = cls; d.innerHTML = html;
      msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d;
    },
    say(text) { return self.add('msg bot', esc(text)); },
    typing() { return self.add('msg bot', '<span class="typing"><i></i><i></i><i></i></span>'); },
    clear() { msgs.innerHTML = ''; self.history = []; },
    busy(b) { btn.disabled = b; },
  };
  self.setHead(emoji, title, sub);
  $('.clear', el).onclick = () => self.clear();
  self.ask = async text => {
    if (!text || btn.disabled) return;
    self.add('msg me', esc(text));
    await onSend(text, self);
  };
  $('form', el).onsubmit = async ev => {
    ev.preventDefault();
    const text = input.value.trim();
    input.value = '';
    await self.ask(text);
    input.focus();
  };
  return self;
}

// Ask a student's AI bot through our server (the API key never reaches the browser).
async function askAi(chat, sid, text, pin) {
  const dots = chat.typing(); chat.busy(true);
  try {
    const r = await api('chat', { method: 'POST', pin, body: { sid, message: text, history: chat.history } });
    dots.textContent = r.answer;
    chat.add('meta', aiMeta(r.kind, r.ms));
    chat.history.push({ role: 'user', content: text }, { role: 'assistant', content: r.answer });
    chat.history = chat.history.slice(-6);
    return r;
  } catch (e) {
    dots.remove(); chat.add('msg sys', esc(e.message));
  } finally { chat.busy(false); }
}

// ---- slide deck ----
function Deck(el, slides) {
  let i = 0, list = slides;
  el.className = 'deck';
  el.innerHTML = `<div class="stage"></div>
    <div class="deck-bar"><button class="prev" type="button">◀ 이전</button><div class="prog"><i></i></div><span class="pg"></span>
    <button class="full" type="button">전체 화면</button><button class="next" type="button">다음 ▶</button></div>`;
  const stage = $('.stage', el);
  function show() {
    i = Math.max(0, Math.min(list.length - 1, i));
    const s = list[i];
    stage.innerHTML = `<section class="slide ${s.cls || ''}">${s.html}</section>`;
    stage.querySelectorAll('.join-addr').forEach(n => n.textContent = window.JOIN_ADDR || '');
    $('.pg', el).textContent = `${i + 1} / ${list.length}`;
    $('.prog i', el).style.width = ((i + 1) / list.length * 100) + '%';
    $('.prev', el).disabled = i === 0; $('.next', el).disabled = i === list.length - 1;
  }
  const go = d => { i += d; show(); };
  $('.prev', el).onclick = () => go(-1);
  $('.next', el).onclick = () => go(1);
  $('.full', el).onclick = () => document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.();
  stage.onclick = ev => {
    if (ev.target.closest('.poll-host, button, input, a')) return;
    const r = stage.getBoundingClientRect();
    go(ev.clientX - r.left < r.width / 3 ? -1 : 1);
  };
  document.addEventListener('keydown', ev => {
    if (!el.offsetParent || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(ev.key)) { ev.preventDefault(); go(1); }
    if (['ArrowLeft', 'PageUp'].includes(ev.key)) { ev.preventDefault(); go(-1); }
  });
  show();
  return { set(next) { list = next; i = 0; show(); } };
}

const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
