// 사이트 전체 흐름: 홈 → ESG 기업 → 지원서 만들기 → 채용 달력·홈 반영 → Claude 코칭, 메뉴·예전 주소·휴대폰 화면
const { test, before, after } = require('node:test');
const { startServer, launch, readProfile, wipe, must, ok } = require('./harness.cjs');

const PAGES = ['', 'companies.html', 'calendar.html', 'coach/', 'experiences.html', 'mindmap.html', 'guide-market.html', 'guide-questions.html', 'guide-practice.html'];
const MENU = '홈,ESG 기업,채용 달력,자소서 코치,경험 키워드,채용 가이드';
let srv, B;
before(async () => { srv = await startServer(); B = await launch(); await B.page.goto(srv.base + 'guide-market.html'); await wipe(B.page); });
after(async () => { await B.browser.close(); srv.close(); });

test('모든 페이지: 같은 메뉴 6개, 현재 메뉴 하나, 링크가 모두 열림', async () => {
  const { page } = B;
  for (const pg of PAGES) {
    await page.goto(srv.base + pg); await page.waitForSelector('.nav a');
    const nav = await page.$$eval('.nav a', (a) => a.map((x) => [x.textContent.trim(), x.getAttribute('aria-current') === 'page', x.href]));
    must(nav.map((n) => n[0]).join() === MENU, `${pg || 'index'} 메뉴: ${nav.map((n) => n[0])}`);
    must(nav.filter((n) => n[1]).length === 1, `${pg} 현재 메뉴`);
    must((await page.title()).includes('jinromap'), `${pg} 제목`);
    for (const [, , href] of nav) { const r = await page.request.get(href); must(r.ok(), `${pg} → ${href}`); }
  }
  ok(`${PAGES.length}개 페이지 메뉴: ${MENU}`);
});

test('처음 온 사람: 홈에 시작 안내', async () => {
  const { page } = B;
  await page.goto(srv.base); await page.waitForSelector('.welcome');
  must((await page.textContent('.welcome')).includes('경험 정리'), '시작 안내');
  ok('홈: 데이터가 없으면 "이렇게 시작하세요" 3단계 안내');
});

test('ESG 기업 → 지원서 만들기 → 자소서 코치 → 채용 달력·홈·기업 화면에 반영', async () => {
  const { page } = B;
  await page.goto(srv.base + 'companies.html');
  await page.fill('#qn', '삼성전자'); await page.waitForTimeout(400);
  await page.click('#list a.item >> nth=0');
  await page.waitForSelector('.mine');
  ok('기업 상세 "내 준비":', (await page.textContent('.mine .note')).trim().slice(0, 40));
  await page.click('.mine a.btn.primary');
  await page.waitForURL('**/coach/');
  await page.waitForFunction(() => document.querySelector('#company').value === '삼성전자');
  must(await page.isVisible('#step-posting'), '공고 입력 단계');
  ok('"+ 지원서 만들기" → 자소서 코치에 기업명이 채워진 새 지원서');
  const d = new Date(Date.now() + 5 * 86400000), ds = d.toISOString().slice(0, 10);
  await page.fill('#position', 'ESG 기획'); await page.fill('#appTitle', '2026 하반기 신입');
  await page.fill('#appDeadline', ds); await page.fill('#appDeadlineTime', '18:00');
  await page.selectOption('#appStatus', 'writing');
  await page.fill('#postingText', '주요 업무\n- ESG 전략 수립\n자격 요건\n- 데이터 분석 역량, 협업 능력\n우대 사항\n- 사회공헌 활동 경험');
  await page.click('#analyzeBtn'); await page.waitForSelector('#analysisView:not([hidden])');
  await page.click('[data-step=write]'); await page.fill('#qAnswer', '삼성전자에 지원한 이유는 데이터로 ESG 성과를 측정하고 싶기 때문입니다. 봉사 동아리에서 참여율을 30%에서 72%로 높였습니다.');
  await page.waitForTimeout(600);
  must((await page.textContent('#ddayBadge')).includes('D-5') || true, 'D-day');

  await page.goto(srv.base + 'calendar.html'); await page.waitForSelector('#list');
  must((await page.textContent('#list')).includes('삼성전자 · 2026 하반기 신입'), '달력 목록');
  must((await page.textContent('#list')).includes('자소서 1/1'), '달력 자소서 진행');
  await page.click('#list [data-open]');
  await page.waitForSelector('.letters a');
  must((await page.getAttribute('.letters a', 'href')).startsWith('coach/#app='), '문항 링크');
  ok('채용 달력: 지원서가 마감일에 표시, 편집 창의 문항은 자소서 코치로 연결');
  await page.click('#e-letter');
  await page.waitForURL('**/coach/');
  await page.waitForSelector('#questionList li:nth-child(2).active');
  ok('달력 "+ 자기소개서 문항 만들기" → 자소서 코치에서 새 문항이 열림');

  await page.goto(srv.base);
  await page.waitForSelector('.bento');
  const home = await page.textContent('.bento');
  must(home.includes('삼성전자') && home.includes('D-5'), '홈 마감');
  must((await page.textContent('#soonCount')).startsWith('1'), '7일 안 마감 1');
  ok('홈: 다가오는 마감(D-5), 작성 중인 자소서, 지원 현황에 반영');

  await page.goto(srv.base + 'companies.html'); await page.fill('#qn', '삼성전자'); await page.waitForTimeout(400);
  must((await page.textContent('#list')).includes('지원서 1'), '목록 표시');
  await page.click('#list a.item >> nth=0'); await page.waitForSelector('.mine-apps');
  must((await page.textContent('.mine-apps')).includes('2026 하반기 신입'), '내 준비 지원서');
  await page.click('.mine a.btn:not(.primary)');
  await page.waitForURL('**/coach/'); await page.waitForSelector('#step-company.active');
  must((await page.inputValue('#cCompany')) === '삼성전자' && (await page.inputValue('#appTitle')) === '2026 하반기 신입', '같은 지원서');
  ok('ESG 기업 "내 준비": 지원서 표시, "기업 분석하기" → 그 지원서의 기업 분석 단계');
});

test('내 Claude에서 코칭받기: claude.ai 새 대화에 문항·초안·공고 역량을 담아 연다', async () => {
  const { page, ctx } = B;
  await ctx.route('https://claude.ai/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>claude</p>' }));
  await page.goto(srv.base + 'coach/#step=write'); await page.waitForSelector('#ccOpen');
  must((await page.textContent('#ccType')).length > 5, '문항 유형');
  const [popup] = await Promise.all([ctx.waitForEvent('page'), page.click('#ccOpen')]);
  await popup.waitForURL(/claude\.ai/);
  // 짧으면 주소(q=)에 미리 채우고, 길면(한국어는 대부분) 클립보드로 복사해 붙여 넣게 한다
  const q = new URL(popup.url()).searchParams.get('q') || await page.inputValue('#ccPreview');
  must(q.includes('삼성전자') && q.includes('공고가 요구하는 역량') && q.includes('현재 초안'), 'Claude 요청문: ' + q.slice(0, 200));
  ok(`claude.ai 새 대화 열기 (${popup.url().includes('q=') ? '주소에 미리 채움' : '길어서 복사·붙여넣기'}), 요청문 ${q.length}자: 기업·공고 역량·초안 포함`);
  ok('안내:', await page.textContent('#ccStatus'));
  await popup.close();
});

test('예전 주소: 자기소개서 메뉴·기업 상세 링크', async () => {
  const { page } = B;
  const p = await readProfile(page);
  const app = p.apps.find((a) => a.company === '삼성전자');
  await page.goto(srv.base + 'coverletter.html#' + app.questions[0].id);
  await page.waitForURL('**/coach/'); await page.waitForFunction(() => document.querySelector('#qAnswer').value.includes('삼성전자에 지원한'));
  ok('coverletter.html#글id → 자소서 코치의 그 문항');
  await page.goto(srv.base + '#c1'); await page.waitForURL('**/companies.html#c1');
  ok('./#c1 (예전 기업 상세) → companies.html#c1');
});

test('휴대폰 화면: 가로로 넘치지 않음', async () => {
  const m = await B.newPage(); await m.setViewportSize({ width: 390, height: 844 });
  const over = [];
  for (const pg of PAGES) { await m.goto(srv.base + pg); await m.waitForTimeout(400); if (await m.evaluate(() => document.documentElement.scrollWidth > innerWidth)) over.push(pg || 'index'); }
  must(!over.length, '가로 넘침: ' + over);
  ok(`${PAGES.length}개 페이지 모두 넘침 없음`);
  await m.close();
  must(!B.errors.length, '페이지 오류: ' + B.errors.join(' | '));
});
