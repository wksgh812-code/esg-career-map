// "내 Claude에서 코칭받기" — claude.ai 구독으로 대화하는 코칭 (API 요금 없음) + 자기소개서 빠른 점검
// 통합 전 자기소개서 메뉴(coverletter.html)에 있던 기능을 자소서 코치에서 쓰도록 옮긴 공용 모듈.
// 문항 유형과 답변 순서는 채용 가이드 요약(guide-practice.html)에서 정리한 내용이다.

export const QTYPES = [
  { name: '입사 후 포부', re: /입사\s*후|포부|비전|VISION|10년|5년\s*후|커리어\s*계획/i, order: '시점별 계획(1~3년, 5~10년) → 회사가 가려는 방향과 연결 → 지금 하고 있는 준비', avoid: '"열심히 하겠습니다"로 끝내기, 회사와 무관한 개인 계획' },
  { name: '지원동기', re: /지원\s*(한|하게 된)?\s*(동기|이유)|선택한\s*이유|지원\s*동기|왜\s*당사/, order: '산업·직무를 고른 계기 → 회사를 고르는 내 기준 → 그 기준에 이 회사가 맞는 근거 → 준비해 온 경험', avoid: '"왜 이 산업인가"만 쓰고 "왜 이 회사인가"를 빠뜨리기' },
  { name: '협업·소통·갈등', re: /협업|팀워크|갈등|소통|함께\s*일|동료/, order: '상황(공동 목표) → 관계(내 위치와 갈등 지점) → 내 행동(소통·조율) → 결과와 배운 점', avoid: '팀 성과를 내 성과처럼 쓰기, 갈등을 상대 탓으로 쓰기' },
  { name: '창의·문제해결·개선', re: /개선|새로운\s*방식|창의|아이디어|문제를\s*해결|해결한\s*경험/, order: '기존 방식과 한계 → 새로 시도한 방식과 이유 → 개선 폭(수치) → 확인 방법', avoid: '거창한 사례만 찾다 못 쓰기, 제안에서 멈추기' },
  { name: '도전·성취·실패 극복', re: /도전|실패|좌절|역경|목표를\s*(세|수립)|성취|극복/, order: '스스로 높인 목표와 기준 → 부딪힌 장애물 → 결과(실패도 가능) → 배운 점과 이후 적용', avoid: '시킨 일을 잘 해낸 이야기를 도전으로 쓰기, 문항의 기간 조건 무시하기' },
  { name: '성격·장단점·자기소개', re: /장단점|장점|단점|성격|자신을\s*표현|자기\s*소개|해시태그|단어\s*\d/, order: '나를 나타내는 키워드 3개 → 키워드별 근거 경험 → 단점과 보완 노력 → 지원 분야 적합성', avoid: '구조 없이 쓰기, 단점을 장점처럼 포장하기' },
  { name: '경력·프로젝트 서술', re: /프로젝트|경력|수행\s*경험|이수\s*과목|연구\s*경험/, order: '직무와 가까운 프로젝트 선택 → 기간·역할·목표 → 한 일과 결과(수치) → 직무 연결', avoid: '팀 활동만 나열하고 내 역할이 없기' },
  { name: '직무역량', re: /역량|직무|전문성|적합|강점/, order: '직무가 요구하는 역량 정의 → 그 역량의 증거(전공·프로젝트·자격) → 쌓아 온 과정 → 입사 후 쓰임', avoid: '역량을 성실함 같은 성격으로 적기, 적합한 이유를 빠뜨리기' },
];
/** 문항에서 먼저 나오는 유형 */
export const qtypeOf = (q) => { let best = null, at = Infinity; for (const t of QTYPES) { const m = (q || '').match(t.re); if (m && m.index < at) { at = m.index; best = t; } } return best; };

export const MODES = {
  coach: { name: '작성 코칭', ask: `이 문항을 코칭해 주세요. 대신 써 주지 말고, 제가 스스로 쓸 수 있게 이끌어 주세요.
1. 문항이 실제로 묻는 것
2. 제 경험 중 이 문항에 가장 맞는 것과 이유
3. 문단별 개요와 글자 수 배분 (첫 문장에 결론)
4. 지금 초안이 있다면 가장 먼저 고칠 점 한 가지
5. 답을 쓰기 위해 제가 더 생각해 볼 질문 3개
이후에는 대화로 하나씩 같이 다듬어 주세요.` },
  edit: { name: '첨삭', ask: `제 초안을 첨삭해 주세요.
- 제 말투와 표현을 최대한 살리고, 약한 부분만 고쳐 주세요.
- 고친 전체 본문을 먼저 보여 주고, 그 아래에 바꾼 문장마다 이유를 적어 주세요.
- 글자 수 제한을 넘기지 마세요.` },
  interview: { name: '면접 예상 질문', ask: `이 자기소개서를 읽은 면접관이 물어볼 질문을 만들어 주세요.
- 예상 질문 8~10개와 각 질문의 꼬리 질문 1개
- 질문마다 답변에 꼭 넣어야 할 포인트
마지막에 "모의 면접을 시작할까요?"라고 물어보고, 제가 원하면 한 질문씩 진행해 주세요.` },
  outline: { name: '개요·첫 문장', ask: `아직 본문을 쓰기 전입니다. 아래 순서로 도와주세요.
1. 문단별 개요 (문단마다 쓸 경험과 핵심 문장, 글자 수 배분)
2. 첫 문장 후보 3개 (결론을 먼저 말하는 형태)
3. 각 문단에 넣으면 좋은 숫자나 근거` },
};
export const RULES = `원칙:
- 제가 제공한 경험과 사실만 사용하세요. 경험, 수치, 직함을 지어내지 마세요. 정보가 부족하면 [보완 필요: 무엇]으로 표시하고 저에게 물어봐 주세요.
- 기업의 사회공헌·ESG 내용은 아래 자료에 있는 것만 인용하세요.
- 한국어로, 짧고 분명하게 답해 주세요.`;

/**
 * claude.ai 에 보낼 요청문
 * ctx = { app, question, mode, experiences(선택한 경험 또는 전체), chosen(선택했는지), strengthKeywords[{kw,count}], csr[{program, description, edition}], companyBrief, expSummary(fn) }
 */
export function chatPrompt(ctx) {
  const { app = {}, question = {}, mode = 'coach', experiences = [], chosen = false, strengthKeywords = [], csr = [], companyBrief = '', expSummary } = ctx;
  const m = MODES[mode] || MODES.coach, t = qtypeOf(question.title);
  const latest = csr.length ? Math.max(...csr.map((p) => p.edition)) : 0;
  return [
    `저는 취업을 준비하고 있습니다. 자기소개서 ${m.name}을 부탁드립니다.`, '', m.ask, '', RULES, '',
    '## 지원 정보', `- 기업: ${app.company || '(미입력)'}`, `- 직무: ${app.position || '(미입력)'}`,
    app.title || app.deadline ? `- 공고: ${app.title || ''}${app.deadline ? ` (마감 ${app.deadline.replace('T', ' ')})` : ''}` : null,
    `- 문항: ${question.title || '(미입력)'}`, `- 글자 수 제한: ${question.limit ? question.limit + '자 (공백 포함)' : '없음'}`,
    t ? `- 문항 유형: ${t.name}\n  - 권장 답변 순서: ${t.order}\n  - 피할 실수: ${t.avoid}` : null, '',
    app.analysis?.competencies?.length ? `## 공고가 요구하는 역량\n${app.analysis.competencies.map((c) => `- ${c.name}${c.how_to_show ? `: ${c.how_to_show}` : ''}`).join('\n')}\n` : null,
    companyBrief ? `## 기업 분석 요약\n${companyBrief}\n` : null,
    `## 제 경험 (${chosen ? '이 문항에 쓰려고 고른 경험' : '정리한 전체 경험'})`,
    experiences.length ? experiences.map((e, i) => `### 경험 ${i + 1}\n${expSummary ? expSummary(e) : e.title}`).join('\n\n') : '(정리한 경험 없음)', '',
    '## 강점 키워드', strengthKeywords.map((k) => `${k.kw}(${k.count})`).join(', ') || '(없음)', '',
    csr.length ? `## ${app.company}의 대표 사회공헌 프로그램 (사회공헌백서 ${latest}년판)\n` + csr.filter((p) => p.edition === latest).map((p) => `- ${p.program}: ${(p.description || '').slice(0, 140)}`).join('\n') + '\n' : null,
    `## 현재 초안 (${(question.answer || '').length}자)`, question.answer && question.answer.trim() ? question.answer : '(아직 작성하지 않음)',
  ].filter((x) => x !== null).join('\n');
}

/** claude.ai 프로젝트에 올릴 자료 (경험 전체 + 작성 중인 자기소개서) */
export function projectFile({ experiences = [], strengths = { keywords: [], competencies: [] }, apps = [], expSummary }) {
  return ['# 자기소개서 코칭 프로젝트 자료', `jinromap에서 ${new Date().toLocaleDateString('ko-KR')}에 내보낸 자료입니다.`, '',
    '## 프로젝트 지침 (claude.ai 프로젝트의 "지침"에 붙여 넣으세요)',
    '당신은 한국 기업·공공기관 채용의 자기소개서를 지도하는 커리어 코치입니다. 이 프로젝트에 올린 제 경험 자료를 바탕으로 코칭합니다.', RULES,
    '- 대신 써 주기보다 제가 스스로 고칠 수 있게 질문하고 이끌어 주세요.',
    '- 문항을 받으면 먼저 문항 유형을 알려 주고, 그 유형에 맞는 답변 순서로 개요를 제안해 주세요.', '',
    '## 문항 유형별 답변 순서', ...QTYPES.map((t) => `- ${t.name}: ${t.order} (피할 실수: ${t.avoid})`), '',
    `## 제 경험 ${experiences.length}개`, ...experiences.map((e, i) => `### 경험 ${i + 1}\n${expSummary ? expSummary(e) : e.title}\n`), '',
    '## 강점 키워드', strengths.keywords.map((k) => `${k.kw}(${k.count})`).join(', ') || '(없음)', '',
    '## 역량별 근거 경험 수', strengths.competencies.map((c) => `${c.name}: ${c.count}`).join(', ') || '(없음)', '',
    `## 작성 중인 자기소개서 (지원서 ${apps.length}개)`,
    ...apps.flatMap((a) => (a.questions || []).filter((q) => (q.answer || '').trim() || q.title).map((q) => `### ${a.company || '기업 미입력'} · ${a.position || ''}\n- 문항: ${q.title || '(미입력)'}\n- 글자 수 제한: ${q.limit || '없음'}\n\n${q.answer || '(아직 작성하지 않음)'}\n`)),
  ].join('\n');
}

/** claude.ai 새 대화를 연다. 누른 순간에 열어야 팝업 차단을 피한다. → { prefilled, copied } */
export async function openInClaude(text, copyText) {
  const enc = encodeURIComponent(text);
  const prefilled = enc.length <= 6000;
  const url = prefilled ? `https://claude.ai/new?q=${enc}` : 'https://claude.ai/new';
  const pr = copyText ? copyText(text) : Promise.resolve(false);
  window.open(url, '_blank', 'noopener');
  return { prefilled, copied: await pr };
}

const CLICHE = [/열심히/g, /최선을 다/g, /것 같습니다/g, /많은 것을 배/g, /소중한 경험/g, /어릴 (때|적)부터/g, /항상 노력/g, /성실함을 바탕으로/g];
/** 빠른 점검 → [['ok'|'warn'|'bad', 문구]] (orgNames: 사회공헌백서 기업 이름 목록, 다른 기업명 섞임 확인용) */
export function quickChecks({ body = '', limit = 0, company = '', orgNames = [] }) {
  const b = body, out = [], n = b.length;
  if (!b.trim()) return [['warn', '본문을 쓰기 시작하면 점검 결과가 나타납니다.']];
  if (limit) out.push(n > limit ? ['bad', `글자 수를 ${n - limit}자 넘었습니다.`] : n < limit * 0.7 ? ['warn', `분량이 제한의 ${Math.round(n / limit * 100)}%입니다. 90% 이상 채우는 것이 좋습니다.`] : ['ok', `분량 적정 (${Math.round(n / limit * 100)}%)`]);
  const sents = b.split(/(?<=[.!?。])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const first = sents[0] || '';
  out.push(first.length > 90 ? ['warn', `첫 문장이 ${first.length}자로 깁니다. 결론을 먼저 짧게 말해 보세요.`] : ['ok', '첫 문장 길이 적정']);
  const long = sents.filter((s) => s.length > 100).length;
  out.push(long ? ['warn', `100자가 넘는 긴 문장이 ${long}개 있습니다. 둘로 나눠 보세요.`] : ['ok', '긴 문장 없음']);
  const cl = CLICHE.reduce((a, re) => a + (b.match(re) || []).length, 0);
  out.push(cl ? ['warn', `"열심히", "최선을 다해" 같은 상투적 표현이 ${cl}번 나옵니다. 행동과 결과로 바꿔 보세요.`] : ['ok', '상투적 표현 없음']);
  out.push(/\d/.test(b) ? ['ok', '숫자로 된 근거가 있습니다'] : ['warn', '숫자로 된 근거(기간, 인원, 성과)가 없습니다.']);
  if (company) out.push(b.includes(company) ? ['ok', `지원 기업명(${company})이 들어 있습니다`] : ['warn', `지원 기업명(${company})이 본문에 없습니다.`]);
  const others = orgNames.filter((o) => o.length >= 2 && o !== company && !company.includes(o) && b.includes(o) && !/^[A-Z]{1,2}$/.test(o));
  if (others.length) out.push(['bad', `다른 기업명이 들어 있습니다: ${others.slice(0, 3).join(', ')}. 다른 지원서를 옮겨 쓴 것이 아닌지 확인하세요.`]);
  const words = (b.match(/[가-힣A-Za-z]{2,}/g) || []).filter((w) => !/^(저는|제가|있습니다|했습니다|합니다|그리고|하지만|통해|위해|대한|이러한|있는|하는|되었습니다)$/.test(w));
  const freq = {}; words.forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
  const rep = Object.entries(freq).filter(([, c]) => c >= 5).sort((a, c) => c[1] - a[1]).slice(0, 3);
  if (rep.length) out.push(['warn', `자주 반복되는 단어: ${rep.map(([w, c]) => `${w}(${c})`).join(', ')}`]);
  return out;
}
