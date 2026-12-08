// 자소서 코치 저장 모듈 — jinromap 공용 저장소(../../assets/store.js)를 자소서 코치 화면이 쓰기 편한 모양으로 감싼다.
// 지원서·기업 자료·자료 본문은 모두 공용 저장소에 있고, 채용 달력·홈·기업 페이지와 같은 데이터를 쓴다.
// 화면은 state = { apps, currentId, companies } 와 자료 본문 맵(texts)을 다룬다.
import * as shared from '../../assets/store.js';

export const backend = () => shared.storageBackend();

/** → { state, texts: Map(자료 id → 본문), notice } */
export async function init() {
  await shared.ready();
  return { state: fromProfile(shared.load()), texts: await allTexts(), notice: shared.mergedNotice };
}
export function fromProfile(P) {
  return { apps: P.apps, currentId: P.currentAppId, companies: P.companies };
}
/** 화면 상태를 공용 저장소에 반영 (동기: 메모리 사본은 바로, 디스크는 뒤에서) */
export function saveProfile(state) {
  const P = shared.load();
  P.apps = state.apps; P.companies = state.companies; P.currentAppId = state.currentId;
  return shared.save(P);
}
export const putText = shared.putText;
export const deleteText = shared.deleteText;
/** 기업 자료 본문만 (사회공헌 기획안 첨부 파일 'pf:…' 은 빼서 메모리를 아낀다) */
export async function allTexts() {
  const m = await shared.allTexts();
  for (const k of [...m.keys()]) if (k.startsWith('pf:')) m.delete(k);
  return m;
}
export const storageInfo = shared.storageInfo;
export const requestPersist = shared.requestPersist;
export const formatBytes = shared.formatBytes;
export const newApp = shared.newApp;
export const newQuestion = shared.newQuestion;

export function downloadFile(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
}

/** 경험 키워드 페이지의 사회공헌백서 프로그램 자료에서 이 기업 것만 골라 텍스트로 만든다 */
export async function esgPrograms(company, normCompany) {
  const url = new URL('../programs.json', location.href);   // jinromap 의 사회공헌백서 데이터
  const res = await fetch(url);
  if (!res.ok) throw new Error('사회공헌백서 자료를 불러오지 못했습니다.');
  const all = await res.json();
  const key = normCompany(company);
  const hits = all.filter((p) => [p.org, p.org_raw].some((o) => normCompany(o) === key));
  if (!hits.length) return null;
  hits.sort((a, b) => (b.edition || 0) - (a.edition || 0));
  return {
    org: hits[0].org,
    count: hits.length,
    text: hits.map((p) => `[사회공헌백서 ${p.edition}] ${p.program}${p.field_std ? ` (분야: ${p.field_std}${p.target_std ? ', 대상: ' + p.target_std : ''})` : ''}\n${p.description || ''}`).join('\n\n'),
  };
}
