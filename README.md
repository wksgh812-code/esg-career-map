# jinromap

ESG·사회공헌 기업 정보에서 시작해 **공고·기업 분석 → 자기소개서 작성·첨삭 → 면접 대비**까지, 취업 준비를 한곳에서 하는 개인용 정적 웹사이트입니다.
예전의 **ESG 커리어 맵**과 **자소서 코치** 두 사이트를 하나로 합쳤습니다.

주소: **https://wksgh812-code.github.io/esg-career-map/** · 휴대폰에서는 "홈 화면에 추가"로 앱처럼 쓸 수 있고, 안드로이드 앱(APK)도 같은 사이트를 띄웁니다.

## 메뉴
| 메뉴 | 파일 | 기능 |
|---|---|---|
| 홈 | `index.html` | 7일 안 마감, 다가오는 마감, 작성 중인 자기소개서, 지원 현황, 역량별 경험 현황, 기업 분석 현황, 백업 알림, 처음 온 사람 안내 |
| ESG 기업 | `companies.html` | 사회공헌백서 2022–2025 기업·공공기관 292곳의 대표 사회공헌 프로그램 1,417건, 채용 사이트 바로가기, **내 준비**(이 기업 지원서·기업 분석 요약, 지원서 만들기·기업 분석 바로가기) |
| 채용 달력 | `calendar.html` | 지원서의 접수 시작·마감 일시를 달력과 D-day 목록으로, 진행 상태, 마감 경고, 문항을 자소서 코치로 열기, 구글·애플 캘린더용 .ics |
| 자소서 코치 | `coach/` | 지원서 하나 = 공고 하나. ① 공고 입력(텍스트·URL·이미지, 마감·상태) ② 공고 분석(요구 역량) ③ 기업 분석(공고·후기·IR PDF·홈페이지·사회공헌백서·AI 웹 조사 → 요구 역량, 기업이 자주 쓰는 말) ④ 자소서 작성(필요 역량·커버리지, 강점 키워드, 빠른 점검, 버전 기록, 추천 경험·STAR, AI 첨삭, **내 Claude에서 코칭받기**) ⑤ 면접 예상 질문 · 내 경험 |
| 경험 키워드 | `experiences.html`, `mindmap.html` | 경험을 STAR로 정리, 키워드 자동·AI 제안, 14개 역량 연결, 역량 지도, 마인드맵 |
| 채용 가이드 | `guide-*.html` | 「2026 하반기 채용 완벽정복 · 자소설닷컴」 파트별 요약과 주요 수치 인용(출처 표기) |

`coverletter.html`(예전 자기소개서 메뉴)은 자소서 코치로 넘겨 주는 페이지만 남아 있습니다.

## 데이터와 AI
- 모든 데이터(경험, 지원서, 기업 자료)는 **사용자 브라우저 안(IndexedDB)에만** 저장됩니다. 서버나 이 저장소로 보내지지 않습니다. 모든 메뉴가 같은 데이터를 씁니다.
- **백업·복원**(모든 페이지 상단): 파일 하나에 전부 들어갑니다(기업 자료 본문 포함, AI 키 제외). 예전 ESG 커리어 맵·자소서 코치 백업도 복원할 수 있고, 지금 데이터에 합쳐집니다. 같은 창에서 저장 공간과 **영구 저장**을 확인·요청합니다.
- 통합 전 데이터(ESG 커리어 맵의 localStorage·채용 달력 공고·자기소개서 글, 자소서 코치의 IndexedDB)는 처음 열 때 자동으로 하나로 합쳐집니다.
- AI는 두 가지 방식입니다.
  - **본인 Claude API 키**(상단 "AI 설정", 이 브라우저에만 저장): 공고·기업 분석, 첨삭, 면접 질문, URL·이미지 공고 읽기, 웹 조사, 경험 키워드 AI 제안. 브라우저에서 Anthropic API를 직접 호출하며 요금은 키의 계정에 부과됩니다. 키가 없어도 기본(규칙 기반) 분석으로 동작합니다.
  - **내 Claude에서 코칭받기**: 요청문을 만들어 claude.ai 새 대화로 엽니다. 구독 사용량으로 진행되고 API 요금이 없습니다.
- 공개 서비스로 여러 사람에게 운영하려면 키를 숨기는 서버(예: Cloudflare Workers)를 두고 그쪽에서 API를 호출하도록 바꿔야 합니다.

## 내 컴퓨터에서 보기
모듈을 불러오므로 파일을 더블클릭하면 열리지 않습니다. 이 폴더에서:

```bash
npm start
```

http://localhost:8000 에 접속합니다. (`npm start` = `python3 -m http.server 8000`)

## 테스트
```bash
npm test
```

```bash
npm run test:e2e
```

- `npm test`: 분석 엔진 단위 테스트 (`coach/test/`, Node.js 20 이상)
- `npm run test:e2e`: 브라우저 테스트 (`tests/e2e/`, Playwright 크로미움 필요). 데이터 합치기·백업, 사이트 전체 흐름·메뉴·휴대폰 화면, 자소서 코치 기능(가짜 Claude 응답)을 확인합니다.

## 파일
```
index.html · companies.html · calendar.html · experiences.html · mindmap.html · guide-*.html · coverletter.html(이동)
coach/                 자소서 코치 (index.html, assets/app.js 화면, assets/ai.js Claude 연결, assets/engine/ 기본 분석 엔진, test/)
assets/store.js        공용 저장소(IndexedDB)·백업·역량 키워드 사전·채용 일정 도우미
assets/competencies.js 공용 역량 14개
assets/claudechat.js   내 Claude에서 코칭받기·빠른 점검
assets/ai.js           경험 키워드의 Claude 연결·AI 설정 창
assets/base.css        공통 스타일
programs.json          사회공헌 프로그램 데이터 1,417건 (data/ 에 원본과 추출 스크립트)
vendor/                Anthropic SDK 1.7.0 브라우저 번들, pdf.js 4.10.38 (Apache-2.0)
tests/e2e/             브라우저 테스트
android/               안드로이드 앱(웹뷰) — android/ 가 바뀌면 GitHub Actions 가 APK 를 빌드
CLAUDE.md              이 저장소에서 이어서 작업할 때의 안내 (구조·데이터·규칙·테스트·배포)
```

## 배포
GitHub Pages(main 브랜치 루트)로 배포됩니다. 빌드 과정이 없으며 main 에 올리면 1~2분 뒤 반영됩니다.

## 데이터 갱신
새 사회공헌백서가 나오면 `data/scripts`의 추출 스크립트를 다시 실행한 뒤 `programs.json`을 교체하세요.

## 출처
보건복지부·한국사회복지협의회 사회공헌센터 「사회공헌백서」 2022·2023·2024·2025년판 부록
