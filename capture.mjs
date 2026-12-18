// Screenshot + drive test over the DevTools protocol, no dependencies.
//   node capture.mjs shots   — render the four ?shot= states into screenshots/
//   node capture.mjs drive   — click through a whole match to the end screen
// Chrome comes from $CHROME or the Playwright cache on this machine.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { existsSync, readdirSync } from 'node:fs';

const root = dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2] ?? 'shots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = join(homedir(), '.cache/ms-playwright');
  if (existsSync(cache)) {
    for (const dir of readdirSync(cache).filter((d) => d.startsWith('chromium'))) {
      const candidate = join(cache, dir, 'chrome-linux64/chrome');
      if (existsSync(candidate)) return candidate;
    }
  }
  return 'chromium';
}

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const rel = normalize(url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
  try {
    const body = await readFile(join(root, 'game', rel));
    res.writeHead(200, { 'content-type': types[extname(rel)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(8932, '127.0.0.1', r));

const chrome = spawn(findChrome(), [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--window-size=1280,720', '--remote-debugging-port=9333',
  '--user-data-dir=/tmp/gear-bloom-chrome', 'about:blank',
], { stdio: 'ignore' });

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const targets = await (await fetch('http://127.0.0.1:9333/json')).json();
      const page = targets.find((t) => t.type === 'page');
      if (page) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r) => ws.addEventListener('open', r, { once: true }));
        return ws;
      }
    } catch { /* chrome still starting */ }
    await sleep(200);
  }
  throw new Error('chrome did not start');
}

const ws = await connect();
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((r) => pending.set(id, r));
}
async function evaluate(expression) {
  const msg = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (msg.result?.exceptionDetails) {
    throw new Error(`page error: ${msg.result.exceptionDetails.text}`);
  }
  return msg.result?.result?.value;
}
async function navigate(url) {
  await send('Page.navigate', { url });
  await sleep(900);
}
async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(120);
}
// Centre of the first element matching a selector, or null.
async function centreOf(selector) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
}

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

if (mode === 'shots') {
  await mkdir(join(root, 'screenshots'), { recursive: true });
  const shots = [
    ['1-title.jpg', 'title'], ['2-duel.jpg', 'play'],
    ['3-victory.jpg', 'win'], ['4-defeat.jpg', 'lose'],
  ];
  for (const [name, shot] of shots) {
    await navigate(`http://127.0.0.1:8932/index.html?shot=${shot}&seed=7`);
    const msg = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    const bytes = Buffer.from(msg.result.data, 'base64');
    await writeFile(join(root, 'screenshots', name), bytes);
    console.log(name, bytes.length, 'bytes');
  }
} else if (mode === 'drive') {
  await navigate('http://127.0.0.1:8932/index.html');
  const play = await centreOf('#play-btn');
  await clickAt(play.x, play.y);
  await sleep(600);
  let rounds = 0;
  let plants = 0;
  let strikes = 0;
  while (rounds++ < 60) {
    const ended = await evaluate(`!document.getElementById('end-screen').classList.contains('hidden')`);
    if (ended) break;
    // Wait for our turn (end-turn enabled), up to 15 s of Warden animation.
    let myTurn = false;
    for (let i = 0; i < 75; i++) {
      myTurn = await evaluate(`!document.getElementById('end-turn').disabled`);
      if (myTurn) break;
      if (await evaluate(`!document.getElementById('end-screen').classList.contains('hidden')`)) break;
      await sleep(200);
    }
    if (!myTurn) break;
    // Plant everything affordable, one card at a time.
    for (let i = 0; i < 5; i++) {
      const card = await centreOf('.card.playable');
      if (!card) break;
      await clickAt(card.x, card.y);
      const bed = await centreOf('.bed.targetable');
      if (!bed) { await clickAt(card.x, card.y); break; }
      await clickAt(bed.x, bed.y);
      plants++;
      await sleep(650);
    }
    // Strike with every ready flower.
    for (let i = 0; i < 3; i++) {
      const token = await centreOf('.token.ready');
      if (!token) break;
      await clickAt(token.x, token.y);
      strikes++;
      await sleep(950);
    }
    const end = await centreOf('#end-turn:not(:disabled)');
    if (end) await clickAt(end.x, end.y);
    await sleep(500);
  }
  const title = await evaluate(`document.getElementById('end-title').textContent`);
  const visible = await evaluate(`!document.getElementById('end-screen').classList.contains('hidden')`);
  console.log(`drive: rounds=${rounds} plants=${plants} strikes=${strikes} endVisible=${visible} title=${title}`);
  if (!visible) process.exitCode = 1;
}

ws.close();
chrome.kill();
server.close();
