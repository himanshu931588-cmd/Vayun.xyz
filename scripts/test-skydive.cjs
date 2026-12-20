const assert = require('assert');
const path = require('path');
const { Readable } = require('stream');
const skydive = require('../backend/skydive.cjs');
const { handleApiRequest } = require('../backend/routes.cjs');

function createMockReq(method, url, bodyObj) {
  const payload = bodyObj ? JSON.stringify(bodyObj) : '';
  const stream = Readable.from(payload ? [Buffer.from(payload, 'utf8')] : []);
  stream.method = method;
  stream.url = url;
  stream.headers = { host: 'localhost:5000', 'content-type': 'application/json' };
  return stream;
}

function createMockRes() {
  let body = '';
  return {
    statusCode: 200,
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    end(chunk) {
      if (chunk) body += chunk.toString();
      this.body = body;
    }
  };
}

async function runTests() {
  console.log('Running Vayun Skydive backend & planner verification...');

  // 1. Model catalog sanity
  assert.ok(Array.isArray(skydive.FREE_LOCAL_MODEL_CATALOG), 'Model catalog must be an array');
  assert.ok(skydive.FREE_LOCAL_MODEL_CATALOG.length >= 15, 'Catalog should include local + cloud models');
  const ids = new Set(skydive.FREE_LOCAL_MODEL_CATALOG.map((m) => m.id));
  assert.ok(ids.has('vayun-skydive-core'), 'Missing instant vayun-skydive-core model');
  assert.ok(ids.has('gemini:gemini-2.5-flash'), 'Missing Gemini 2.5 Flash entry');
  assert.ok(ids.has('openai:gpt-4o-mini'), 'Missing ChatGPT GPT-4o Mini entry');

  // 2. Safety & Interrupt Layer (Layer 5)
  const rmVerdict = skydive.classifyActionSafety({ type: 'command', title: 'rm -rf C:\\' }, 'rm -rf C:\\');
  assert.strictEqual(rmVerdict.verdict, 'BLOCKED');

  const taskkillVerdict = skydive.classifyActionSafety(
    { type: 'command', title: 'taskkill /f /im explorer.exe' },
    'taskkill /f /im explorer.exe'
  );
  assert.strictEqual(taskkillVerdict.verdict, 'BLOCKED');

  const lockVerdict = skydive.classifyActionSafety({ type: 'lock_screen', title: 'Lock screen' }, 'Lock screen');
  assert.strictEqual(lockVerdict.verdict, 'CAUTION');

  const safeVerdict = skydive.classifyActionSafety(
    { type: 'launch_app', title: 'Open Notepad', params: { app: 'notepad' } },
    'Open Notepad'
  );
  assert.strictEqual(safeVerdict.verdict, 'SAFE');

  // 3. Deterministic planner + pronoun resolution + scroll_wheel + portals
  const emptyPlan = await skydive.planSkydiveActions('   ', 'vayun-skydive-core');
  assert.ok(Array.isArray(emptyPlan.steps) && emptyPlan.steps.length === 0, 'Empty prompt must yield 0 steps');

  const compoundPlan = await skydive.planSkydiveActions('Open Calculator and maximize it', 'vayun-skydive-core');
  assert.ok(compoundPlan.steps.some((s) => s.type === 'launch_app' && /calc/i.test(s.params?.app || '')));
  assert.ok(compoundPlan.steps.some((s) => s.type === 'wait'), 'Should insert settle delay before chaining');
  const maxStep = compoundPlan.steps.find((s) => s.type === 'window_action');
  assert.ok(maxStep, 'Compound command must produce window_action');
  assert.strictEqual(maxStep.params.action, 'maximize');
  assert.ok(/calculator/i.test(maxStep.params.target || ''), 'Pronoun "it" should resolve to Calculator');

  const scrollPlan = await skydive.planSkydiveActions('Scroll down', 'vayun-skydive-core');
  const scrollStep = scrollPlan.steps.find((s) => s.type === 'scroll_wheel');
  assert.ok(scrollStep && scrollStep.params.direction === 'down' && scrollStep.params.ticks > 0, 'Scroll down must set direction down and positive ticks');

  const chatgptPlan = await skydive.planSkydiveActions('Open chatgpt', 'vayun-skydive-core');
  assert.ok(chatgptPlan.steps.some((s) => s.type === 'open_url' && s.params.url === 'https://chatgpt.com'));

  const mutePlan = await skydive.planSkydiveActions('Toggle mute', 'vayun-skydive-core');
  assert.ok(mutePlan.steps.some((s) => s.type === 'press_hotkey'));

  const mapsPlacePlan = await skydive.planSkydiveActions('open google map and search delhi', 'vayun-skydive-core');
  assert.strictEqual(mapsPlacePlan.steps.length, 1, 'Compound Google Maps search should collapse into 1 URL step');
  assert.strictEqual(mapsPlacePlan.steps[0].type, 'open_url');
  assert.strictEqual(mapsPlacePlan.steps[0].params.url, 'https://www.google.com/maps/search/?api=1&query=delhi');

  const mapsRoutePlan = await skydive.planSkydiveActions('Google Map search Delhi to Bhubaneswar distance', 'vayun-skydive-core');
  assert.strictEqual(mapsRoutePlan.steps[0].type, 'open_url');
  assert.strictEqual(
    mapsRoutePlan.steps[0].params.url,
    'https://www.google.com/maps/dir/?api=1&origin=Delhi&destination=Bhubaneswar'
  );

  const mapsBareFollowPlan = await skydive.planSkydiveActions('open google map and mumbai', 'vayun-skydive-core');
  assert.strictEqual(mapsBareFollowPlan.steps.length, 1);
  assert.strictEqual(mapsBareFollowPlan.steps[0].params.url, 'https://www.google.com/maps/search/?api=1&query=mumbai');

  // 4. Execution input & path safety guards
  await assert.rejects(
    () => skydive.executeSkydiveStep({ type: 'open_file', params: { path: path.resolve('/Windows/System32/drivers/etc/hosts') } }),
    /home directory/i
  );
  await assert.rejects(
    () => skydive.executeSkydiveStep({ type: 'open_file', params: { path: '' } }),
    /File path is required/i
  );
  await assert.rejects(() => skydive.executeSkydiveStep({ type: 'open_url', params: { url: '   ' } }), /Invalid URL/i);
  await assert.rejects(() => skydive.executeSkydiveStep({ type: 'type_text', params: { text: '' } }), /empty text/i);

  // 5. HTTP Route checks (in-memory)
  {
    const req = createMockReq('GET', '/api/skydive/kill-switch');
    const res = createMockRes();
    const handled = await handleApiRequest(req, res, 'http://localhost:5000');
    assert.strictEqual(handled, true);
    assert.strictEqual(res.statusCode, 200);
    const data = JSON.parse(res.body);
    assert.strictEqual(data.success, true);
  }

  {
    const req = createMockReq('POST', '/api/skydive/safety-check', { command: 'format c:' });
    const res = createMockRes();
    const handled = await handleApiRequest(req, res, 'http://localhost:5000');
    assert.strictEqual(handled, true);
    assert.strictEqual(res.statusCode, 200);
    const data = JSON.parse(res.body);
    assert.strictEqual(data.safety.verdict, 'BLOCKED');
  }

  {
    const req = createMockReq('POST', '/api/skydive/execute', {});
    const res = createMockRes();
    const handled = await handleApiRequest(req, res, 'http://localhost:5000');
    assert.strictEqual(handled, true);
    assert.strictEqual(res.statusCode, 400);
    const data = JSON.parse(res.body);
    assert.match(data.error, /Missing step\.type/i);
  }

  console.log('ALL Vayun Skydive checks PASSED!');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
