# 챗봇 만들기 교실

규칙 기반 챗봇과 데이터 기반(AI) 챗봇을 비교해 보는 중학생 대상 수업용 웹앱. Node.js 18+, 의존성 없음.

```bash
cp secret.env.example secret.env   # API 키와 선생님 PIN 입력
npm start                          # http://localhost:3001
```

- 학생 화면 `/`, 선생님 화면 `/teacher`
- `수업-진행안.md` — 45분 수업 진행안과 스크립트
- `deploy/` — systemd 서비스, nginx 설정, 설치 스크립트
