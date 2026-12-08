// jinromap 공용 데이터 모듈: 저장소, 역량·키워드 사전, 백업, 채용 일정 도우미. 모든 데이터는 이 브라우저(IndexedDB)에만 저장된다.
// (KEY 는 통합 전 localStorage 키 — 처음 열 때 IndexedDB 로 옮긴다)
const KEY = 'ecm-profile-v1';

// 역량 목록은 jinromap 전체가 같이 쓰는 assets/competencies.js 에 있다 (14개)
import { COMPETENCIES, compName, compIdOf } from './competencies.js';
export { COMPETENCIES, compName, compIdOf };

export const EXP_TYPES = ['인턴·직무', '프로젝트·공모전', '동아리·학회', '봉사·사회공헌', '대외활동', '아르바이트', '학업·연구', '기타'];

// 경험 글에서 키워드를 제안하는 사전. 패턴이 보이면 키워드와 연결 역량을 제안한다.
export const KEYWORDS = [
  { kw: '협업', comp: 'collab', re: /협업|협력|함께|팀원|공동|팀 ?프로젝트/ },
  { kw: '갈등 조정', comp: 'collab', re: /갈등|조율|조정|설득|중재|의견 차이|이견/ },
  { kw: '커뮤니케이션', comp: 'collab', re: /소통|발표|커뮤니케이션|공유|보고|피드백/ },
  { kw: '팀 리딩', comp: 'lead', re: /팀장|리더|이끌|주도|총괄|대표|회장|부장/ },
  { kw: '교육·멘토링', comp: 'lead', re: /교육|멘토|강의|튜터|가르치|코칭/ },
  { kw: '동기 부여', comp: 'lead', re: /동기|독려|격려|참여율|사기/ },
  { kw: '기획', comp: 'plan', re: /기획|설계|전략|로드맵|구상/ },
  { kw: '목표 설정', comp: 'plan', re: /목표|KPI|지표|계획을 세/ },
  { kw: '일정 관리', comp: 'plan', re: /일정|마감|기한|스케줄|우선순위/ },
  { kw: '데이터 분석', comp: 'data', re: /데이터|분석|통계|엑셀|파이썬|Python|SQL|시각화|대시보드/i },
  { kw: '조사·리서치', comp: 'data', re: /조사|리서치|인터뷰|벤치마킹|설문|사례 분석|자료를 찾/ },
  { kw: '성과 수치화', comp: 'drive', re: /\d+(\.\d+)?\s*(%|퍼센트|배|명|건|개|원|만 ?원|시간|회|점)/ },
  { kw: '실행력', comp: 'drive', re: /실행|추진|완수|달성|성공적으로|마무리/ },
  { kw: '문제 정의', comp: 'problem', re: /문제|원인|병목|불편|한계/ },
  { kw: '개선', comp: 'problem', re: /개선|해결|보완|바꾸|고쳐/ },
  { kw: '효율화', comp: 'problem', re: /효율|프로세스|절차|자동화|단축|간소화/ },
  { kw: '책임감', comp: 'resp', re: /책임|맡은|약속|성실/ },
  { kw: '꾸준함', comp: 'resp', re: /끝까지|꾸준|매일|매주|지속적으로|포기하지/ },
  { kw: '새로운 도전', comp: 'challenge', re: /처음|도전|새로운 분야|낯선|시도/ },
  { kw: '실패 극복', comp: 'challenge', re: /실패|좌절|어려움|위기|극복|시행착오/ },
  { kw: '아이디어 제안', comp: 'creative', re: /아이디어|창의|고안|제안|새롭게/ },
  { kw: '콘텐츠 제작', comp: 'creative', re: /콘텐츠|디자인|영상|카드뉴스|SNS|홍보물|블로그/i },
  { kw: '고객 이해', comp: 'customer', re: /고객|사용자|이용자|수혜자|참여자|주민|민원/ },
  { kw: '파트너십', comp: 'customer', re: /이해관계자|협약|파트너|지자체|NGO|비영리|기관과/i },
  { kw: '외국어', comp: 'global', re: /영어|외국어|토익|토플|통역|번역|중국어|일본어|스페인어/ },
  { kw: '해외 경험', comp: 'global', re: /해외|교환학생|국제|유학|글로벌|다문화/ },
  { kw: '사회공헌', comp: 'esg', re: /봉사|사회공헌|기부|나눔|자원봉사|후원/ },
  { kw: '환경·탄소', comp: 'esg', re: /환경|탄소|기후|친환경|재활용|에너지|플라스틱|업사이클/ },
  { kw: '지역사회', comp: 'esg', re: /지역|마을|농촌|소상공인|상생|전통시장/ },
  { kw: '취약계층 지원', comp: 'esg', re: /취약|장애|노인|어르신|아동|청소년|다문화 가정|저소득|자립준비/ },
  { kw: 'ESG 경영', comp: 'esg', re: /ESG|지속가능|SDGs|지배구조|윤리경영|사회적 가치/i },
  { kw: '전공·실무 지식', comp: 'expertise', re: /전공|실무|현장 ?실습|인턴십|직무 ?교육|포트폴리오/ },
  { kw: '자격·도구 활용', comp: 'expertise', re: /자격증|기사 ?자격|컴활|ADsP|SQLD|정보처리|툴을|프로그램을 활용|능숙/ },
  { kw: '자기계발', comp: 'growth', re: /공부|학습|독학|스터디|강의를 듣|온라인 강의|배웠|익혔/ },
  { kw: '피드백 수용', comp: 'growth', re: /피드백을 반영|조언을 듣|회고|돌아보|개선점을 찾/ },
];

export function suggestKeywords(text, have = []) {
  const t = text || '';
  const out = [];
  for (const k of KEYWORDS) {
    if (have.some(h => h.kw === k.kw)) continue;
    const m = t.match(k.re);
    if (m) out.push({ kw: k.kw, comp: k.comp, hint: m[0] });
  }
  return out;
}

// ================= jinromap 공용 저장소 =================
// 모든 데이터는 이 브라우저 안 IndexedDB('esg-career-map' DB)에만 저장한다. 서버로 보내지 않는다.
//   kv/'profile' : 경험, 지원서(공고+자소서+분석+면접), 기업 자료 목록·분석, 설정 값 — 아래 empty() 모양
//   texts/<id>   : 기업 자료 본문(IR·후기 등, 클 수 있음)
// 페이지는 시작할 때 await ready() 한 번만 기다리면, 그 뒤로는 load()/save() 를 동기로 쓴다(디스크 쓰기는 뒤에서).
// 탭을 닫을 때 쓰기가 덜 끝났으면 localStorage 에 임시 사본(PENDING)을 남겨 다음에 열 때 반영한다.
// 다른 탭에서 저장하면 BroadcastChannel('ecm-profile')로 알리고 onExternalChange 콜백이 다시 그린다.
// IndexedDB 를 못 쓰는 브라우저는 localStorage(KEY, TEXTS_LS)에 저장한다(약 5MB 한도).
//
// 데이터 모양 (schema 3)
//   experiences[] : { id, title, type, period, role, situation, task, action, result, keywords:[{kw, comp}], competencies:[역량 id], example?, updatedAt }
//   apps[]        : 지원서 = 공고 하나 { id, company, title(공고명), position(직무), start, deadline('YYYY-MM-DDTHH:MM'), status, postingUrl, memo,
//                    postingText, analysis, interview, questions:[{ id, title, limit, answer, versions[], feedback?, expIds[] }], example?, updatedAt(ms) }
//   companies[]   : { id, key(정규화한 기업명), name, sources:[{ id, type, title, url, chars, addedAt, include }], includePosting, analysis, updatedAt }
//   proposals[]   : 내가 기획한 사회공헌 프로그램 (schema 4) { id, company, title, field, target, period, budget, partner, status,
//                    background, content, effect, linkage, files:[{ id, name, type, size, addedAt }], createdAt, updatedAt(ms) }
//                    첨부 파일 본문은 texts 저장소에 'pf:<파일id>' → data URL 로 둔다.
//   currentAppId  : 자소서 코치에서 마지막으로 연 지원서
const SCHEMA = 4;
const empty = () => ({ experiences: [], apps: [], companies: [], proposals: [], currentAppId: null, schema: SCHEMA, updatedAt: null });
const valid = (p) => p && typeof p === 'object' && Array.isArray(p.experiences);
const readLS = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const stamp = (p) => Date.parse(p?.updatedAt || 0) || 0;
const COLLECTIONS = ['experiences', 'apps', 'companies', 'proposals'];

/** 통합 전(ESG 커리어 맵) 채용 달력 공고·자기소개서 글 → 지원서 */
export function legacyToApps(p) {
  const apps = [];
  const byId = new Map();
  for (const x of p.postings || []) {
    if (x.example) continue;                                   // 손대지 않은 예시 공고는 옮기지 않음
    const a = newApp({ id: x.id, company: x.company || '', title: x.title || '', position: x.role || '', start: x.start || '', deadline: x.deadline || '',
      status: x.status || 'interest', postingUrl: x.url || '', memo: x.memo || '', updatedAt: Date.parse(x.updatedAt || 0) || Date.now() });
    a.questions = [];
    apps.push(a); byId.set(a.id, a);
  }
  for (const l of p.letters || []) {
    if (l.example && !(l.body || '').trim()) continue;          // 빈 예시 문항
    const q = { id: l.id, title: l.question || '', limit: l.limit || 0, answer: l.body || '', versions: [], expIds: l.expIds || [] };
    let a = l.postingId && byId.get(l.postingId);
    if (!a) {                                                   // 공고 없이 쓴 글: 기업·직무가 같은 것끼리 한 지원서로
      a = apps.find((x) => x._loose && x.company === (l.company || '') && x.position === (l.role || ''));
      if (!a) { a = newApp({ company: l.company || '', position: l.role || '', status: 'writing' }); a.questions = []; a._loose = true; apps.push(a); }
    }
    a.questions.push(q);
  }
  for (const a of apps) { delete a._loose; if (!a.questions.length) a.questions.push(newQuestion()); }
  return apps;
}

/** 예전 모양을 지금 모양(schema 4)으로 맞춘다. schema 3 → 4 는 proposals(사회공헌 기획안) 컬렉션 추가뿐 */
function fix(p) {
  for (const k of COLLECTIONS) if (!Array.isArray(p[k])) p[k] = [];
  if ((p.schema || 0) < SCHEMA) {
    if (Array.isArray(p.postings) || Array.isArray(p.letters)) {
      const have = new Set(p.apps.map((a) => a.id));
      p.apps.push(...legacyToApps(p).filter((a) => !have.has(a.id)));
      p.legacyMoved = { postings: (p.postings || []).length, letters: (p.letters || []).length };
      delete p.postings; delete p.letters;
    }
    p.schema = SCHEMA;
  }
  return p;
}

export function newQuestion(title = '지원 동기와 입사 후 포부를 작성해 주세요.', limit = 1000) {
  return { id: uid(), title, limit, answer: '', versions: [], expIds: [] };
}
/** 새 지원서(공고 하나). 채용 달력·자소서 코치·홈에서 같이 쓴다 */
export function newApp(fields = {}) {
  return { id: uid(), company: '', title: '', position: '', start: '', deadline: '', status: 'interest', postingUrl: '', memo: '',
    postingText: '', analysis: null, interview: null, questions: [newQuestion()], updatedAt: Date.now(), ...fields };
}

const DB_NAME = 'esg-career-map';
const DB_STORES = ['kv', 'texts'];
const PENDING = 'ecm-profile-pending';
const TEXTS_LS = 'jc-texts-v1';
let cache = empty();
let loadedSnap = {};          // 이 페이지가 마지막으로 load() 한 시점의 컬렉션 (바꾸지 않은 컬렉션은 저장 때 최신 값을 유지)
let backend = 'idb';
let readyPromise = null;
let writing = null, dirty = false;
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('ecm-profile') : null;
const listeners = new Set();
export let migrated = false;          // 예전 localStorage 데이터를 옮겼는지
export let mergedNotice = '';         // 이번에 합친 내용 안내 (자소서 코치 DB·채용 달력·자기소개서)
export const storageBackend = () => backend;

let dbPromise = null;
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB 없음'));
      const upgrade = (db) => { for (const n of DB_STORES) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); };
      const req = indexedDB.open(DB_NAME, 2);
      req.onupgradeneeded = () => upgrade(req.result);
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => { db.close(); dbPromise = null; };
        if (DB_STORES.some((n) => !db.objectStoreNames.contains(n))) {
          // 저장소 일부 없이 DB 만 있는 경우: 버전을 올려 만든다
          const v = db.version + 1; db.close();
          const up = indexedDB.open(DB_NAME, v);
          up.onupgradeneeded = () => upgrade(up.result);
          up.onsuccess = () => { up.result.onversionchange = () => { up.result.close(); dbPromise = null; }; resolve(up.result); };
          up.onerror = () => reject(up.error);
          return;
        }
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('예전 버전 페이지가 다른 탭에 열려 있습니다. 다른 jinromap 탭을 닫고 새로고침해 주세요.'));
    });
    dbPromise.catch(() => { dbPromise = null; });
  }
  return dbPromise;
}
async function idb(mode, fn, store = 'kv') {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode, { durability: 'strict' });
    const r = fn(t.objectStore(store));
    t.oncomplete = () => resolve(r && r.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('저장이 취소되었습니다.'));
  });
}

/** 통합 전 자소서 코치 DB('jaso-coach')를 읽는다. 없으면 만들지 않고 null */
function readCoachDb() {
  return new Promise((resolve) => {
    let req;
    try { req = indexedDB.open('jaso-coach'); } catch (e) { return resolve(null); }
    req.onupgradeneeded = () => req.transaction.abort();
    req.onerror = () => resolve(null);
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv') || !db.objectStoreNames.contains('texts')) { db.close(); return resolve(null); }
      const t = db.transaction(['kv', 'texts']);
      const prof = t.objectStore('kv').get('profile'), keys = t.objectStore('texts').getAllKeys(), vals = t.objectStore('texts').getAll();
      t.oncomplete = () => { db.close(); resolve({ profile: prof.result, texts: new Map(keys.result.map((k, i) => [k, vals.result[i]])) }); };
      t.onerror = () => { db.close(); resolve(null); };
    };
  });
}

/** 자소서 코치(통합 전) 데이터를 공용 데이터에 합친다: 지원서·기업 자료(목록+본문)·남은 경험 */
async function mergeCoach(p) {
  const found = await readCoachDb();
  let cp = found?.profile || null, texts = found?.texts || new Map();
  const pend = readLS('jc-profile-pending'), old = readLS('jc-profile-v1');
  for (const c of [pend, old]) if (c && Array.isArray(c.apps) && (!cp || (Date.parse(c.updatedAt || 0) || c.updatedAt || 0) > (Date.parse(cp.updatedAt || 0) || cp.updatedAt || 0))) cp = c;
  if (!cp || !Array.isArray(cp.apps)) return '';
  const r = importCoach(p, cp, texts);
  for (const [id, t] of r.texts) await putText(id, t);
  return `자소서 코치 지원서 ${r.apps}개${r.sources ? `, 기업 자료 ${r.sources}개` : ''}${r.exps ? `, 경험 ${r.exps}개` : ''}`;
}

/** 자소서 코치 형식(cp)을 p 에 합친다 (같은 id 는 더 최근 것). 자료 본문은 { texts } 로 돌려준다 */
function importCoach(p, cp, texts = new Map()) {
  const out = { apps: 0, sources: 0, exps: 0, texts: new Map() };
  const apps = new Map(p.apps.map((a) => [a.id, a]));
  for (const a of cp.apps || []) {
    const cur = apps.get(a.id);
    const mergedApp = { ...newApp(), ...a, questions: (a.questions || []).map((q) => ({ expIds: [], versions: [], ...q })) };
    if (!cur || (a.updatedAt || 0) >= (cur.updatedAt || 0)) { apps.set(a.id, cur ? { ...cur, ...mergedApp } : mergedApp); out.apps++; }
  }
  p.apps = [...apps.values()];
  for (const c of cp.companies || []) {
    const sources = (c.sources || []).map((s) => {
      if (typeof s.text === 'string') { texts.set(s.id, s.text); s = { ...s, chars: s.text.length }; delete s.text; }
      return s;
    });
    const mine = p.companies.find((x) => x.key === c.key);
    if (!mine) { p.companies.push({ ...c, sources }); out.sources += sources.length; }
    else {
      const ids = new Set(mine.sources.map((s) => s.id));
      const add = sources.filter((s) => !ids.has(s.id));
      mine.sources.push(...add); out.sources += add.length;
      if (!mine.analysis && c.analysis) mine.analysis = c.analysis;
    }
    for (const s of sources) if (texts.has(s.id)) out.texts.set(s.id, texts.get(s.id));
  }
  if (cp.currentId && !p.currentAppId) p.currentAppId = cp.currentId;
  // 통합 전 경험 은행에만 있던 경험 (2단계에서 대부분 옮겨졌지만 혹시 남은 것)
  const have = new Set(p.experiences.map((e) => e.id));
  for (const x of cp.experiences || []) {
    if (x.esgId || have.has(x.id) || !(x.title || x.s || x.a)) continue;
    p.experiences.push({ id: x.id, title: x.title || '', type: '기타', period: x.period || '', role: x.role || '', situation: x.s || '', task: x.t || '', action: x.a || '', result: x.r || '',
      keywords: [], competencies: [...new Set((x.competencies || []).map(compIdOf).filter(Boolean))], updatedAt: new Date(x.updatedAt || Date.now()).toISOString() });
    out.exps++;
  }
  return out;
}

/** 페이지 시작 때 한 번: 불러오기 + 예전 데이터 옮기기·합치기 */
export function ready() {
  if (!readyPromise) readyPromise = (async () => {
    try { await openDb(); }
    catch (e) {
      console.warn('IndexedDB 를 쓸 수 없어 localStorage 에 저장합니다.', e);
      backend = 'local';
      const p = readLS(KEY);
      cache = valid(p) ? fix(p) : empty();
      snapshot();
      return;
    }
    let p = await idb('readonly', (s) => s.get('profile'));
    const legacy = readLS(KEY);
    if (valid(legacy) && !valid(p)) { p = legacy; migrated = true; }              // 예전 localStorage 데이터
    const pending = readLS(PENDING);
    if (valid(pending) && stamp(pending) >= stamp(p)) p = pending;               // 탭을 닫을 때 남긴 최신 사본
    p = valid(p) ? p : empty();
    const before = { postings: (p.postings || []).filter((x) => !x.example).length, letters: (p.letters || []).filter((l) => !(l.example && !(l.body || '').trim())).length };
    p = fix(p);
    const notes = [];
    if (before.postings || before.letters) notes.push(`채용 달력 공고 ${before.postings}개·자기소개서 글 ${before.letters}개를 지원서로 옮김`);
    if (!p.coachMerged) {
      try {
        const m = await mergeCoach(p); if (m) notes.push(m);
        p.coachMerged = true;
        for (const k of ['jc-profile-v1', 'jc-profile-pending']) { try { localStorage.removeItem(k); } catch (e) { /* 무시 */ } }
      } catch (e) { console.error('자소서 코치 데이터 합치기 실패 (다음에 다시 시도)', e); }
    }
    mergedNotice = notes.length ? `데이터를 하나로 합쳤습니다: ${notes.join(', ')}` : '';
    if (!p.updatedAt) p.updatedAt = new Date().toISOString();
    await idb('readwrite', (s) => s.put(p, 'profile'));
    for (const k of [KEY, PENDING]) { try { localStorage.removeItem(k); } catch (e) { /* 무시 */ } }
    cache = p;
    snapshot();
  })();
  return readyPromise;
}
function snapshot() { loadedSnap = Object.fromEntries(COLLECTIONS.map((k) => [k, JSON.stringify(cache[k])])); }

/** 저장된 데이터의 사본 (페이지가 고쳐도 save 전까지는 저장되지 않음) */
export function load() {
  snapshot();
  return JSON.parse(JSON.stringify(cache));
}
/** 저장. 이 페이지가 load() 이후 바꾸지 않은 컬렉션(경험·지원서·기업)은 다른 탭이 저장한 최신 값을 유지한다 */
export function save(p) {
  for (const k of COLLECTIONS) {
    if (k in loadedSnap && JSON.stringify(p[k]) === loadedSnap[k]) p[k] = JSON.parse(JSON.stringify(cache[k]));
  }
  p.updatedAt = new Date().toISOString();
  cache = JSON.parse(JSON.stringify(p));
  snapshot();
  if (backend === 'local') {
    try { localStorage.setItem(KEY, JSON.stringify(p)); notify(); return true; } catch (e) { return false; }
  }
  dirty = true;
  if (!writing) writing = (async () => {
    while (dirty) {
      dirty = false;
      try { await idb('readwrite', (s) => s.put(cache, 'profile')); }
      catch (e) { console.error(e); toast('저장하지 못했습니다. "백업·복원"으로 백업 파일을 받아 두세요.'); break; }
    }
    writing = null;
    notify();
  })();
  return true;
}
/** 저장이 디스크까지 끝나기를 기다린다 (테스트·백업 전에) */
export async function flushed() { while (writing) await writing; }

/** 다른 탭(또는 다른 페이지)이 저장했을 때 다시 그리기 */
export function onExternalChange(fn) { listeners.add(fn); }
function notify() { try { channel && channel.postMessage({ type: 'saved', at: Date.now() }); } catch (e) { /* 무시 */ } }
if (channel) channel.onmessage = async () => {
  if (backend !== 'idb' || dirty || writing) return;
  try {
    const p = await idb('readonly', (s) => s.get('profile'));
    if (valid(p) && stamp(p) !== stamp(cache)) { cache = fix(p); listeners.forEach((fn) => fn()); }
  } catch (e) { /* 무시 */ }
};
window.addEventListener('storage', (ev) => {
  if (backend === 'local' && ev.key === KEY) { const p = readLS(KEY); if (valid(p)) { cache = fix(p); listeners.forEach((fn) => fn()); } }
});
// 탭을 닫을 때: 페이지가 미뤄 둔 저장을 먼저 실행하고, 디스크 쓰기가 끝나지 않았으면 임시 사본을 남긴다
const hideHooks = new Set();
/** 탭을 닫거나 숨길 때 실행할 함수 (예: 입력 후 잠시 뒤로 미뤄 둔 저장을 바로 실행) */
export function beforeHide(fn) { hideHooks.add(fn); }
function hide() {
  hideHooks.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
  if (backend === 'idb' && (dirty || writing)) { try { localStorage.setItem(PENDING, JSON.stringify(cache)); } catch (e) { /* 무시 */ } }
}
window.addEventListener('pagehide', hide);
document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });

// ---------------- 기업 자료 본문 (texts) ----------------
export async function putText(id, text) {
  if (backend === 'local') { const all = readLS(TEXTS_LS) || {}; all[id] = text; localStorage.setItem(TEXTS_LS, JSON.stringify(all)); return; }
  await idb('readwrite', (s) => s.put(text, id), 'texts');
}
export async function getText(id) {
  if (backend === 'local') return (readLS(TEXTS_LS) || {})[id];
  return idb('readonly', (s) => s.get(id), 'texts');
}
export async function deleteText(id) {
  if (backend === 'local') { const all = readLS(TEXTS_LS) || {}; delete all[id]; try { localStorage.setItem(TEXTS_LS, JSON.stringify(all)); } catch (e) { /* 무시 */ } return; }
  await idb('readwrite', (s) => s.delete(id), 'texts');
}
export async function allTexts() {
  if (backend === 'local') return new Map(Object.entries(readLS(TEXTS_LS) || {}));
  const keys = await idb('readonly', (s) => s.getAllKeys(), 'texts');
  const vals = await idb('readonly', (s) => s.getAll(), 'texts');
  return new Map(keys.map((k, i) => [k, vals[i]]));
}

// ---------------- 저장 공간 ----------------
/** 저장 공간 정보: { backend, quota(바이트), persisted } */
export async function storageInfo() {
  const out = { backend, quota: null, persisted: false };
  try { const e = await navigator.storage.estimate(); out.quota = e.quota ?? null; } catch (e) { /* 무시 */ }
  try { out.persisted = !!(await navigator.storage.persisted()); } catch (e) { /* 무시 */ }
  return out;
}
export async function requestPersist() { try { return !!(await navigator.storage.persist()); } catch (e) { return false; } }
export function formatBytes(n) {
  if (n == null) return '알 수 없음';
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}GB`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(n / 1e3))}KB`;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// 경험 전체를 모아 강점 키워드·역량을 집계한다.
export function strengths(p) {
  const kw = new Map(), comp = new Map();
  for (const e of p.experiences) {
    for (const k of e.keywords || []) {
      const v = kw.get(k.kw) || { kw: k.kw, comp: k.comp, count: 0, exps: [] };
      v.count++; v.exps.push(e.id); kw.set(k.kw, v);
    }
    for (const c of e.competencies || []) {
      const v = comp.get(c) || { id: c, name: compName(c), count: 0, exps: [] };
      v.count++; v.exps.push(e.id); comp.set(c, v);
    }
  }
  return {
    keywords: [...kw.values()].sort((a, b) => b.count - a.count || a.kw.localeCompare(b.kw, 'ko')),
    competencies: [...comp.values()].sort((a, b) => b.count - a.count),
  };
}

export function expText(e) {
  return [e.title, e.role, e.situation, e.task, e.action, e.result].filter(Boolean).join('\n');
}
export function expSummary(e) {
  const parts = [
    `제목: ${e.title || '(제목 없음)'} (${e.type || '기타'}${e.period ? ', ' + e.period : ''})`,
    e.role && `역할: ${e.role}`,
    e.situation && `상황: ${e.situation}`,
    e.task && `과제: ${e.task}`,
    e.action && `행동: ${e.action}`,
    e.result && `결과: ${e.result}`,
    (e.keywords || []).length && `키워드: ${e.keywords.map(k => k.kw).join(', ')}`,
    (e.competencies || []).length && `역량: ${e.competencies.map(compName).join(', ')}`,
  ];
  return parts.filter(Boolean).join('\n');
}

// ---------------- 백업 (jinromap 전체를 파일 하나로) ----------------
/** 전체 백업: 경험·지원서·기업 자료(본문 포함). AI 키는 넣지 않는다 */
export async function exportAll() {
  await flushed();
  const texts = await allTexts();
  try { localStorage.setItem('jinromap-last-backup', String(Date.now())); } catch (e) { /* 무시 */ }   // 홈의 백업 알림용
  return JSON.stringify({ app: 'jinromap', version: SCHEMA, exportedAt: new Date().toISOString(), ...cache, texts: Object.fromEntries(texts) }, null, 2);
}
/** 백업 파일 읽기 → { profile, texts, mode, summary }
 *  jinromap 백업은 전체 바꾸기, 통합 전 백업(ESG 커리어 맵·자소서 코치)은 지금 데이터에 합치기 */
export function parseBackup(text) {
  const d = JSON.parse(text);
  if (d && d.app === 'jinromap' && Array.isArray(d.experiences)) {
    const texts = new Map(Object.entries(d.texts || {}));
    const p = fix({ ...d }); delete p.texts; delete p.app; delete p.version; delete p.exportedAt;
    return { profile: p, texts, mode: 'replace', summary: summary(p, [...texts.keys()].filter((k) => !k.startsWith('pf:')).length) };
  }
  const p = JSON.parse(JSON.stringify(cache));
  const texts = new Map();
  if (d && Array.isArray(d.experiences) && Array.isArray(d.letters)) {           // ESG 커리어 맵 백업
    const ids = new Set(p.experiences.map((e) => e.id));
    for (const e of d.experiences) { if (ids.has(e.id)) p.experiences = p.experiences.map((x) => (x.id === e.id ? e : x)); else p.experiences.push(e); }
    const have = new Set(p.apps.map((a) => a.id));
    p.apps.push(...legacyToApps(d).filter((a) => !have.has(a.id)));
    return { profile: p, texts, mode: 'merge', summary: `예전 ESG 커리어 맵 백업(경험 ${d.experiences.length}개, 공고 ${(d.postings || []).length}개, 자기소개서 ${d.letters.length}개)을 지금 데이터에 합칩니다` };
  }
  if (d && (d.app === 'jaso-coach' || Array.isArray(d.apps))) {                    // 자소서 코치 백업
    const r = importCoach(p, d);
    return { profile: p, texts: r.texts, mode: 'merge', summary: `예전 자소서 코치 백업(지원서 ${(d.apps || []).length}개, 기업 자료 ${r.sources}개, 경험 ${r.exps}개)을 지금 데이터에 합칩니다` };
  }
  throw new Error('jinromap 백업 파일이 아닙니다.');
}
function summary(p, nTexts) {
  return `경험 ${p.experiences.filter((e) => !e.example).length}개, 지원서 ${p.apps.length}개, 기업 ${p.companies.length}곳(자료 ${nTexts}개), 사회공헌 기획안 ${(p.proposals || []).length}개`;
}
/** 백업 반영: replace 면 자료 본문까지 모두 바꾸고, merge 면 더하기만 한다 */
export async function applyBackup({ profile, texts, mode }) {
  if (mode === 'replace' && backend === 'idb') await idb('readwrite', (s) => s.clear(), 'texts');
  if (mode === 'replace' && backend === 'local') { try { localStorage.removeItem(TEXTS_LS); } catch (e) { /* 무시 */ } }
  for (const [id, t] of texts) await putText(id, t);
  loadedSnap = {};                       // 백업 내용 그대로 저장
  save(profile);
  await flushed();
  listeners.forEach((fn) => fn());
}
export function currentSummary() { return summary(cache, cache.companies.reduce((n, c) => n + (c.sources || []).length, 0)); }

export function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false;
  clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 2200);
}
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function setHeaderHeight() {
  const f = () => { const h = document.querySelector('.top'); if (h) document.documentElement.style.setProperty('--hdr', h.offsetHeight + 'px'); };
  f(); window.addEventListener('resize', f);
}

// 백업 파일 저장: 링크 클릭으로 내려받기
export function downloadFile(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
}

// 본문에 키워드가 드러났는지: 사전 키워드는 패턴으로, 직접 입력한 키워드는 글자 그대로 확인
export function keywordUsed(kw, text) {
  const t = text || '';
  const k = KEYWORDS.find(x => x.kw === kw);
  return k ? k.re.test(t) : t.toLowerCase().includes(String(kw).toLowerCase());
}

// 처음 방문한 사람에게 보여 줄 예시 경험 (수정하면 예시 표시가 사라짐)
export function ensureExamples(p) {
  if (p.experiences.length || p.seeded) return p;
  p.seeded = true;
  p.experiences.push({
    id: uid(), example: true, title: '[예시] 대학 봉사동아리 플로깅 캠페인', type: '봉사·사회공헌', period: '2024.03 – 2024.11', role: '기획팀장',
    situation: '캠퍼스 주변 산책로에 플라스틱 쓰레기가 많아 주민 민원이 이어졌고, 동아리 참여율은 30%대로 낮았습니다.',
    task: '참여율을 높이면서 지역 환경 문제를 눈에 보이게 개선하는 캠페인을 기획해야 했습니다.',
    action: '구청 환경과와 협약을 맺어 수거 도구를 지원받고, 걷기 앱 인증 이벤트를 도입했습니다. 팀원 12명과 역할을 나누고 매주 결과를 SNS 카드뉴스로 공유했습니다.',
    result: '8개월간 누적 참여 412명, 쓰레기 1.2톤을 수거했고 동아리 참여율은 72%로 올랐습니다. 구청 우수 봉사단체로 선정됐습니다.',
    keywords: [{ kw: '환경·탄소', comp: 'esg' }, { kw: '팀 리딩', comp: 'lead' }, { kw: '파트너십', comp: 'customer' }, { kw: '성과 수치화', comp: 'drive' }],
    competencies: ['esg', 'lead', 'customer', 'drive', 'plan'], updatedAt: new Date().toISOString(),
  });
  save(p);
  return p;
}

// 백업·복원 대화 상자 (모든 페이지 공용). onRestore 는 복원 뒤 다시 그리기
export function openBackup(_p, onRestore) {
  const w = document.createElement('div'); w.className = 'modal';
  w.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="bk-t"><h2 id="bk-t">백업·복원</h2>
    <p class="note">경험·지원서(공고·자기소개서·면접 메모)·기업 자료는 모두 <b>이 브라우저에만</b> 저장됩니다. 다른 기기로 옮기거나 사이트 데이터를 지우기 전에 백업 파일을 받아 두세요. 백업 파일 하나에 모든 데이터가 들어가고, AI 키는 들어가지 않습니다.</p>
    <p class="note" id="bk-store">저장 공간 확인 중…</p>
    <div class="row"><button class="btn" id="bk-persist" type="button" hidden>영구 저장 켜기</button></div>
    <p class="note">영구 저장을 켜면 디스크가 부족해도 브라우저가 이 사이트 데이터를 자동으로 지우지 않습니다. 아이폰·맥 사파리는 홈 화면에 추가해서 쓰면 오래 열지 않아도 지워지지 않습니다.</p>
    <div class="row"><button class="btn primary" id="bk-save" type="button">백업 파일 받기</button>
    <label class="btn" for="bk-file">백업 파일로 복원</label><input id="bk-file" type="file" accept="application/json,.json" hidden></div>
    <p class="note" id="bk-msg">현재 ${currentSummary()}</p>
    <p class="note">예전 ESG 커리어 맵·자소서 코치 백업 파일도 복원할 수 있습니다(지금 데이터에 합쳐집니다).</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" id="bk-close" type="button">닫기</button></div></div>`;
  document.body.appendChild(w);
  const close = () => w.remove();
  w.addEventListener('click', ev => { if (ev.target === w) close(); });
  w.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
  w.querySelector('#bk-close').onclick = close;
  w.querySelector('#bk-save').onclick = async () => downloadFile(`jinromap-backup-${new Date().toISOString().slice(0, 10)}.json`, await exportAll());
  w.querySelector('#bk-file').onchange = async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    try {
      const b = parseBackup(await f.text());
      if (!confirm(b.mode === 'replace' ? `백업 파일(${b.summary})로 지금 데이터를 모두 바꿀까요?` : `${b.summary}. 계속할까요?`)) return;
      await applyBackup(b);
      w.querySelector('#bk-msg').textContent = `복원했습니다: ${currentSummary()}`;
      onRestore && onRestore(load());
    } catch (err) { w.querySelector('#bk-msg').textContent = '복원하지 못했습니다. ' + err.message; }
  };
  const paintStore = async () => {
    const i = await storageInfo();
    const q = i.quota ? ` · 쓸 수 있는 공간 약 ${formatBytes(i.quota)}` : '';
    w.querySelector('#bk-store').innerHTML = `저장 위치: ${i.backend === 'idb' ? '브라우저 저장소(IndexedDB)' : '브라우저 기본 저장소(localStorage, 약 5MB)'}${q}<br>영구 저장: <b>${i.persisted ? '켜짐' : '꺼짐'}</b>`;
    w.querySelector('#bk-persist').hidden = i.persisted || !(navigator.storage && navigator.storage.persist);
  };
  paintStore();
  w.querySelector('#bk-persist').onclick = async () => {
    const ok = await requestPersist(); await paintStore();
    toast(ok ? '영구 저장이 켜졌습니다' : '브라우저가 아직 허용하지 않았습니다. 자주 쓰거나 홈 화면에 추가하면 허용되는 경우가 많습니다');
  };
  w.querySelector('#bk-save').focus();
}

// ---------- 채용 일정 ----------
export const STATUSES = [
  { id: 'interest', name: '관심' }, { id: 'writing', name: '작성 중' }, { id: 'submitted', name: '제출 완료' },
  { id: 'passed', name: '서류 합격' }, { id: 'closed', name: '불합격·종료' },
];
export const statusName = id => (STATUSES.find(s => s.id === id) || STATUSES[0]).name;
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseDeadline(v) { // 'YYYY-MM-DDTHH:MM' (현지 시각)
  if (!v) return null; const [d, t = '23:59'] = v.split('T'); const [y, m, dd] = d.split('-').map(Number); const [hh, mm] = t.split(':').map(Number);
  return new Date(y, m - 1, dd, hh, mm);
}
export function dday(v, now = new Date()) {
  const d = parseDeadline(v); if (!d) return null;
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((a - b) / 86400000);
}
export const ddayLabel = n => n == null ? '' : n === 0 ? 'D-day' : n > 0 ? `D-${n}` : `D+${-n}`;

// 클립보드 복사. 성공하면 true로 끝나는 Promise.
export function copyText(text) {
  try { return navigator.clipboard.writeText(text).then(() => true, () => false); } catch (e) { return Promise.resolve(false); }
}
