import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const targetUrl = process.env.SMOKE_URL || 'http://127.0.0.1:4173/';
const profile = `/tmp/spicy-particle-smoke-${process.pid}`;
const output = new URL('../evidence/', import.meta.url);
let chrome;
let socket;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDebugger() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const [port, path] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).trim().split('\n');
      if (port && path) return `ws://127.0.0.1:${port}${path}`;
    } catch { /* Chrome is starting. */ }
    await delay(125);
  }
  throw new Error('Chrome debugging endpoint did not become ready.');
}

function createClient(url) {
  socket = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const waiters = new Map();
  const exceptions = [];
  socket.addEventListener('message', ({data}) => {
    const message = JSON.parse(data);
    if (message.id && pending.has(message.id)) {
      const handler = pending.get(message.id);
      pending.delete(message.id);
      return message.error ? handler.reject(new Error(message.error.message)) : handler.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params);
    const key = `${message.sessionId || 'root'}:${message.method}`;
    if (waiters.has(key)) {
      const handler = waiters.get(key);
      waiters.delete(key);
      handler.resolve(message.params);
    }
  });
  const opened = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, {once: true});
    socket.addEventListener('error', reject, {once: true});
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, {resolve, reject});
    socket.send(JSON.stringify({id: requestId, method, params, ...(sessionId ? {sessionId} : {})}));
  });
  const waitFor = (method, sessionId) => new Promise((resolve, reject) => {
    const key = `${sessionId || 'root'}:${method}`;
    const timer = setTimeout(() => { waiters.delete(key); reject(new Error(`Timed out: ${method}`)); }, 10000);
    waiters.set(key, {resolve: (value) => { clearTimeout(timer); resolve(value); }});
  });
  return {exceptions, opened, send, waitFor};
}

async function run() {
  await rm(profile, {recursive: true, force: true});
  chrome = spawn(chromePath, [
    '--headless=new', '--no-sandbox', '--no-first-run', '--disable-background-networking',
    '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], {stdio: 'ignore'});
  const cdp = createClient(await waitForDebugger());
  await cdp.opened;
  const {targetId} = await cdp.send('Target.createTarget', {url: 'about:blank'});
  const {sessionId} = await cdp.send('Target.attachToTarget', {targetId, flatten: true});
  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false}, sessionId);
  const loaded = cdp.waitFor('Page.loadEventFired', sessionId);
  await cdp.send('Page.navigate', {url: targetUrl}, sessionId);
  await loaded;
  const evaluate = async (expression) => {
    const result = await cdp.send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true}, sessionId);
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'browser evaluation failed');
    return result.result.value;
  };
  await evaluate('new Promise((resolve) => setTimeout(resolve, 3000))');
  const initial = await evaluate(`(() => ({
    title: document.title,
    hero: document.querySelector('.hero-kicker')?.textContent,
    active: document.querySelector('.mode-switcher button.active')?.textContent,
    canvas: Boolean(document.querySelector('canvas')),
    metrics: [...document.querySelectorAll('.performance-card strong')].map((node) => node.textContent)
  }))()`);
  assert.equal(initial.hero, 'Spicy 粒子生命体实验');
  assert.equal(initial.active, '生命体');
  assert.equal(initial.canvas, true, `WebGL canvas missing: ${JSON.stringify(initial)}`);
  assert.equal(initial.metrics.length, 3);
  assert.ok(Number(initial.metrics[1].replace(/,/g, '')) > 0, `instance metric missing: ${JSON.stringify(initial.metrics)}`);
  const switched = await evaluate(`(async () => {
    const target = [...document.querySelectorAll('.mode-switcher button')].find((node) => node.textContent === '聚合');
    target.click();
    await new Promise((resolve) => setTimeout(resolve, 80));
    return document.querySelector('.mode-switcher button.active')?.textContent;
  })()`);
  assert.equal(switched, '聚合');
  await mkdir(output, {recursive: true});
  const desktop = await cdp.send('Page.captureScreenshot', {format: 'png'}, sessionId);
  await writeFile(new URL('desktop.png', output), Buffer.from(desktop.data, 'base64'));
  await cdp.send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true}, sessionId);
  await evaluate('new Promise((resolve) => setTimeout(resolve, 500))');
  const mobile = await cdp.send('Page.captureScreenshot', {format: 'png'}, sessionId);
  await writeFile(new URL('mobile.png', output), Buffer.from(mobile.data, 'base64'));
  assert.equal(cdp.exceptions.length, 0);
  await cdp.send('Target.closeTarget', {targetId});
  console.log(JSON.stringify({url: targetUrl, initial, switched, screenshots: ['evidence/desktop.png', 'evidence/mobile.png']}, null, 2));
}

try { await run(); } finally {
  if (socket && socket.readyState <= 1) socket.close();
  if (chrome && chrome.exitCode === null) chrome.kill('SIGTERM');
  await delay(150);
  if (chrome && chrome.exitCode === null) chrome.kill('SIGKILL');
  await rm(profile, {recursive: true, force: true});
}
