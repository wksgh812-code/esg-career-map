# CLAUDE.md — jinromap 작업 안내

이 저장소에서 이어서 작업하는 Claude 를 위한 안내입니다. 사용자는 한국어로 대화하고, 사이트의 화면 문구·코드 주석·커밋 메시지도 한국어로 씁니다.

## 프로젝트 한눈에
- **jinromap**: 취업 준비생 한 사람이 쓰는 **개인용 정적 웹사이트**. ESG·사회공헌 기업 정보 → 공고·기업 분석 → 자기소개서 작성·첨삭 → 면접 대비 → 경험 정리 → 채용 일정.
- 예전 두 사이트를 합친 것: **ESG 커리어 맵**(이 저장소의 원래 내용) + **자소서 코치**(`wksgh812-code/jaso-coach` 에서 `coach/` 로 옮김. 그 저장소는 이제 새 주소로 넘겨 주는 페이지만 있음).
- 배포: GitHub Pages, main 브랜치 루트 → https://wksgh812-code.github.io/esg-career-map/ (빌드 없음, 푸시 후 1~2분).
- **서버 없음.** 모든 데이터는 사용자 브라우저(IndexedDB)에만 있다. AI 는 사용자가 입력한 본인 Claude API 키로 브라우저에서 직접 호출하거나, claude.ai 새 대화를 열어 준다.
- 휴대폰에서는 브라우저의 "홈 화면에 추가"(manifest.webmanifest)로 앱처럼 쓴다. 안드로이드 앱(APK)은 쓰지 않기로 해서 지웠다(필요하면 git 기록에서 되살릴 수 있음).

## 페이지와 파일
| 메뉴 | 파일 | 비고 |
|---|---|---|
| 홈 | `index.html` | 대시보드. 예전 기업 상세 주소 `./#c12` 는 `companies.html#c12` 로 넘김 |
| ESG 기업 | `companies.html` | 클래식 스크립트(모듈 아님). 공용 저장소는 `import('./assets/store.js')` 로 읽어 "내 준비" 표시 |
| (ESG 기업 안) 사회공헌 기획 | `proposals.html` | 내가 기획한 사회공헌 프로그램(기업명·분야·대상·기간·예산·배경·내용·효과·기업 연결) + 첨부 파일. 상단 메뉴는 ESG 기업, `subnav` 로 기업 정보 ↔ 사회공헌 기획. `proposals.html#new=<기업명>` 새 기획안, `#<id>` 보기, `#<id>/edit` 편집. 기업의 사회공헌백서 프로그램을 참고로 보여 주고, "내 Claude에서 다듬기" |
| 채용 달력 | `calendar.html` | 지원서(`apps`)의 start·deadline·status 를 보여 줌 |
| 자소서 코치 | `coach/index.html`, `coach/assets/*` | 큰 SPA. 단계: posting·analysis·company·write·interview·bank |
| 경험 키워드 | `experiences.html`, `mindmap.html` | 경험 편집은 여기서만 |
| 채용 가이드 | `guide-market/questions/practice.html` | 정적 요약 |
| (이동) | `coverletter.html` | 예전 자기소개서 메뉴 → 자소서 코치로 넘김 |

공용 모듈 (`assets/`):
- `store.js` — **공용 저장소**(아래), 역량 키워드 사전 `KEYWORDS`, `strengths()`, 백업 창 `openBackup`, 채용 일정 도우미(`STATUSES`, `dday`, `ddayLabel`, `parseDeadline`), `newApp`/`newQuestion`, `toast`, `copyText`, `downloadFile`.
- `competencies.js` — **공용 역량 14개**(id·이름·설명·공고 탐지 키워드·작성 방법·예전 이름 aliases), `compIdOf`(예전 이름 → id).
- `claudechat.js` — "내 Claude에서 코칭받기"(문항 유형 `QTYPES`, 모드 `MODES`, `chatPrompt`, `openInClaude`, `projectFile`), 빠른 점검 `quickChecks`.
- `ai.js` — 경험 키워드 페이지의 Claude 호출·AI 설정 창(`bindSettingsButton`).
- `base.css` — 공통 색 토큰·상단 바·버튼 등. `coach/assets/styles.css` 는 같은 색 값을 따로 정의한다(자소서 코치는 base.css 를 쓰지 않음). 색을 바꾸면 **둘 다** 바꿀 것.

자소서 코치 (`coach/assets/`):
- `app.js` 화면 전체, `store.js` 공용 저장소를 감싼 얇은 어댑터(`state = { apps, currentId, companies }` ↔ 공용 profile), `ai.js` Claude 호출(분석·첨삭·면접·OCR·URL·웹 조사, 모두 JSON 스키마 구조화 출력), `engine/` 키 없이 도는 규칙 기반 엔진(analyzer·feedback·interview·words·company), `pdf.js`(pdf.js 로 PDF 글자 추출), `tiles.js`(긴 이미지를 타일로).
- 바로가기 주소: `coach/#app=<지원서id>&step=write&q=<문항id>`, `coach/#company=<기업명>&step=company`, `coach/#company=<기업명>&new=1&step=posting`, `coach/#new=1&step=posting`. 다른 페이지는 이 주소로 자소서 코치를 연다.

## 데이터 (가장 중요)
IndexedDB `esg-career-map` (버전 2): `kv/'profile'` 에 전체 상태, `texts/<자료id>` 에 기업 자료 본문.

```
profile (schema 4) = {
  experiences: [{ id, title, type, period, role, situation, task, action, result, keywords:[{kw, comp}], competencies:[역량id], example?, updatedAt }],
  apps:        [{ id, company, title(공고명), position, start, deadline:'YYYY-MM-DDTHH:MM', status, postingUrl, memo, postingText,
                  analysis, interview, questions:[{ id, title, limit, answer, versions[], feedback?, expIds[] }], updatedAt(ms) }],
  companies:   [{ id, key(normCompany), name, sources:[{ id, type, title, url, chars, addedAt, include }], includePosting, analysis, updatedAt }],
  proposals:   [{ id, company, title, field, target, period, budget, partner, status(idea|draft|done), background, content, effect, linkage,
                  files:[{ id, name, type, size, addedAt }], createdAt, updatedAt(ms) }],   // 첨부 본문은 texts 'pf:<파일id>' = data URL
  currentAppId, schema:4, coachMerged, seeded…, updatedAt(ISO)
}
```

규칙:
- 페이지는 시작할 때 `await ready()` 를 한 번 하고, 그다음 `load()`(깊은 사본)·`save(p)`(동기, 디스크는 뒤에서)를 쓴다.
- `save(p)` 는 이 페이지가 `load()` 이후 **바꾸지 않은 컬렉션(experiences·apps·companies)은 저장소의 최신 값으로 유지**한다 → 여러 탭에서 각자 다른 것을 고쳐도 덮어쓰지 않음. 새 컬렉션을 profile 에 추가하면 `COLLECTIONS` 에도 넣을 것.
- 다른 탭이 저장하면 `BroadcastChannel('ecm-profile')` → `onExternalChange(fn)` 으로 다시 그린다. 입력 후 미뤄 둔 저장은 `beforeHide(fn)` 에 등록해 탭을 닫을 때 실행한다.
- 사회공헌 기획안 첨부 파일은 texts 에 `pf:<파일id>` → data URL(파일 하나 15MB까지)로 둔다. 자소서 코치의 `allTexts` 는 `pf:` 를 빼고 읽는다. 백업 파일에도 들어간다.
- 큰 글(자료 본문)은 profile 에 넣지 말고 `putText/deleteText/allTexts` 로 `texts` 저장소에. profile 의 source 에는 `chars` 만.
- **localStorage 에는 큰 데이터를 쓰지 않는다**(약 5MB, 사이트 전체 공유). 쓰는 것: AI 키 `ecm-ai-key`·모델 `ecm-ai-model`(sessionStorage 또는 localStorage), 탭을 닫을 때의 임시 사본 `ecm-profile-pending`, 작은 화면 설정(`ecm`, 가이드 체크), 마지막 백업 시각 `jinromap-last-backup`.
- 예전 데이터 자동 합치기(`ready()` 안): ESG 커리어 맵 localStorage(`ecm-profile-v1`), 채용 달력 `postings`·자기소개서 `letters` → `apps`(`legacyToApps`), 자소서 코치 IndexedDB `jaso-coach`·`jc-profile-v1` → apps·companies·texts·경험(`mergeCoach`, `coachMerged` 로 한 번만). 이 코드는 예전 사용자를 위해 **지우지 말 것**.
- 백업: `exportAll()` 한 파일(texts 포함, AI 키 제외). `parseBackup` 은 jinromap 백업이면 전체 바꾸기, 예전 두 사이트 백업이면 합치기. `applyBackup` 으로 반영.
- 데이터 모양을 바꿀 때는 `SCHEMA` 를 올리고 `fix()` 에 옮기는 코드를 넣고, `tests/e2e/merge.e2e.cjs` 에 예전 모양 데이터로 테스트를 추가한다.

## 역량 14개
`assets/competencies.js` 하나만 고친다. 경험(id 저장)·마인드맵·홈·자소서 코치 기본 분석(`engine/analyzer.js` 의 `COMPETENCY_DICT` 가 이 목록을 씀)·AI 분석(응답의 `category` 가 14개 이름 enum)·면접 질문(`engine/interview.js` 의 `COMPETENCY_Q`, 이름 키)이 모두 따른다. 이름을 바꾸면 예전 이름을 `aliases` 에 남길 것.

## AI
- 모델: 기본 `claude-opus-5-5`, 사용자가 AI 설정에서 Sonnet 5.5·Haiku 5.5 를 고를 수 있다(`coach/assets/ai.js`·`assets/ai.js` 의 `MODELS`, 두 곳의 키·모델 저장 이름은 같다).
- SDK 는 `vendor/anthropic-sdk-1.7.0.mjs` 를 직접 불러온다(`dangerouslyAllowBrowser: true`). 이 버전은 API 키를 `Authorization: Bearer` 헤더로 보낸다(정상).
- Opus·Sonnet 요청에는 거절 시 대체 모델(`betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default'`)을 켠다. Haiku 5.5 는 이 기능이 없다.
- 구조화 출력은 `output_config.format = { type: 'json_schema', schema }`(스키마는 `additionalProperties: false`, 모든 필드 required). 웹 도구는 Opus·Sonnet 은 `web_search_20260209`·`web_fetch_20260209`, Haiku 는 `_20250305`·`_20250910`. `pause_turn` 이면 응답을 붙여 다시 보낸다.
- **키가 없거나 AI 가 실패해도 화면이 동작해야 한다**: 공고 분석·첨삭·면접·기업 분석은 `engine/` 규칙 기반 결과로 대신하고 경고를 보여 준다(`withFallback`).
- AI 결과에 없는 사실(경험·수치)을 지어내지 않게 하는 지시를 프롬프트에 유지한다.
- Claude API 코드를 고칠 때는 claude-api 스킬로 최신 사용법을 확인할 것.

## 디자인·화면 규칙
- 모든 페이지의 상단 메뉴는 **같은 6개, 같은 순서**: 홈 · ESG 기업 · 채용 달력 · 자소서 코치 · 경험 키워드 · 채용 가이드. 현재 메뉴에 `aria-current="page"`. 페이지를 추가하면 10개 페이지의 `<nav class="nav">` 를 모두 고치고 `tests/e2e/site.e2e.cjs` 의 `PAGES`·`MENU` 도 고친다. 자소서 코치는 `../` 경로.
- 휴대폰 폭(390px)에서 가로로 넘치면 안 된다(테스트가 확인).
- 사용자에게 보이는 문구는 쉬운 한국어. 버튼은 무엇이 일어나는지 말한다.
- 색감은 **남색·흰색**: 강조 `--accent:#1b2f5e`(남색), 배경 `--bg:#f2f4f8`, 카드 흰색. 다크 모드는 깊은 남색 배경(`#0a1120`)에 밝은 남청색 강조(`#8eaaf0`). 경고·마감은 주황(`--job`)·빨강(`--bad`)만 예외로 쓴다.
- 다크 모드: 색은 CSS 변수만 쓴다.
- **모든 페이지는 벤토 카드 모양**: 테두리 대신 큰 둥근 모서리(카드 24px, 작은 카드 18~20px)와 부드러운 그림자 `--shadow`, 카드 사이 간격. 좌측 목록(`.side`)도 떠 있는 둥근 카드, 목록 항목은 둥근 줄(선택은 남색 테두리). 버튼·입력 12px(`--r-ctl`), 메뉴·칩·토스트는 알약 모양. 토큰은 `base.css`(`--r-card`·`--r-ctl`·`--shadow`)와 `coach/assets/styles.css`(`--radius`·`--shadow`), `companies.html` 안에 따로 있다(세 곳 모두 맞출 것).
- 홈(`index.html`)은 아이폰 위젯 같은 **벤토 그리드**: 4열(태블릿·휴대폰 2열) 격자에 크기가 다른 둥근 타일(`.tile`, 모서리 28px). `.w2` 가로 2칸, `.h2` 세로 2칸, `grid-auto-flow: dense`. 대표 타일은 남색 바탕 흰 글씨(`.tile.navy`). 새 정보는 타일 하나로 추가한다.
- 사이트 아이콘(`assets/icons/`)은 남색 바탕에 흰 나침반 + jinromap.

## 테스트 (푸시 전에 둘 다 통과시킬 것)
```bash
npm test
```
```bash
npm run test:e2e
```
- `npm test` → `coach/test/*.test.js` (분석 엔진·단어 집계·타일 계산).
- `npm run test:e2e` → `tests/e2e/*.e2e.cjs` 를 하나씩 실행(합쳐 3~5분). `harness.cjs` 가 저장소를 `/esg-career-map/` 경로로 띄우고(실제 배포와 같은 경로), Claude API 는 `mockClaude` 로 가짜 응답을 준다. 실제 API 키로는 돌리지 않는다.
  - `merge.e2e.cjs` 예전 데이터 합치기·탭 간 덮어쓰기 방지·백업/복원 · `site.e2e.cjs` 메뉴·홈·기업→지원서→달력 흐름·Claude 코칭·예전 주소·휴대폰 · `coach.e2e.cjs` 자소서 코치 기능(기본/AI)·기업 분석·PDF·큰 자료·경험 추천
- Playwright 는 이 클라우드 환경에 미리 설치돼 있다(`require('playwright')`). 다른 곳에서는 `npm i -D playwright && npx playwright install chromium`.
- 화면을 바꿨으면 스크린샷을 찍어 직접 확인한다(데스크톱 1440px, 휴대폰 390px).

## 작업 방식
- main 에 바로 커밋·푸시해 왔다(사용자 요청). 커밋 메시지는 한국어로, 바꾼 내용을 항목으로.
- 큰 변경은 단계로 나눠 단계마다 테스트·배포하고 사용자에게 결과를 보고했다.
- 사회공헌 데이터(`programs.json`)는 백서 원문 추출 결과다. 손으로 고치지 말고 `data/scripts` 로 다시 만든다.
- 공공기관 채용 API(잡알리오·고용24) 연결 시험 스크립트와 결과는 정리해서 지웠다(키 미등록으로 실패했던 시험). 연동할 때는 새로 만들고, 예전 시험 코드는 git 기록에 있다.

## 앞으로 할 만한 것 (사용자와 상의 후)
- 채용 공고 API(고용24·잡알리오) 연동으로 기업 상세에 진행 중인 공고 표시
- 자소서 맞춤법 검사, 지원서별 면접 모의 연습(음성), 합격 자소서 비교
- 여러 기기 동기화(구글 드라이브 등에 백업 파일 자동 저장)
- `jaso-coach` 저장소 보관(archive) — 사용자가 GitHub 에서 직접

## 알려진 한계
- 사람인·잡코리아 등 로그인·자바스크립트 페이지는 URL 불러오기가 안 될 수 있다(Claude 웹 가져오기가 서버 쪽에서 읽음). 붙여넣기·이미지로 대신.
- 단어 집계는 형태소 분석기 없는 규칙 기반이라 동사 일부가 섞일 수 있다.
- 데이터는 브라우저 하나에만 있다. 기기를 옮길 때는 백업 파일.
