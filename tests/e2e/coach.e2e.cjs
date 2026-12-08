// 자소서 코치 기능: 공고 분석·작성·버전·면접(기본/AI), URL·이미지 공고, 기업 심층 분석(PDF·사회공헌·웹 조사), 큰 자료 저장, 경험 추천
const { test, before, after } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, startServer, launch, mockClaude, readProfile, readTexts, wipe, must, ok } = require('./harness.cjs');

const posting = fs.readFileSync(path.join(ROOT, 'coach/samples/sample-posting.txt'), 'utf8');
const review = '면접 후기: 1차 직무 면접에서 데이터 분석 프로젝트 경험을 깊게 물어봤습니다. 고객 관점에서 문제를 정의했는지 질문했습니다.\n협업 중 갈등 경험, 도전 경험을 물어봤습니다. 글로벌 경험 질문도 있었습니다.';
const home = '인재상\n열정: 끊임없는 열정으로 미래에 도전하는 인재\n창의혁신: 창의와 혁신으로 세상을 변화시키는 인재\n핵심가치\n인재제일, 최고지향, 변화선도, 정도경영, 상생추구';

// Claude API 가짜 응답 (요청 종류별)
function reply(body) {
  const sys = String(body.system || ''), user = JSON.stringify(body.messages[0].content);
  if (body.tools?.some((t) => t.name === 'web_search')) return [{ type: 'text', text: '## 인재상·핵심가치\n- 열정, 창의혁신 (출처: 채용 홈페이지)', citations: [{ type: 'web_search_result_location', url: 'https://careers.example.com/', title: '채용', cited_text: '인재상' }] }];
  if (body.tools?.some((t) => t.name === 'web_fetch')) return [{ type: 'text', text: posting }];
  if (user.includes('"type":"image"')) return [{ type: 'text', text: '[OCR] 우대 사항\n- 데이터 시각화 포트폴리오' }];
  if (sys.includes('채용 담당자')) return [{ type: 'text', text: JSON.stringify({ company: 'OO커머스', position: '데이터 분석가', summary: 'AI 요약입니다.', responsibilities: ['KPI 설계'], requirements: ['SQL'], preferred: ['BI 도구'], talent_profile: '주도적인 사람',
    competencies: [{ name: '데이터 기반 의사결정', category: '분석·데이터', importance: 'high', evidence: 'SQL을 활용한', keywords: ['SQL', '코호트'], how_to_show: '분석 경험' }], keywords: ['SQL', 'KPI'], writing_tips: ['팁1'] }) }];
  if (sys.includes('기업 분석과 자기소개서 전략')) return [{ type: 'text', text: JSON.stringify({ summary: 'AI 기업 요약', competencies: [{ name: '데이터 기반 문제 정의', category: '분석·데이터', importance: 'high', why: '고객 데이터로 서비스 개선', evidence: [{ source: '채용공고', quote: 'SQL을 활용한' }], how_to_show: '문제 정의 → 분석 → 개선' }],
    core_values: [{ value: '인재제일', meaning: '사람 중시', source: '홈페이지·인재상' }], company_language: [{ term: '변화선도', meaning: '먼저 변화를 만든다', usage_tip: '주도 경험과 연결' }], business_points: [{ point: 'AI 기기 확대', source: 'IR·사업보고서' }], hiring_insights: [{ insight: '프로젝트를 깊게 질문', source: '취업·면접 후기' }], motivation_hooks: ['데이터로 고객 경험 개선'], cautions: ['후기는 개인 경험'] }) }];
  if (sys.includes('첨삭 전문가')) return [{ type: 'text', text: JSON.stringify({ score: 83, one_line: 'AI 총평', strengths: ['좋음'], improvements: ['고칠 점'], competency_coverage: [], revised_example: '' }) }];
  if (sys.includes('면접관')) return [{ type: 'text', text: JSON.stringify({ questions: [{ category: '자소서 기반', question: 'AI 꼬리 질문?', intent: '의도', tip: '팁' }] }) }];
  return [{ type: 'text', text: 'x' }];
}

let srv, B, calls;
before(async () => { srv = await startServer(); B = await launch(); calls = await mockClaude(B.ctx, reply); await B.page.goto(srv.base + 'guide-market.html'); await wipe(B.page); });
after(async () => { await B.browser.close(); srv.close(); });

test('기본 분석(키 없이): 공고 분석 → 필요 역량 → 작성·버전 → 기본 첨삭 → 면접 질문', async () => {
  const { page } = B;
  await page.goto(srv.base + 'coach/');
  await page.fill('#company', 'OO커머스'); await page.fill('#position', '데이터 분석가'); await page.fill('#postingText', posting);
  await page.click('#analyzeBtn'); await page.waitForSelector('#analysisView:not([hidden])');
  must((await page.textContent('#aEngine')) === '기본 분석' && calls.length === 0, '기본 분석');
  const names = await page.$$eval('#aCompetencies .comp-head strong', (x) => x.map((e) => e.textContent.replace(/^\d+\. /, '')));
  ok('공고 기본 분석 역량(공용 14개 이름):', names.join(', '));
  await page.click('[data-step=write]');
  must((await page.$$('#needsView details[data-need]')).length >= 4, '필요 역량 패널');
  await page.fill('#qAnswer', 'SQL로 고객 데이터를 분석해 재구매율을 12%에서 18%로 높였습니다. 당시 과제는 3개월 안에 개선하는 것이었고, 그 결과 마케팅팀과 협업했습니다.');
  must(await page.$('#needsView details.on'), '이 문항 역량 체크');
  await page.click('#saveVersionBtn');
  await page.fill('#qAnswer', '고친 답변');
  await page.click('#toggleVersionsBtn'); await page.click('[data-vrestore="0"]');
  must((await page.inputValue('#qAnswer')).startsWith('SQL로'), '버전 복원');
  await page.click('#feedbackBtn'); await page.waitForSelector('.fb');
  must((await page.textContent('.fb')).includes('기본 점검'), '기본 첨삭');
  await page.click('[data-step=interview]'); await page.click('#interviewBtn'); await page.waitForSelector('.iq');
  ok(`필요 역량 패널·버전 저장/복원·기본 첨삭·면접 질문 ${await page.locator('.iq').count()}개`);
});

test('AI 설정 → URL 불러오기·이미지 글자 읽기·AI 분석·AI 첨삭', async () => {
  const { page } = B;
  await page.goto(srv.base + 'coach/');
  await page.click('#aiBtn'); await page.fill('#ai-key', 'sk-ant-test'); await page.check('#ai-remember'); await page.check('input[value="claude-sonnet-5-5"]'); await page.click('#ai-save');
  must((await page.textContent('#aiBtn')).includes('Sonnet 5.5'), 'AI 버튼');
  await page.fill('#postingText', ''); await page.fill('#postingUrl', 'https://www.example.com/job/1'); await page.click('#fetchUrlBtn');
  await page.waitForFunction(() => document.querySelector('#postingText').value.length > 100);
  const c1 = calls.at(-1);
  must(c1.tools[0].type === 'web_fetch_20260209' && c1.model === 'claude-sonnet-5-5' && c1.fallbacks === 'default', 'web_fetch 요청');
  const ip = await B.newPage(); await ip.setViewportSize({ width: 1200, height: 5000 });
  await ip.setContent('<body style="margin:0;background:#fff;font:40px sans-serif">' + '<p>채용공고 이미지 줄</p>'.repeat(60) + '</body>');
  const png = await ip.screenshot({ fullPage: true }); await ip.close();
  await page.setInputFiles('#imageInput', { name: 'posting.png', mimeType: 'image/png', buffer: png });
  await page.waitForFunction(() => document.querySelector('#postingText').value.includes('[OCR]'));
  const imgs = calls.at(-1).messages[0].content.filter((c) => c.type === 'image');
  must(imgs.length === 4, '타일 수 ' + imgs.length);
  await page.click('#analyzeBtn'); await page.waitForSelector('#aEngine.ai');
  must(calls.at(-1).output_config.format.schema.properties.competencies.items.properties.category.enum.length === 14, '공용 역량 분류');
  must((await page.textContent('#aCompetencies')).includes('공용 역량: 분석·데이터'), '분류 표시');
  await page.click('[data-step=write]'); await page.click('#feedbackBtn');
  await page.waitForFunction(() => document.querySelector('.fb .score b')?.textContent === '83', null, { timeout: 10000 });
  ok('URL(web_fetch)·이미지(타일 4장)·AI 분석(공용 역량 분류)·AI 첨삭');
});

test('기업 심층 분석: 텍스트·PDF·사회공헌 자료 → 기본 분석 → AI 웹 조사 → AI 분석, 작성 화면 연동', async () => {
  const { page, browser } = B;
  const pp = await browser.newPage();
  await pp.setContent('<html><body style="font-family:sans-serif"><h1>2025년 4분기 실적 발표</h1><p>AI 기기 확대와 글로벌 고객 경험 혁신, 변화선도</p><div style="page-break-before:always"></div><h2>중장기 전략</h2><p>고객 경험 혁신, 지속가능경영과 ESG 강화, 변화선도</p></body></html>');
  const pdfPath = path.join(require('node:os').tmpdir(), `ir-${Date.now()}.pdf`); await pp.pdf({ path: pdfPath, format: 'A4' }); await pp.close();
  await page.goto(srv.base + 'coach/'); await page.fill('#company', '삼성전자'); await page.click('[data-step=company]');
  await page.selectOption('#srcType', 'review'); await page.fill('#srcText', review); await page.click('#srcAddText');
  await page.selectOption('#srcType', 'homepage'); await page.fill('#srcText', home); await page.click('#srcAddText');
  await page.click('.seg-btn[data-mode=pdf]'); await page.selectOption('#srcType', 'ir'); await page.setInputFiles('#srcPdf', pdfPath);
  await page.waitForFunction(() => document.querySelector('#sourceList').textContent.includes('전체 2쪽'), null, { timeout: 15000 });
  await page.click('#esgSrcBtn'); await page.waitForFunction(() => document.querySelector('#sourceList').textContent.includes('사회공헌 프로그램'));
  must((await page.$$('#sourceList [data-src]')).length === 4, '자료 4개');
  const texts = await readTexts(page);
  must(Object.values(texts).some((n) => n > 20), '자료 본문 저장');
  await page.click('#companyAnalyzeBtn'); await page.waitForSelector('#companyResult .badge.ai, #companyResult .wbars');
  await page.click('#webResearchBtn'); await page.waitForFunction(() => document.querySelector('#sourceList').textContent.includes('AI 웹 조사'));
  must(calls.at(-1).tools.map((t) => t.type).join() === 'web_search_20260209,web_fetch_20260209', '웹 조사 도구');
  await page.click('#companyAnalyzeBtn'); await page.waitForSelector('#companyResult .lang');
  ok('자료 5개(후기·홈페이지·PDF·사회공헌·웹 조사) → AI 분석, 기업 언어 표');
  await page.click('[data-goto2=write]');
  await page.fill('#qAnswer', '저는 변화선도의 자세로 데이터 분석 프로젝트를 이끌었습니다.');
  must(await page.$eval('#needsView .term[data-term="변화선도"]', (e) => e.classList.contains('used')), '기업 언어 사용 표시');
  await page.click('#feedbackBtn'); await page.waitForSelector('.fb');
  must(JSON.stringify(calls.at(-1).messages[0].content).includes('기업 심층 분석'), '첨삭에 기업 분석');
  ok('작성 화면에 기업이 자주 쓰는 말(쓴 말 초록), AI 첨삭에 기업 분석 요약 포함');
});

test('큰 자료 저장(5MB 넘게)·새로고침 직후에도 입력 보존', async () => {
  const { page } = B;
  await page.goto(srv.base + 'coach/'); await page.click('[data-step=company]');
  const big = '사용자 경험 혁신과 데이터 기반 의사결정, 글로벌 플랫폼 성장 전략. '.repeat(30000).slice(0, 800000);
  for (let i = 0; i < 4; i++) {
    const n = (await page.$$('#sourceList [data-src]')).length;
    await page.evaluate((t) => { document.querySelector('#srcText').value = t; document.querySelector('#srcAddText').click(); }, big);
    await page.waitForFunction((k) => document.querySelectorAll('#sourceList [data-src]').length === k, n + 1, { timeout: 60000, polling: 500 });
  }
  await page.reload(); await page.click('[data-step=company]');
  const lens = Object.values(await readTexts(page));
  must(lens.filter((n) => n >= 799000).length === 4, '큰 자료 보존: ' + lens.join(','));   // 앞뒤 공백은 저장할 때 다듬음
  ok('80만 자 자료 4개(합계 320만 자) 저장 → 새로고침 후에도 보존');
  await page.click('[data-step=write]'); await page.fill('#qAnswer', '바로 새로고침해도 남아야 하는 문장');
  await page.reload(); await page.click('[data-step=write]');
  must((await page.inputValue('#qAnswer')) === '바로 새로고침해도 남아야 하는 문장', '즉시 새로고침');
  ok('입력 직후 새로고침해도 보존');
});

test('경험 키워드의 경험 → 자소서 코치 추천·STAR 뼈대', async () => {
  const { page } = B;
  await page.goto(srv.base + 'experiences.html'); await page.click('#new-exp'); await page.waitForSelector('#f-title');
  await page.fill('#f-title', '이커머스 재구매율 개선 프로젝트'); await page.fill('#f-action', 'SQL 코호트 분석으로 이탈 구간을 찾음');
  await page.click('#comps [data-c="data"]'); await page.waitForTimeout(700);
  await page.goto(srv.base + 'coach/#app=' + (await readProfile(page)).apps.find((a) => a.position === '데이터 분석가').id + '&step=write');
  await page.waitForSelector('#expSuggest [data-insert-exp]');
  must((await page.textContent('#expSuggest')).includes('이커머스 재구매율'), '추천');
  await page.fill('#qAnswer', ''); await page.click('#expSuggest [data-insert-exp]');
  must((await page.inputValue('#qAnswer')).includes('(행동) SQL 코호트 분석'), 'STAR');
  ok('경험 키워드에서 쓴 경험이 공고 적합도로 추천되고 STAR 뼈대로 들어감');
  must(!B.errors.length, '페이지 오류: ' + B.errors.join(' | '));
});
