// Student screen: build a rule bot, teach an AI bot, compare them.
const store = {
  get(k, d) { try { const v = localStorage.getItem('cb.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem('cb.' + k, JSON.stringify(v)); },
};
const S = {
  sid: store.get('sid') || (() => { const s = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 16); store.set('sid', s); return s; })(),
  name: store.get('name', ''),
  bot: { name: '', emoji: '🤖', rules: [], fallback: '', facts: [] },
  stats: store.get('stats', { asked: 0, learned: 0, guess: 0 }),
  reveal: false,
};
const EMOJI = ['🤖', '🐶', '🐱', '🐰', '🦊', '🐼', '🐸', '🦄', '🐙', '🦖', '🚀', '⭐', '🌈', '🍕', '⚽', '🎮'];
const botTitle = () => S.bot.name || '이름 없는 챗봇';

// ---------- join ----------
async function join(name) {
  const r = await api('join', { method: 'POST', body: { sid: S.sid, name } });
  S.name = r.name; S.bot = r.bot; store.set('name', r.name);
  $('#join').hidden = true; $('#app').hidden = false;
  $('#who').textContent = r.name; $('#waitName').textContent = r.name;
  S.stage = r.stage ?? 1;
  applyState(r); start();
}
$('#joinForm').onsubmit = async ev => {
  ev.preventDefault();
  try { await join($('#joinName').value.trim()); } catch (e) { $('#joinErr').textContent = e.message; }
};

// ---------- state from the teacher (focus / reveal) ----------
const PAGES = { 0: 'wait', 1: 'rule', 2: 'ai', 3: 'cmp' };
function applyState(st) {
  $('#focus').hidden = !st.focus;
  $('#focusIco').textContent = st.timeUp ? '⏰' : '👀';
  $('#focusTitle').textContent = st.timeUp ? '시간이 다 됐어요! 선생님을 봐 주세요' : '잠깐! 선생님을 봐 주세요';
  S.timerEnd = st.timerLeft > 0 ? Date.now() + st.timerLeft : 0;
  if (st.pollOn) startPoll();
  if (st.focus) document.activeElement?.blur();
  S.reveal = !!st.reveal;
  document.body.classList.toggle('reveal', S.reveal);
  $('#secretHint').hidden = S.reveal;
  if (st.stage != null && st.stage !== S.stage) showStage(st.stage);
}
async function poll() {
  try {
    const st = await api('state?sid=' + S.sid);
    if (!st.known) { store.set('name', ''); store.set('stats', { asked: 0, learned: 0, guess: 0 }); location.reload(); return; }
    applyState(st);
  } catch {}
}

// remaining time, counted down locally between polls
setInterval(() => {
  const left = S.timerEnd ? S.timerEnd - Date.now() : 0;
  $('#sTimer').hidden = left <= 0;
  if (left > 0) {
    const s = Math.ceil(left / 1000);
    $('#sClock').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    $('#sTimer').classList.toggle('soon', left <= 30000);
  }
}, 250);

// ---------- next-word vote ----------
const PV = { on: false, v: null, end: 0, timer: null };
function drawPollView(v) {
  PV.v = v; PV.end = Date.now() + (v.left || 0);
  const live = v.phase === 'vote' || v.phase === 'result';
  $('#poll').hidden = !live;
  if (!live) { stopPoll(); return; }
  document.activeElement?.id === 'pvWord' || document.activeElement?.blur();
  $('#pvRound').textContent = `${v.round} / ${v.rounds}번째 단어`;
  $('#pvSent').innerHTML = v.sentence.map((w, i) => `<span class="${v.phase === 'result' && i === v.sentence.length - 1 ? 'new' : ''}">${esc(w)}</span>`).join(' ')
    + (v.phase === 'vote' ? ' <span class="blank">?</span>' : '');
  $('#pvVote').hidden = v.phase !== 'vote';
  const n = $('#pvNotice');
  if (v.phase === 'vote') { n.hidden = !v.last; n.className = 'pv-notice'; n.textContent = '이제 마지막 단어! 이 단어 뒤로 문장이 끝나요'; }
  else {
    n.hidden = false; n.className = 'pv-notice pick';
    n.innerHTML = `<b>"${esc(v.winner)}"</b> 선택!` + (v.tie ? '<br>동점! 그중 하나가 뽑혔어요 🎲' : '')
      + (v.last ? '<br>문장 완성! 🎉' : v.nextIsLast ? '<br>이제 마지막 단어! 다음 단어 뒤로 문장이 끝나요' : '');
  }
  const max = Math.max(1, ...v.cands.map(c => c.votes));
  // Rebuild the buttons only when the set of words changes; otherwise update numbers in place
  // so that fast taps are never lost to a re-render.
  const box = $('#pvCands'), key = v.cands.map(c => c.id).join(',');
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = v.cands.map(c => `
      <button type="button" data-id="${c.id}" class="${c.src}">
        <i></i><b>${esc(c.word)}</b><span>${c.src === 'ai' ? '학습한 단어' : '새로 추가'}</span><em></em>
      </button>`).join('') || '<div class="pv-wait">학습한 단어를 불러오는 중…</div>';
  }
  for (const c of v.cands) {
    const btn = box.querySelector(`[data-id="${c.id}"]`);
    btn.querySelector('i').style.width = c.votes / max * 100 + '%';
    btn.querySelector('em').textContent = c.votes;
  }
  $('#pvLeft').textContent = `남은 표 ${v.max - v.my} / ${v.max}`;
}
async function pollFetch() { try { drawPollView(await api('poll?sid=' + S.sid)); } catch {} }
function startPoll() { if (PV.on) return; PV.on = true; $('#pvErr').textContent = ''; pollFetch(); PV.timer = setInterval(pollFetch, 700); }
function stopPoll() { PV.on = false; clearInterval(PV.timer); $('#poll').hidden = true; }
setInterval(() => {
  if (!PV.on || !PV.v || PV.v.phase !== 'vote') { $('#pvClock').textContent = ''; return; }
  const left = PV.end - Date.now();
  $('#pvClock').textContent = mmss(left);
  $('#pvTime').style.width = Math.max(0, left / PV.v.voteMs * 100) + '%';
}, 200);
async function pollSend(path, body) {
  try { drawPollView(await api(path, { method: 'POST', body: { sid: S.sid, ...body } })); $('#pvErr').textContent = ''; }
  catch (e) { $('#pvErr').textContent = e.message; }
}
$('#pvCands').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  b.classList.add('tap'); setTimeout(() => b.classList.remove('tap'), 120);
  pollSend('poll/vote', { id: Number(b.dataset.id) });
};
$('#pvAdd').onsubmit = ev => {
  ev.preventDefault();
  const w = $('#pvWord').value.trim(); if (!w) return;
  $('#pvWord').value = '';
  pollSend('poll/add', { word: w });
};

// ---------- saving ----------
let saveT;
function save() {
  $('#saved').textContent = '저장 중…';
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    try { await api('bot', { method: 'PUT', body: { sid: S.sid, bot: S.bot } }); $('#saved').textContent = '저장됨 ✓'; }
    catch (e) { $('#saved').textContent = e.message; }
  }, 500);
}

// ---------- steps: the teacher decides which one everybody is on ----------
function showStage(n) {
  closeEdit();
  S.stage = n;
  document.querySelectorAll('#steps li').forEach(li => {
    const k = Number(li.dataset.step);
    li.className = k === n ? 'on' : k < n ? 'done' : '';
  });
  document.querySelectorAll('.page').forEach(p => p.hidden = p.dataset.page !== PAGES[n]);
  if (n === 3) renderChips();
  window.scrollTo(0, 0);
}

// ---------- rule bot ----------
let ruleChat, aiChat;
function heads() {
  $('#emojiBtn').textContent = S.bot.emoji;
  const n = S.bot.rules.filter(r => r.keys.length && r.answer).length;
  ruleChat.setHead(S.bot.emoji, botTitle(), `규칙 ${n}개로 대답해요`);
  aiChat.setHead(S.bot.emoji, botTitle() + ' (AI)', `문장 ${S.bot.facts.length}개를 배웠어요`);
}
function renderRules() {
  const box = $('#rules');
  if (!S.bot.rules.length) { box.innerHTML = '<div class="empty">아직 규칙이 없어요. 아래 버튼으로 첫 규칙을 만들어 보세요.</div>'; return; }
  box.innerHTML = S.bot.rules.map((r, i) => `
    <div class="rule-item" data-i="${i}">
      <div class="rule-head"><span class="rule-no">규칙 ${i + 1}</span><button class="del" type="button">지우기</button></div>
      <div class="rule-row"><span>이 말이 있으면</span><input class="field keys" maxlength="120" placeholder="안녕, 하이 (쉼표로 여러 개)" value="${esc(r.keys.join(', '))}"></div>
      <div class="rule-row"><span>이렇게 대답</span><input class="field ans" maxlength="200" placeholder="안녕하세요! 반가워요." value="${esc(r.answer)}"></div>
    </div>`).join('');
}
$('#rules').addEventListener('input', ev => {
  const r = S.bot.rules[ev.target.closest('.rule-item').dataset.i];
  if (ev.target.classList.contains('keys')) r.keys = ev.target.value.split(/[,，、]/).map(s => s.trim()).filter(Boolean).slice(0, 6);
  else r.answer = ev.target.value;
  heads(); save();
});
$('#rules').addEventListener('click', ev => {
  if (!ev.target.classList.contains('del')) return;
  S.bot.rules.splice(ev.target.closest('.rule-item').dataset.i, 1);
  renderRules(); heads(); save();
});
$('#addRule').onclick = () => {
  if (S.bot.rules.length >= 30) return;
  S.bot.rules.push({ keys: [], answer: '' });
  renderRules(); save();
  $('#rules .rule-item:last-child .keys').focus();
};
$('#botName').oninput = ev => { S.bot.name = ev.target.value; heads(); save(); };
$('#fallback').oninput = ev => { S.bot.fallback = ev.target.value; save(); };
$('#emojiBtn').onclick = () => { $('#emojiPick').hidden = !$('#emojiPick').hidden; };
$('#emojiPick').innerHTML = EMOJI.map(e => `<button type="button">${e}</button>`).join('');
$('#emojiPick').onclick = ev => {
  if (ev.target.tagName !== 'BUTTON') return;
  S.bot.emoji = ev.target.textContent; $('#emojiPick').hidden = true; heads(); save();
};

// ---------- AI bot ----------
function renderFacts(newIdx) {
  const n = S.bot.facts.length;
  $('#brainText').innerHTML = n ? `지금까지 <b>문장 ${n}개</b>를 배웠어요` : '아직 배운 것이 없어요. 문장을 가르쳐 주세요!';
  $('#brainBar').style.width = Math.min(100, n / 12 * 100) + '%';
  $('#facts').innerHTML = n ? S.bot.facts.map((f, i) =>
    `<li class="${i === newIdx ? 'new' : ''}" data-i="${i}"><span>${esc(f)}</span><button type="button">지우기</button></li>`).join('') : '';
}
$('#teach').onsubmit = ev => {
  ev.preventDefault();
  const v = $('#factIn').value.trim();
  if (!v || $('#brain').classList.contains('learning')) return;
  if (S.bot.facts.length >= 40) { $('#brainText').textContent = '문장은 40개까지 가르칠 수 있어요.'; return; }
  $('#factIn').value = '';
  $('#brain').classList.add('learning');
  $('#brainText').innerHTML = '<b>학습 중…</b> 문장을 읽고 있어요';
  setTimeout(() => {
    $('#brain').classList.remove('learning');
    S.bot.facts.push(v);
    renderFacts(S.bot.facts.length - 1); heads(); save();
    $('#facts').scrollTop = $('#facts').scrollHeight;
  }, 900);
};
$('#facts').onclick = ev => {
  if (ev.target.tagName !== 'BUTTON') return;
  S.bot.facts.splice(ev.target.closest('li').dataset.i, 1);
  renderFacts(); heads(); save();
};

// ---------- stats ----------
function count(r) {
  if (!r) return;
  S.stats.asked++; S.stats[r.kind === 'learned' ? 'learned' : 'guess']++;
  store.set('stats', S.stats); renderStats();
}
function renderStats() {
  $('#scAsked').textContent = S.stats.asked; $('#scLearned').textContent = S.stats.learned; $('#scGuess').textContent = S.stats.guess;
}

// ---------- compare ----------
function renderChips() {
  const own = S.bot.rules.map(r => r.keys[0]).filter(Boolean).slice(0, 2);
  const list = [...own, '안녕', '너는 누구야?', '내일 날씨 어때?', '제일 좋아하는 음식은?'];
  $('#chips').innerHTML = [...new Set(list)].map(t => `<button type="button">${esc(t)}</button>`).join('');
}
$('#chips').onclick = ev => { if (ev.target.tagName === 'BUTTON') { $('#cmpIn').value = ev.target.textContent; $('#cmpForm').requestSubmit(); } };
$('#cmpForm').onsubmit = async ev => {
  ev.preventDefault();
  const q = $('#cmpIn').value.trim();
  if (!q || $('#cmpBtn').disabled) return;
  $('#cmpBtn').disabled = true;
  // rule bot: runs right here in the browser
  const t0 = performance.now();
  const m = matchRule(S.bot, q);
  const ruleMs = Math.max(performance.now() - t0, 0.01);
  $('#cmpRule').textContent = m.answer; $('#cmpRuleMeta').innerHTML = ruleMeta(m);
  $('#cmpRuleMs').textContent = (ruleMs / 1000).toFixed(5) + '초'; $('#cmpRuleBar').style.width = '1%';
  // AI bot: goes to the server and waits
  $('#cmpAi').innerHTML = '<span class="typing"><i></i><i></i><i></i></span>'; $('#cmpAiMeta').innerHTML = '';
  $('#cmpAiMs').textContent = '…'; $('#cmpAiBar').style.width = '0';
  const t1 = performance.now();
  try {
    const r = await api('chat', { method: 'POST', body: { sid: S.sid, message: q } });
    const ms = performance.now() - t1;
    $('#cmpAi').textContent = r.answer; $('#cmpAiMeta').innerHTML = aiMeta(r.kind, ms).replace(/ [\d.]+초 걸렸어요$/, '');
    $('#cmpAiMs').textContent = (ms / 1000).toFixed(1) + '초'; $('#cmpAiBar').style.width = '100%';
    $('#cmpAiMs').title = `규칙 챗봇보다 약 ${Math.round(ms / ruleMs).toLocaleString()}배 오래 걸렸어요`;
    count(r);
  } catch (e) { $('#cmpAi').textContent = e.message; $('#cmpAiMs').textContent = '–'; }
  $('#cmpBtn').disabled = false;
};

// ---------- edit a bot without leaving the compare step ----------
let editing = null;
function openEdit(kind) {
  const card = $(kind === 'rule' ? '#ruleCard' : '#aiCard');
  editing = { card, home: card.parentElement };
  $('#editTitle').textContent = kind === 'rule' ? '📋 규칙 챗봇 고치기' : '🧠 AI 챗봇 더 가르치기';
  $('#editBody').appendChild(card);
  $('#edit').hidden = false;
}
function closeEdit() {
  if (!editing) return;
  editing.home.prepend(editing.card);   // back to its own step page
  editing = null;
  $('#edit').hidden = true;
  renderChips();
}
document.querySelector('.cmp').addEventListener('click', ev => { const b = ev.target.closest('.edit-btn'); if (b) openEdit(b.dataset.edit); });
$('#editClose').onclick = closeEdit;
$('#edit').onclick = ev => { if (ev.target.id === 'edit') closeEdit(); };

// ---------- start ----------
function start() {
  ruleChat = Chat($('#ruleChat'), { kind: 'rule', emoji: '', title: '', sub: '', placeholder: '규칙 챗봇에게 말 걸기',
    onSend(text, c) {
      const m = matchRule(S.bot, text);
      c.say(m.answer); c.add('meta', ruleMeta(m));
      const item = m.idx >= 0 && $(`#rules .rule-item[data-i="${m.idx}"]`);
      if (item) { item.classList.add('hit'); setTimeout(() => item.classList.remove('hit'), 300); }
    } });
  aiChat = Chat($('#aiChat'), { kind: 'ai', emoji: '', title: '', sub: '', placeholder: 'AI 챗봇에게 말 걸기',
    async onSend(text, c) { count(await askAi(c, S.sid, text)); } });
  $('#botName').value = S.bot.name; $('#fallback').value = S.bot.fallback;
  renderRules(); renderFacts(); heads(); renderStats();
  showStage(S.stage ?? 1);
  setInterval(poll, 2000);
}

if (S.name) join(S.name).catch(() => { $('#join').hidden = false; });
else $('#join').hidden = false;
