// Teacher screen: who is connected, use any student's bots, freeze every screen.
let PINV = sessionStorage.getItem('cb.pin') || '';
const T = { focus: false, reveal: false, step: 0, open: null };
// The lesson, in order. Slide steps show a deck section; activity steps show the classroom.
const FLOW = [
  { label: '소개', view: 'slides', sec: 'intro', stu: '학생 화면: 기다리는 화면' },
  { label: '규칙 챗봇 만들기', view: 'room', stu: '학생 화면: ① 규칙 챗봇 만들기' },
  { label: 'AI 챗봇 소개', view: 'slides', sec: 'ai', stu: '학생 화면: 자동으로 집중 (투표할 때만 풀림)' },
  { label: 'AI 학습시키기', view: 'room', stu: '학생 화면: ② AI 챗봇 가르치기' },
  { label: '비교하기', view: 'slides', sec: 'compare', stu: '학생 화면: ③ 두 챗봇 비교하기 (설명할 땐 ✋ 집중)' },
  { label: '오늘의 교훈', view: 'slides', sec: 'lesson', stu: '학생 화면: 자동으로 집중' },
];
let deck;
const tapi = (path, opts = {}) => api('teacher/' + path, { ...opts, pin: PINV });

async function enter() {
  await refresh();               // throws 401 when the number is wrong
  sessionStorage.setItem('cb.pin', PINV);
  $('#gate').hidden = true; $('#app').hidden = false;
  window.JOIN_ADDR = location.href.replace(/teacher\/?(\?.*)?$/, '');
  $('#addr').textContent = window.JOIN_ADDR;
  $('#flow').innerHTML = FLOW.map((f, i) => `<li><button data-step="${i + 1}" type="button"><b>${i + 1}</b>${f.label}</button></li>`).join('');
  deck = Deck($('#deck'), SECTIONS.intro);
  showStep(T.step);
  setInterval(() => refresh().catch(() => {}), 2000);
}
$('#gateForm').onsubmit = async ev => {
  ev.preventDefault();
  PINV = $('#pinIn').value.trim();
  try { await enter(); } catch (e) { $('#gateErr').textContent = e.message; }
};

function paint() {
  $('#focusBtn').classList.toggle('on', T.focus);
  $('#focusBtn').textContent = T.focus ? '▶ 집중 풀기' : '✋ 집중';
  $('#revealBtn').classList.toggle('on', T.reveal);
  $('#revealBtn').textContent = T.reveal ? 'AI 답의 정체 공개 중 ✓' : 'AI 답의 정체 공개';
  document.body.classList.toggle('reveal', T.reveal);
  document.querySelectorAll('#flow button').forEach(b => { const n = Number(b.dataset.step); b.className = n === T.step ? 'on' : n < T.step ? 'done' : ''; });
  $('#flowInfo').textContent = FLOW[T.step - 1]?.stu || '';
  $('#nextStep').disabled = T.step >= FLOW.length;
}
async function refresh() {
  const o = await tapi('overview');
  T.focus = o.focus; T.reveal = o.reveal; T.step = o.step; syncTimer(o); paint();
  $('#online').textContent = o.online; $('#total').textContent = o.students.length;
  $('#noStu').hidden = o.students.length > 0;
  const html = o.students.map(s => `
    <button class="stu ${s.online ? '' : 'off'}" data-sid="${esc(s.sid)}" type="button">
      <i class="dot"></i><div class="e">${esc(s.emoji)}</div>
      <b>${esc(s.name)}</b><small>${esc(s.botName || '이름 없는 챗봇')}</small>
      <div class="nums"><span class="tag rule">규칙 ${s.rules}</span><span class="tag" style="background:var(--ai-soft);color:var(--ai)">문장 ${s.facts}</span><span class="tag none">AI ${s.aiUsed}회</span></div>
    </button>`).join('');
  if (html !== T.gridHtml) { T.gridHtml = html; $('#grid').innerHTML = html; }
  $('#usage').textContent = (o.aiReady ? `AI 사용 ${o.aiTotal} / ${o.aiLimit}회 · 모델 ${o.model}` : 'AI 연결이 설정되지 않았어요 (BAZE_API_KEY 없음)');
}

$('#focusBtn').onclick = async () => { const o = await tapi('set', { method: 'POST', body: { focus: !T.focus } }); T.focus = o.focus; syncTimer(o); paint(); };
$('#revealBtn').onclick = async () => { const o = await tapi('set', { method: 'POST', body: { reveal: !T.reveal } }); T.reveal = o.reveal; paint(); };
// ---------- timer ----------
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function syncTimer(o) { T.timerEnd = o.timerLeft > 0 ? Date.now() + o.timerLeft : 0; T.timeUp = o.timeUp; drawTimer(); }
function drawTimer() {
  const left = T.timerEnd - Date.now(), running = T.timerEnd && left > 0;
  $('#timerSet').hidden = running || T.timeUp;
  $('#timerRun').hidden = !(running || T.timeUp);
  $('#timerClock').textContent = running ? clock(left) : '시간 끝!';
  $('#timer').className = 'timer' + (T.timeUp ? ' up' : running && left <= 30000 ? ' soon' : running ? ' run' : '');
  $('#timerStop').textContent = T.timeUp ? '끝내기' : '멈춤';
}
setInterval(drawTimer, 250);
const setTimer = async timer => { const o = await tapi('set', { method: 'POST', body: { timer } }); Object.assign(T, { focus: o.focus }); syncTimer(o); paint(); };
$('#timerSet').onsubmit = ev => { ev.preventDefault(); const m = Number($('#timerMin').value); if (m > 0) setTimer({ start: Math.round(m * 60) }); };
$('#timerRun').onclick = ev => { const b = ev.target.closest('[data-add]'); if (b) setTimer({ add: Number(b.dataset.add) }); };
$('#timerStop').onclick = async () => {
  if (T.timeUp) { const o = await tapi('set', { method: 'POST', body: { focus: false } }); T.focus = o.focus; syncTimer(o); paint(); }
  else setTimer({ stop: true });
};

// ---------- next-word vote (shown inside the "poll" slide) ----------
const P = { v: { phase: 'idle', firstWords: [] }, end: 0, html: '' };
const firstBtns = v => `<div class="pw-first">${(v.firstWords || []).map(w => `<button data-first="${esc(w)}" type="button">${esc(w)}</button>`).join('')}</div>`;
function pollHtml(v) {
  if (v.phase === 'idle') return `
    <div class="kick">함께 해 보기</div>
    <h2>우리 반이 <em class="a">언어 모델</em>이 되어 보자</h2>
    <p>첫 단어를 고르면 학생 화면에 투표창이 열린다. 40초마다 가장 많은 표를 받은 단어가 문장에 붙는다.</p>
    <p class="sub">한 사람당 한 번에 ${15}표 · 새 단어도 추가할 수 있다 · 단어 5개를 붙이면 문장 완성</p>
    ${firstBtns(v)}`;
  const sent = v.sentence.map((w, i) => `<span class="${v.phase !== 'vote' && i === v.sentence.length - 1 ? 'new' : ''}">${esc(w)}</span>`).join(' ');
  if (v.phase === 'done') return `
    <div class="kick">완성된 문장</div>
    <div class="pw-sent done">${sent}</div>
    <p class="sub">한 단어씩, 가장 많은 표를 받은 말을 이어 붙여 만든 문장이다. 다른 단어로 한 번 더 해 볼 수 있다.</p>
    ${firstBtns(v)}
    <div class="pw-ctl"><button data-act="stop" type="button">투표 화면 닫기</button></div>`;
  const max = Math.max(1, ...v.cands.map(c => c.votes)), total = v.cands.reduce((a, c) => a + c.votes, 0);
  const rows = [...v.cands].sort((a, b) => b.votes - a.votes || a.id - b.id).map(c => `
    <div class="pw-row ${c.src}">
      <b>${esc(c.word)}</b><span class="src">${c.src === 'ai' ? '학습한 단어' : '추가: ' + esc(c.by || '학생')}</span>
      <div class="bar"><i style="width:${c.votes / max * 100}%"></i></div>
      <em>${c.votes}표${total ? ` · ${Math.round(c.votes / total * 100)}%` : ''}</em>
      ${v.phase === 'vote' ? `<button data-rm="${c.id}" type="button" title="이 단어 지우기">✕</button>` : ''}
    </div>`).join('') || '<div class="pw-wait">학습한 단어를 불러오는 중…</div>';
  const note = v.phase === 'vote'
    ? (v.last ? '<div class="pw-note">마지막 단어! 이 단어 뒤로 문장이 끝난다</div>' : '')
    : `<div class="pw-note pick">"${esc(v.winner)}" 선택!${v.tie ? ' · 동점이라 그중 하나가 뽑혔다' : ''}${v.last ? ' · 문장 완성' : v.nextIsLast ? ' · 다음이 마지막 단어다. 그 단어 뒤로 문장이 끝난다' : ''}</div>`;
  return `
    <div class="pw-top"><span>${v.round} / ${v.rounds}번째 단어</span><b class="pw-clock"></b></div>
    <div class="pw-sent">${sent}${v.phase === 'vote' ? ' <span class="blank">?</span>' : ''}</div>
    ${note}
    <div class="pw-rows">${rows}</div>
    <div class="pw-ctl">
      ${v.phase === 'vote' ? '<button data-act="close" type="button">지금 마감</button>' : '<button data-act="next" type="button">바로 다음으로</button>'}
      <button data-act="end" type="button">여기서 문장 끝내기</button><button data-act="stop" type="button">그만하기</button>
    </div>`;
}
function drawPoll() {
  const host = $('.poll-host'); if (!host) { P.html = ''; return; }
  const html = pollHtml(P.v);
  if (html !== P.html || !host.firstChild) { P.html = html; host.innerHTML = html; }
  const c = $('.pw-clock', host); if (c) c.textContent = P.v.phase === 'vote' ? mmss(P.end - Date.now()) : '';
}
function setPoll(v) { P.v = v; P.end = Date.now() + (v.left || 0); drawPoll(); }
const pollAct = body => tapi('poll', { method: 'POST', body }).then(setPoll).catch(e => alert(e.message));
setInterval(() => { if ($('.poll-host') || ['vote', 'result'].includes(P.v.phase)) tapi('poll').then(setPoll).catch(() => {}); }, 700);
setInterval(drawPoll, 250);
document.addEventListener('click', ev => {
  const b = ev.target.closest('.poll-host button'); if (!b) return;
  if (b.dataset.first) pollAct({ action: 'start', first: b.dataset.first });
  else if (b.dataset.rm) pollAct({ action: 'remove', id: Number(b.dataset.rm) });
  else if (b.dataset.act) pollAct({ action: b.dataset.act });
});

// ---------- lesson steps ----------
function showTab(name) {
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.tab === name));
  document.querySelectorAll('.page').forEach(p => p.hidden = p.dataset.page !== name);
}
function showStep(n) {             // update this screen for step n
  const f = FLOW[n - 1]; if (!f) return;
  if (f.sec) deck.set(SECTIONS[f.sec]);
  showTab(f.view);
  paint();
}
async function goStep(n) {         // move the whole class to step n
  if (n < 1 || n > FLOW.length) return;
  const o = await tapi('set', { method: 'POST', body: { step: n } });
  T.step = o.step; T.focus = o.focus; syncTimer(o);
  showStep(T.step);
}
$('#flow').onclick = ev => { const b = ev.target.closest('button'); if (b) goStep(Number(b.dataset.step)); };
$('#nextStep').onclick = () => goStep(T.step + 1);
$('#resetBtn').onclick = async () => {
  if (!confirm('모든 학생과 챗봇을 지우고 새 수업을 시작할까요? 되돌릴 수 없어요.')) return;
  await tapi('reset', { method: 'POST' }); await refresh(); showStep(T.step);
};
$('#tabs').onclick = ev => { const b = ev.target.closest('button'); if (b) showTab(b.dataset.tab); };

// ---------- open one student's bots ----------
$('#grid').onclick = async ev => {
  const card = ev.target.closest('.stu'); if (!card) return;
  const sid = card.dataset.sid;
  const { name, bot } = await tapi('bot?sid=' + sid);
  T.open = sid;
  $('#mEmoji').textContent = bot.emoji;
  $('#mTitle').textContent = bot.name || '이름 없는 챗봇';
  $('#mSub').textContent = `${name} 학생이 만든 챗봇`;
  const rules = bot.rules.filter(r => r.keys.length && r.answer);
  $('#mRules').innerHTML = rules.map(r => `<li>"${esc(r.keys.join('", "'))}" → ${esc(r.answer)}</li>`).join('') || '<li>아직 규칙이 없어요</li>';
  $('#mFacts').innerHTML = bot.facts.map(f => `<li>${esc(f)}</li>`).join('') || '<li>아직 가르친 문장이 없어요</li>';
  const rc = Chat($('#mRule'), { kind: 'rule', emoji: '📋', title: '규칙 챗봇', sub: `규칙 ${rules.length}개`, placeholder: '규칙 챗봇에게만 보내기',
    onSend(text, c) {
      const t0 = performance.now(); const m = matchRule(bot, text); const ms = Math.max(performance.now() - t0, 0.01);
      c.say(m.answer); c.add('meta', ruleMeta(m) + ` · ${(ms / 1000).toFixed(5)}초`);
    } });
  const ac = Chat($('#mAi'), { kind: 'ai', emoji: '🧠', title: 'AI 챗봇', sub: `문장 ${bot.facts.length}개를 배움`, placeholder: 'AI 챗봇에게만 보내기',
    onSend: (text, c) => askAi(c, sid, text, PINV) });
  $('#bothForm').onsubmit = e => {
    e.preventDefault();
    const q = $('#bothIn').value.trim(); if (!q) return;
    $('#bothIn').value = ''; rc.ask(q); ac.ask(q);
  };
  $('#modal').hidden = false;
  setMode(T.step >= 5 ? 'both' : T.step === 4 ? 'ai' : 'rule');
};
// which bot to try: one of them large, or both side by side
function setMode(m) {
  document.querySelectorAll('#mPick button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  document.querySelectorAll('#mBody > [data-col]').forEach(c => c.hidden = m !== 'both' && c.dataset.col !== m);
  $('#mBody').classList.toggle('single', m !== 'both');
  $('#bothForm').hidden = m !== 'both';
  (m === 'both' ? $('#bothIn') : $(m === 'rule' ? '#mRule input' : '#mAi input')).focus();
}
$('#mPick').onclick = ev => { const b = ev.target.closest('button'); if (b) setMode(b.dataset.mode); };
const closeModal = () => { $('#modal').hidden = true; T.open = null; };
$('#mClose').onclick = closeModal;
$('#modal').onclick = ev => { if (ev.target.id === 'modal') closeModal(); };
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('#modal').hidden) closeModal(); });

if (PINV) enter().catch(() => { $('#gate').hidden = false; });
else $('#gate').hidden = false;
