// 브라우저(E2E) 테스트 공용 도구
// - 저장소 폴더를 실제 배포 주소와 같은 경로(/esg-career-map/)로 띄우는 작은 정적 서버
// - Playwright 크로미움 실행, Claude API 가짜 응답, IndexedDB 읽기/쓰기 도우미
// Playwright 는 이 개발 환경(Claude Code 클라우드)에 미리 설치돼 있다. 다른 곳에서는: npm i -D playwright && npx playwright install chromium
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.bcmap': 'application/octet-stream', '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf' };

/** /esg-career-map/... 경로로 저장소를 띄운다 → { base, close } */
function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://x');
      if (!u.pathname.startsWith('/esg-career-map/')) { res.writeHead(404); return res.end(); }
      let file = path.join(ROOT, decodeURIComponent(u.pathname.slice('/esg-career-map/'.length)));
      if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}/esg-career-map/`, close: () => server.close() }));
  });
}

/** 브라우저 + 페이지 오류 수집 */
async function launch({ width = 1440, height = 950 } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  const errors = [];
  const watch = (p) => {
    p.on('pageerror', (e) => errors.push(`${p.url()} ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_CERT|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    p.on('dialog', (d) => d.accept());
    return p;
  };
  const page = watch(await ctx.newPage());
  return { browser, ctx, page, errors, newPage: async () => watch(await ctx.newPage()) };
}

/** Claude API 가짜 응답: reply(body) → content 배열. 보낸 요청은 calls 에 쌓인다 */
async function mockClaude(ctx, reply) {
  const calls = [];
  await ctx.route('https://api.anthropic.com/**', async (route) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = route.request().postDataJSON(); calls.push(body);
    const content = reply(body) || [{ type: 'text', text: 'x' }];
    route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'msg_test', type: 'message', role: 'assistant', model: body.model, content, stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }) });
  });
  return calls;
}

/** 공용 저장소 profile 읽기 (없으면 null) */
const readProfile = (page) => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('esg-career-map'); r.onupgradeneeded = () => r.transaction.abort(); r.onerror = () => res(null);
  r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('kv')) { db.close(); return res(null); }
    const t = db.transaction('kv'); const g = t.objectStore('kv').get('profile'); t.oncomplete = () => { db.close(); res(g.result || null); }; };
}));
/** 공용 저장소 자료 본문 id 목록과 길이 */
const readTexts = (page) => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('esg-career-map'); r.onerror = () => res({});
  r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('texts')) { db.close(); return res({}); }
    const t = db.transaction('texts'); const k = t.objectStore('texts').getAllKeys(), v = t.objectStore('texts').getAll();
    t.oncomplete = () => { db.close(); res(Object.fromEntries(k.result.map((x, i) => [x, v.result[i].length]))); }; };
}));
/** 통합 전 자소서 코치 DB('jaso-coach')를 만들어 넣기 */
const seedCoachDb = (page, profile, texts = {}) => page.evaluate(([p, t]) => new Promise((res, rej) => {
  const r = indexedDB.open('jaso-coach', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('texts'); };
  r.onerror = () => rej(r.error);
  r.onsuccess = () => { const db = r.result; const tx = db.transaction(['kv', 'texts'], 'readwrite');
    tx.objectStore('kv').put(p, 'profile'); for (const [id, v] of Object.entries(t)) tx.objectStore('texts').put(v, id);
    tx.oncomplete = () => { db.close(); res(); }; };
}), [profile, texts]);
/** 모든 저장 데이터 지우기 (같은 주소의 다른 페이지에서 실행) */
const wipe = (page) => page.evaluate(() => Promise.all(['esg-career-map', 'jaso-coach'].map((n) => new Promise((res) => { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => res(); })))
  .then(() => { const keep = localStorage.getItem('ecm-ai-key'); localStorage.clear(); if (keep) localStorage.setItem('ecm-ai-key', keep); }));

const must = (cond, msg) => { if (!cond) throw new Error(msg); };
const ok = (...a) => console.log('  ✔', ...a);

module.exports = { ROOT, startServer, launch, mockClaude, readProfile, readTexts, seedCoachDb, wipe, must, ok };
