// Starts the built app in a real browser: the editor only appears once the engine runs.
//   node smoke.mjs <dist folder> [browser]
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const [dist, browser = 'google-chrome'] = process.argv.slice(2);
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    const body = readFileSync(join(dist, path === '/' ? 'index.html' : path));
    res.writeHead(200, { 'content-type': TYPE[extname(path) || '.html'] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const profile = mkdtempSync(join(tmpdir(), 'kasnak-smoke-'));
const chrome = spawn(browser, ['--headless=new', '--no-sandbox', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
let seen = 'the browser did not start';
try {
  let port;
  for (let i = 0; i < 80 && !port; i++) { await wait(250); try { port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* not yet */ } }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const call = (method, params) => new Promise((r) => {
    const mine = ++id;
    ws.addEventListener('message', function on(e) { const m = JSON.parse(e.data); if (m.id === mine) { ws.removeEventListener('message', on); r(m.result); } });
    ws.send(JSON.stringify({ id: mine, method, params }));
  });
  await call('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
  for (let i = 0; i < 120; i++) {
    await wait(500);
    const r = await call('Runtime.evaluate', { expression: `document.querySelector('.k-canvas') ? 'ready' : document.body?.innerText.slice(0, 300)`, returnByValue: true });
    seen = r?.result?.value;
    if (seen === 'ready' || /could not start/.test(seen ?? '')) break;
  }
} catch (e) {
  seen = `${seen}: ${e.message}`;
}
chrome.kill();
console.log(seen === 'ready' ? 'The app starts.' : `The app did not start. The page says: ${seen}`);
process.exit(seen === 'ready' ? 0 : 1);
