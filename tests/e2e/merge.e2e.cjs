// 3단계: 데이터 하나로 — 통합 전 ESG 커리어 맵(localStorage)·자소서 코치(IndexedDB) 데이터가 공용 저장소로 합쳐지는지
const { test, before, after } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { startServer, launch, readProfile, readTexts, seedCoachDb, wipe, must, ok } = require('./harness.cjs');

const esgLegacy = {
  experiences: [
    { id: 'ex0', example: true, title: '[예시] 플로깅', competencies: ['esg'], keywords: [] },
    { id: 'e1', title: '아동센터 코딩 교육 봉사', type: '봉사·사회공헌', period: '2025.01~06', role: '팀장', situation: '교육 인력 부족', task: '주 1회 수업', action: '봉사자 8명 모집', result: '수강생 24명', keywords: [{ kw: '교육·멘토링', comp: 'lead' }], competencies: ['esg', 'lead'], updatedAt: '2026-11-01T00:00:00.000Z' },
  ],
  postings: [
    { id: 'p1', company: '한국전력공사', title: '2026 하반기 공채', role: 'ESG 기획', start: '2026-12-01', deadline: '2026-12-20T18:00', url: 'https://example.com/p1', memo: '메모', status: 'writing', updatedAt: '2026-11-02T00:00:00.000Z' },
    { id: 'pex', example: true, company: 'SK텔레콤', title: '[예시] 신입 공채', role: 'ESG', deadline: '2026-12-10T18:00', status: 'writing' },
  ],
  letters: [
    { id: 'l1', company: '한국전력공사', role: 'ESG 기획', question: '지원 동기', limit: 800, body: '한전 지원 동기 본문', expIds: ['e1'], postingId: 'p1' },
    { id: 'l2', company: '카카오', role: '서비스 기획', question: '성장 과정', limit: 1000, body: '공고 없이 쓴 글', expIds: [] },
    { id: 'lex', example: true, company: 'SK텔레콤', question: '예시 문항', body: '' },
  ],
  seeded: true, seededLetter: true, seededPostings: true, updatedAt: '2026-11-30T00:00:00.000Z',
};
const coachDb = {
  apps: [{ id: 'a1', company: '삼성전자', position: '데이터 분석', postingUrl: '', postingText: '삼성전자 공고 본문', analysis: null, interview: null,
    questions: [{ id: 'q1', title: '직무 역량', limit: 1000, answer: '코치에서 쓴 답변', versions: [] }], updatedAt: 5 }],
  currentId: 'a1',
  companies: [{ id: 'c1', key: '삼성전자', name: '삼성전자', includePosting: true, analysis: null, updatedAt: 1, sources: [{ id: 's1', type: 'review', title: '면접 후기', chars: 22, addedAt: 1, include: true }] }],
  experiences: [{ id: 'jx1', title: '코치에만 있던 경험', s: '상황', a: '행동', competencies: ['고객지향'] }],
  updatedAt: 10,
};

let srv, B;
before(async () => { srv = await startServer(); B = await launch(); });
after(async () => { await B.browser.close(); srv.close(); });

test('통합 전 데이터가 공용 저장소로 합쳐진다', async () => {
  const { page } = B;
  await page.goto(srv.base + 'guide-market.html');
  await wipe(page);
  await page.evaluate((d) => localStorage.setItem('ecm-profile-v1', JSON.stringify(d)), esgLegacy);
  await seedCoachDb(page, coachDb, { s1: '면접에서 데이터 분석 경험을 깊게 물었습니다.' });

  await page.goto(srv.base + 'coach/');
  await page.waitForFunction(() => document.querySelector('#toast').textContent.includes('합쳤습니다'), null, { timeout: 8000 });
  ok('안내:', await page.textContent('#toast'));
  const p = await readProfile(page);
  const byId = Object.fromEntries(p.apps.map((a) => [a.id, a]));
  must(p.schema === 4 && Array.isArray(p.proposals) && !p.postings && !p.letters, '예전 칸 정리');
  must(p.apps.length === 3, '지원서 수: ' + p.apps.map((a) => a.company));
  must(byId.p1.deadline === '2026-12-20T18:00' && byId.p1.position === 'ESG 기획' && byId.p1.postingUrl === 'https://example.com/p1' && byId.p1.status === 'writing', '공고 → 지원서');
  must(byId.p1.questions[0].answer === '한전 지원 동기 본문' && byId.p1.questions[0].expIds[0] === 'e1', '공고에 연결된 글 → 문항');
  must(p.apps.some((a) => a.company === '카카오' && a.questions[0].answer === '공고 없이 쓴 글'), '공고 없는 글 → 새 지원서');
  must(!p.apps.some((a) => a.company === 'SK텔레콤'), '예시 공고·예시 글은 옮기지 않음');
  must(byId.a1.questions[0].answer === '코치에서 쓴 답변', '자소서 코치 지원서');
  must(p.companies.length === 1 && p.companies[0].sources[0].id === 's1', '기업 자료 목록');
  must((await readTexts(page)).s1 > 10, '기업 자료 본문');
  must(p.experiences.some((e) => e.id === 'jx1' && e.competencies.includes('customer')), '코치에만 있던 경험');
  must(await page.evaluate(() => ['ecm-profile-v1', 'jc-profile-v1'].every((k) => localStorage.getItem(k) === null)), '예전 localStorage 키 정리');
  ok(`지원서 ${p.apps.length}개(공고+글, 글만, 코치), 기업 자료 1개(본문 포함), 경험 ${p.experiences.length}개`);

  await page.reload(); await page.waitForTimeout(600);
  must((await readProfile(page)).apps.length === 3, '다시 열어도 중복 없음');
  ok('다시 열어도 중복으로 합치지 않음');
});

test('자소서 코치에서 공고 일정을 고치면 공용 데이터에 반영', async () => {
  const { page } = B;
  await page.goto(srv.base + 'coach/#app=p1&step=posting');
  await page.waitForFunction(() => document.querySelector('#company').value === '한국전력공사');
  must((await page.inputValue('#appDeadline')) === '2026-12-20' && (await page.inputValue('#appStatus')) === 'writing', '일정 표시');
  await page.fill('#appDeadline', '2026-12-24'); await page.fill('#appDeadlineTime', '17:00');
  await page.waitForTimeout(500);
  must((await readProfile(page)).apps.find((a) => a.id === 'p1').deadline === '2026-12-24T17:00', '마감 저장');
  ok('바로가기 주소(#app=…)로 지원서 열기, 마감 일시 고치기 → 저장');
  await page.click('[data-step=write]');
  must((await page.inputValue('#qAnswer')) === '한전 지원 동기 본문', '문항 본문');
  must((await page.textContent('#ccExps')).includes('아동센터'), '이 문항에 고른 경험');
  must((await page.textContent('#quickChecks')).includes('지원 기업명'), '빠른 점검');
  ok('자소서 작성: 옮겨 온 본문, 고른 경험, 빠른 점검 표시');
});

test('다른 탭에서 각자 다른 것을 고쳐도 서로 덮어쓰지 않는다', async () => {
  const { page } = B;
  const other = await B.newPage();
  await other.goto(srv.base + 'experiences.html#e1'); await other.waitForSelector('#f-title');   // 경험 페이지를 먼저 열어 둔다
  await page.goto(srv.base + 'coach/#app=a1&step=write'); await page.waitForSelector('#qAnswer');
  await page.fill('#qAnswer', '다른 탭에서 덮어쓰면 안 되는 답변');
  await page.waitForTimeout(600);
  await other.fill('#f-title', '아동센터 코딩 교육 봉사 (고침)'); await other.waitForTimeout(900);
  const p = await readProfile(page);
  must(p.apps.find((a) => a.id === 'a1').questions[0].answer === '다른 탭에서 덮어쓰면 안 되는 답변', '지원서 유지');
  must(p.experiences.find((e) => e.id === 'e1').title.endsWith('(고침)'), '경험 반영');
  ok('자소서 코치(지원서)와 경험 키워드(경험)를 동시에 고쳐도 둘 다 남음');
  await other.close();
});

test('백업 하나로 받기 → 모두 지우기 → 복원, 예전 백업 합치기', async () => {
  const { page } = B;
  await page.goto(srv.base + 'calendar.html'); await page.waitForSelector('#backup');
  await page.click('#backup'); await page.waitForSelector('#bk-save');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bk-save')]);
  const file = path.join(os.tmpdir(), `jinromap-test-${Date.now()}.json`); await dl.saveAs(file);
  const bk = JSON.parse(fs.readFileSync(file, 'utf8'));
  must(bk.app === 'jinromap' && bk.apps.length === 3 && bk.texts.s1 && bk.experiences.length >= 3, '백업 내용');
  ok(`백업 파일: 지원서 ${bk.apps.length}개, 경험 ${bk.experiences.length}개, 자료 본문 ${Object.keys(bk.texts).length}개`);
  await page.keyboard.press('Escape');

  await page.goto(srv.base + 'guide-market.html'); await wipe(page);
  await page.goto(srv.base + 'calendar.html'); await page.waitForSelector('#backup');
  await page.click('#backup'); await page.setInputFiles('#bk-file', file);
  await page.waitForFunction(() => document.querySelector('#bk-msg').textContent.includes('복원했습니다'));
  const p = await readProfile(page);
  must(p.apps.length === 3 && (await readTexts(page)).s1, '복원');
  ok('모두 지운 뒤 복원:', await page.textContent('#bk-msg'));
  await page.keyboard.press('Escape');

  // 예전 ESG 커리어 맵 백업은 지금 데이터에 합치기
  const old = path.join(os.tmpdir(), `esg-old-${Date.now()}.json`);
  fs.writeFileSync(old, JSON.stringify({ app: 'esg-career-map', version: 1, experiences: [{ id: 'eOld', title: '예전 백업 경험', competencies: [], keywords: [] }], letters: [{ id: 'lOld', company: 'LG', role: '기획', question: '포부', body: '예전 글' }], postings: [] }));
  await page.click('#backup'); await page.setInputFiles('#bk-file', old);
  await page.waitForFunction(() => document.querySelector('#bk-msg').textContent.includes('복원했습니다'));
  const p2 = await readProfile(page);
  must(p2.apps.length === 4 && p2.experiences.some((e) => e.id === 'eOld'), '예전 백업 합치기');
  ok('예전 ESG 커리어 맵 백업 → 지금 데이터에 합침 (지원서 4개)');

  await page.keyboard.press('Escape');
  // schema 3 jinromap 백업(사회공헌 기획안 칸이 없던 때) → 복원하면 schema 4, 빈 기획안 목록
  const v3 = path.join(os.tmpdir(), `jinromap-v3-${Date.now()}.json`);
  const b3 = { ...bk, version: 3, schema: 3 }; delete b3.proposals;
  fs.writeFileSync(v3, JSON.stringify(b3));
  await page.click('#backup'); await page.setInputFiles('#bk-file', v3);
  await page.waitForFunction(() => document.querySelector('#bk-msg').textContent.includes('복원했습니다'));
  const p3 = await readProfile(page);
  must(p3.schema === 4 && Array.isArray(p3.proposals) && p3.apps.length === 3, 'schema 3 백업 복원: ' + JSON.stringify({ s: p3.schema, pr: p3.proposals }));
  ok('schema 3 백업 → schema 4 (사회공헌 기획안 칸 추가)');
  await page.keyboard.press('Escape');
  must(!B.errors.length, '페이지 오류: ' + B.errors.join(' | '));
});
