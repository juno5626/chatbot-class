// Slide deck content, split by lesson step (written for middle-school students).
//   intro   → then students build the rule bot
//   ai      → includes the live next-word vote; then students teach the AI bot
//   compare → shown while students compare the two bots
//   lesson  → closing
const SECTIONS = {
  intro: [
    { cls: 'cover', html: `
      <div class="kick">오늘의 활동</div>
      <h2>나만의 챗봇<br>만들기</h2>
      <p>규칙으로 움직이는 챗봇과 데이터로 학습한 챗봇,<br>둘은 무엇이 다를까?</p>
      <p class="join-line">접속 주소 <b class="join-addr"></b></p>
      <div class="bots">🤖💬</div>` },

    { html: `
      <div class="kick">챗봇이란</div>
      <h2>사람과 <em>글이나 말로 대화하는</em> 프로그램</h2>
      <div class="s-cards">
        <div class="s-card"><div class="e">🛍️</div><b>고객 상담</b><span>쇼핑몰·은행의 상담 창에서 배송, 환불을 안내</span></div>
        <div class="s-card"><div class="e">🔊</div><b>음성 비서</b><span>스마트폰과 스피커에서 날씨, 알람, 검색을 처리</span></div>
        <div class="s-card"><div class="e">📚</div><b>학습·업무 도우미</b><span>글쓰기, 번역, 코딩, 자료 요약까지</span></div>
      </div>` },

    { html: `
      <div class="kick">챗봇의 역사</div>
      <h2>챗봇은 <em class="w">60년 전</em>에 시작됐다</h2>
      <div class="tl">
        <div class="tl-item r"><b>1966</b><div class="tl-pic"><img src="img/eliza.png" alt="엘리자 대화 화면"></div><strong>엘리자</strong><span>세계 최초의 챗봇</span></div>
        <div class="tl-item r"><b>2002</b><div class="tl-pic">🐥<img src="img/simsimi.png" alt="심심이" onload="this.parentElement.classList.add('has')" onerror="this.remove()"></div><strong>심심이</strong><span>한국의 말동무 챗봇</span></div>
        <div class="tl-item"><b>2011</b><div class="tl-pic"><img src="img/siri.svg" alt="시리 아이콘"></div><strong>시리</strong><span>스마트폰 음성 비서</span></div>
        <div class="tl-item a"><b>2022</b><div class="tl-pic"><img src="img/chatgpt.svg" alt="챗GPT 로고"></div><strong>챗GPT</strong><span>글을 생성하는 AI 챗봇</span></div>
      </div>
      <div class="tl-era"><span class="r">📋 사람이 규칙을 써 주던 시대</span><span class="a">🧠 데이터로 학습하는 시대</span></div>` },

    { html: `
      <div class="kick">1966년 · 세계 최초의 챗봇</div>
      <h2>심리 상담사를 흉내 낸 <em>엘리자</em></h2>
      <div class="s-split">
        <figure class="s-fig">
          <img src="img/eliza.png" alt="엘리자와 영어로 대화하는 실제 화면">
          <figcaption>엘리자와 대화하는 실제 화면 (2005년에 다시 구현한 것)</figcaption>
        </figure>
        <div class="tight">
          <div class="s-chat">
            <div class="q">남자 친구가 나더러 우울해 보인대.</div><div class="r">우울하다니 안됐군요.</div>
            <div class="q">맞아. 나는 행복하지 않아.</div><div class="r">무엇 때문에 행복하지 않은지 말해 줄래요?</div>
            <div class="n">왼쪽 화면의 대화를 우리말로 옮긴 것</div>
          </div>
          <ul class="s-list" style="margin-top:1.6cqw;font-size:2cqw">
            <li><i>🏫</i><span>MIT의 요제프 바이첸바움 교수가 개발</span></li>
            <li><i>🔎</i><span>문장의 뜻은 이해하지 못한다. <b>"우울", "행복"</b> 같은 단어를 찾아 <b>미리 정해 둔 문장</b>으로 답할 뿐</span></li>
          </ul>
        </div>
      </div>` },

    { html: `
      <div class="kick">2002년 · 한국의 챗봇</div>
      <h2>말동무 챗봇 <em>심심이</em> <span class="h-pic">🐥<img src="img/simsimi.png" alt="심심이" onload="this.parentElement.classList.add('has')" onerror="this.remove()"></span></h2>
      <div class="s-split">
        <div class="s-chat">
          <div class="q">심심해</div><div class="r">나랑 놀자! 뭐 하고 놀까?</div>
          <div class="n">누군가 "심심해 → 나랑 놀자!"라고 가르쳐 둔 대답</div>
          <div class="q">너 몇 살이야?</div><div class="r">비밀이야~ 맞혀 봐!</div>
          <div class="n">이것도 누군가 미리 가르쳐 둔 대답</div>
        </div>
        <ul class="s-list">
          <li><i>✍️</i><span>사용자들이 <b>"이 말에는 이렇게 대답해"</b>를 직접 가르쳤다</span></li>
          <li><i>📚</i><span>가르친 문장이 쌓일수록 할 수 있는 대답이 늘어났다</span></li>
          <li><i>📋</i><span>심심이는 그 목록에서 맞는 대답을 찾아 보여 준다</span></li>
        </ul>
      </div>` },

    { html: `
      <div class="kick">두 챗봇의 공통점</div>
      <h2><em>"만약 ~라면, ~라고 답한다"</em></h2>
      <div class="flow">
        <div class="box"><small>입력</small><b>"안녕! 반가워"</b></div><div class="arr">→</div>
        <div class="box r"><small>규칙 검색</small><b>"안녕"이 들어 있는가?</b></div><div class="arr">→</div>
        <div class="box r"><small>정해 둔 출력</small><b>"안녕하세요!"</b></div>
      </div>
      <p style="margin-top:2.2cqw">이런 방식을 <b>규칙 기반(rule-based) 챗봇</b>이라고 한다.</p>
      <p class="sub">챗봇은 생각하지 않는다. 규칙표에서 조건에 맞는 줄을 찾아 그대로 출력한다.</p>` },

    { cls: 'go r', html: `
      <div class="kick">직접 해 보기</div>
      <h2>① 규칙 챗봇 만들기</h2>
      <p class="go-goal">🎯 정말 사람과 대화하는 것처럼 느껴지는 챗봇을 만들어 봐요!</p>
      <ul class="s-list">
        <li><i>1</i><span>챗봇의 이름과 얼굴을 정한다</span></li>
        <li><i>2</i><span><b>"이 말이 있으면 → 이렇게 대답"</b> 규칙을 3개 이상 만든다</span></li>
        <li><i>3</i><span>대화창에서 내 챗봇을 시험한다. 규칙에 없는 말도 걸어 보자</span></li>
      </ul>
      <p class="sub" style="margin-top:2cqw">👀 화면이 멈추면 선생님 화면을 봐 주세요.</p>` },
  ],

  ai: [
    { html: `
      <div class="kick">돌아보기</div>
      <h2>규칙 챗봇의 <em>한계</em></h2>
      <div class="s-cards c2">
        <div class="s-card r"><div class="e">😵</div><b>규칙에 없는 말은 처리하지 못한다</b><span>"급식"은 알아도 "점심 메뉴"는 모른다</span></div>
        <div class="s-card r"><div class="e">✍️</div><b>규칙을 끝없이 써야 한다</b><span>사람이 할 수 있는 말은 사실상 무한하다</span></div>
      </div>
      <p class="sub" style="margin-top:2cqw">그래서 전혀 다른 방법이 등장했다.</p>` },

    { html: `
      <div class="kick">요즘의 AI 챗봇</div>
      <h2>규칙 없이 대답하는 <em class="a">생성형 AI</em></h2>
      <div class="s-cards">
        <div class="s-card a logo"><img src="img/chatgpt.svg" alt=""><b>챗GPT</b><span>OpenAI · 2022년 공개</span></div>
        <div class="s-card a logo"><img src="img/gemini.svg" alt=""><b>제미나이</b><span>구글 · 2023년 공개</span></div>
        <div class="s-card a logo"><img src="img/claude.svg" alt=""><b>클로드</b><span>Anthropic · 2023년 공개</span></div>
      </div>
      <p class="sub" style="margin-top:1.8cqw">그 외: 뤼튼(한국), 코파일럿, 그록, 퍼플렉시티 등 · 오늘 우리가 쓸 AI는 클로드</p>` },

    { html: `
      <div class="kick">숨은 원리</div>
      <h2>AI 챗봇은 <em class="a">다음에 올 말</em>을 맞힌다</h2>
      <div class="flow">
        <div class="box"><small>학습 데이터</small><b>📄 인터넷·책의 방대한 글</b></div><div class="arr">→</div>
        <div class="box a"><small>학습</small><b>🧠 "이 말 다음엔 어떤 말이 올까?"를 수없이 연습</b></div><div class="arr">→</div>
        <div class="box a"><small>결과</small><b>💬 거대 언어 모델 (LLM)</b></div>
      </div>
      <p style="margin-top:2.2cqw">챗GPT, 제미나이, 클로드 모두 같은 원리다. <b>앞의 글을 보고 다음 단어의 확률을 계산</b>한다.</p>
      <p class="sub">말로만 들으면 감이 안 온다. 우리 반이 직접 언어 모델이 되어 보자.</p>` },

    { cls: 'pollslide', html: `<div class="poll-host"></div>` },

    { html: `
      <div class="kick">방금 한 일</div>
      <h2>우리 반이 한 일이 곧 <em class="a">AI가 하는 일</em></h2>
      <div class="s-cards">
        <div class="s-card a"><div class="e">📊</div><b>득표율 = 확률</b><span>AI는 다음에 올 수 있는 모든 단어에 확률을 매긴다</span></div>
        <div class="s-card a"><div class="e">🔁</div><b>한 단어씩 반복</b><span>단어 하나를 고르고, 그 뒤에 올 단어를 다시 계산한다</span></div>
        <div class="s-card a"><div class="e">🎲</div><b>매번 조금씩 다른 답</b><span>확률이 비슷하면 다른 단어가 뽑힐 수 있다</span></div>
      </div>
      <p class="sub" style="margin-top:1.8cqw">차이는 규모다. AI는 이 계산을 1초에 수십 번 하고, 후보 단어는 수만 개다.</p>` },

    { html: `
      <div class="kick">그래서 생기는 문제</div>
      <h2>확률이 높은 말 ≠ <em class="w">사실</em></h2>
      <div class="s-split">
        <div class="s-chat">
          <div class="q">콩이는 어디서 태어났어?</div>
          <div class="a">콩이는 제주도의 작은 농장에서 태어났어요!</div>
          <div class="n">🎲 알려 준 적 없는 내용 · 그럴듯하게 이어 붙인 문장</div>
        </div>
        <ul class="s-list">
          <li><i>🎯</i><span>AI의 목표는 "사실"이 아니라 <b>"자연스러운 다음 말"</b></span></li>
          <li><i>🎲</i><span>모르는 내용도 그럴듯한 문장으로 채운다</span></li>
          <li><i>⚠️</i><span>이 현상을 <b>환각(할루시네이션)</b>이라고 한다</span></li>
        </ul>
      </div>` },

    { html: `
      <div class="kick">오늘의 방식</div>
      <h2>학습을 마친 AI에 <em class="a">우리 자료를 더한다</em></h2>
      <div class="arch">
        <div class="arch-col">
          <div class="box"><small>① 이미 끝난 학습</small><b>🧠 방대한 글로 학습을 마친 AI</b><span>우리가 새로 훈련시키는 것이 아니다</span></div>
          <div class="arch-plus">+</div>
          <div class="box a"><small>② 오늘 우리가 넣는 것</small><b>📄 직접 입력한 문장 (참고 자료)</b><span>AI는 질문을 받을 때마다 이 자료를 함께 읽는다</span></div>
          <div class="arch-plus">+</div>
          <div class="box"><small>③ 질문</small><b>💬 "콩이는 몇 살이야?"</b></div>
        </div>
        <div class="arr">→</div>
        <div class="box a arch-out"><small>출력</small><b>자료를 참고해 만든 대답</b><span>자료에 없는 내용은 원래 하던 대로 "그럴듯한 다음 말"로 채운다</span></div>
      </div>
      <p class="sub" style="margin-top:1.6cqw">화면에는 "가르치기", "학습"이라고 나오지만, 정확히는 참고 자료를 건네는 것이다. 기업의 맞춤형 챗봇도 같은 방식으로 만든다.</p>` },

    { cls: 'go a', html: `
      <div class="kick">직접 해 보기</div>
      <h2>② AI 챗봇에 자료 넣기</h2>
      <ul class="s-list">
        <li><i>1</i><span>알려 줄 내용을 <b>한 문장씩</b> 입력한다 (5개 이상)</span></li>
        <li><i>2</i><span>넣은 내용을 질문한다. 정확히 답하는가?</span></li>
        <li><i>3</i><span>일부러 <b>넣지 않은 내용</b>을 질문한다. 환각을 찾아보자</span></li>
      </ul>` },
  ],

  compare: [
    { cls: 'go w', html: `
      <div class="kick">직접 해 보기</div>
      <h2>③ 두 챗봇 비교하기</h2>
      <ul class="s-list">
        <li><i>1</i><span>같은 질문을 두 챗봇에 <b>동시에</b> 보낸다</span></li>
        <li><i>2</i><span>응답 속도를 비교한다</span></li>
        <li><i>3</i><span>규칙에도 자료에도 <b>없는 내용</b>을 물으면 각각 어떻게 답하는가?</span></li>
      </ul>
      <p class="sub" style="margin-top:2cqw">✏️ 버튼으로 규칙이나 문장을 추가할 수 있다.</p>` },

    { html: `
      <div class="kick">비교 ①</div>
      <h2>두 챗봇은 무엇이 달랐나</h2>
      <table class="s-table">
        <tr><th></th><th>📋 규칙 챗봇</th><th>🧠 AI 챗봇</th></tr>
        <tr><td>대답하는 방법</td><td>규칙표에서 찾아 출력</td><td>다음 말을 예측해 생성</td></tr>
        <tr><td>속도</td><td>거의 즉시</td><td>몇 초</td></tr>
        <tr><td>처음 보는 질문</td><td>"잘 모르겠어요"</td><td>어떻게든 대답한다</td></tr>
        <tr><td>정확성</td><td>정해 준 그대로</td><td>틀릴 수 있다 (환각)</td></tr>
        <tr><td>만드는 수고</td><td>규칙을 전부 써야 한다</td><td>자료만 주면 된다</td></tr>
      </table>` },

    { html: `
      <div class="kick">비교 ②</div>
      <h2>규칙이 <em>더 나은 경우</em>도 있다</h2>
      <div class="s-split">
        <div>
          <div class="s-num" style="color:var(--rule)">0.001초</div><p class="sub">규칙 챗봇</p>
          <div class="s-num" style="color:var(--ai);margin-top:1.4cqw">2초</div><p class="sub">AI 챗봇 · 대형 서버와 많은 전력이 필요</p>
        </div>
        <ul class="s-list">
          <li><i>🛗</i><span>엘리베이터, 자판기, 키오스크</span></li>
          <li><i>🚨</i><span>비상벨, 신호등</span></li>
          <li><i>🏦</i><span>은행 이체, 출결 처리</span></li>
          <li><i>✅</i><span>정해진 일을 <b>빠르고 틀림없이</b> 해야 한다면 규칙이 낫다</span></li>
        </ul>
      </div>` },

    { html: `
      <div class="kick">비교 ③</div>
      <h2>AI의 답에는 <em class="w">환각</em>이 섞인다</h2>
      <div class="s-split">
        <div class="s-chat">
          <div class="q">콩이는 어디서 태어났어?</div>
          <div class="a">콩이는 제주도의 작은 농장에서 태어났어요!</div>
          <div class="n">🎲 넣어 준 적 없는 내용 · AI가 만들어 낸 답</div>
        </div>
        <ul class="s-list">
          <li><i>🎲</i><span>자료에 없는 내용은 <b>그럴듯하게 지어낸다</b></span></li>
          <li><i>😎</i><span>틀린 답도 확신에 찬 말투로 한다</span></li>
          <li><i>⚠️</i><span>유창하다고 해서 정확한 것은 아니다</span></li>
        </ul>
      </div>
      <p class="sub" style="margin-top:1.6cqw">"AI 답의 정체 공개"를 켜면 내 AI가 몇 번이나 지어냈는지 확인할 수 있다.</p>` },
  ],

  lesson: [
    { cls: 'end', html: `
      <div class="kick">오늘의 교훈</div>
      <h2>AI를 제대로 쓰는 세 가지 원칙</h2>
      <div class="s-cards">
        <div class="s-card"><div class="e">🧰</div><b>일에 맞는 도구 고르기</b><span>AI가 언제나 정답은 아니다. 규칙이 더 나을 때가 있다</span></div>
        <div class="s-card"><div class="e">🔍</div><b>AI의 답은 검증하기</b><span>중요한 내용은 출처를 직접 확인한다</span></div>
        <div class="s-card"><div class="e">📄</div><b>좋은 자료 주기</b><span>정확한 자료를 줄수록 정확한 답이 나온다</span></div>
      </div>` },

    { cls: 'cover', html: `
      <div class="kick">끝</div>
      <h2>오늘 여러분은<br>챗봇을 두 개 만들었습니다</h2>
      <p>📋 규칙으로 움직이는 챗봇 · 🧠 데이터로 학습한 챗봇</p>
      <div class="bots">👏</div>` },
  ],
};
