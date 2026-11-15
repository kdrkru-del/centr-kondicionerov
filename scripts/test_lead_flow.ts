import assert from 'node:assert/strict';

// Mock browser globals before importing modules
const ymCalls: any[][] = [];
const storageMap = new Map<string, string>();

(globalThis as any).window = {
  location: { href: 'https://центр-кондиционеров.рф/' },
  localStorage: {
    getItem: (k: string) => storageMap.get(k) ?? null,
    setItem: (k: string, v: string) => { storageMap.set(k, v); },
    removeItem: (k: string) => { storageMap.delete(k); },
  },
  ym: (...args: any[]) => {
    ymCalls.push(args);
  },
};

import { sendLead } from '../src/lib/submitLead';

async function runTests() {
  console.log('--- RUNNING TESTS FOR centr-kondicionerov submitLead & YandexMetrika ---');

  // Test 1: Invalid phone rejected
  let fetchCalled = false;
  (globalThis as any).fetch = async () => {
    fetchCalled = true;
    throw new Error('Should not fetch');
  };
  const r1 = await sendLead({ phone: '12345' });
  assert.equal(r1.ok, false);
  assert.equal(fetchCalled, false);
  assert.equal(ymCalls.length, 0);
  console.log('✔ Test 1: Invalid phone rejected without fetch or Metrika');

  // Test 2: Honeypot silent success without fetch or Metrika
  const r2 = await sendLead({ phone: '+7 (914) 000-00-01', website: 'http://spam.test' });
  assert.equal(r2.ok, true);
  assert.equal(fetchCalled, false);
  assert.equal(ymCalls.length, 0);
  console.log('✔ Test 2: Honeypot absorbed silently without fetch or Metrika');

  // Test 3: FormSubmit Activation error + 404 /api/lead -> MUST return ok: false, NO Metrika goal
  (globalThis as any).fetch = async (url: string) => {
    if (url.includes('formsubmit.co')) {
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ success: 'false', message: 'This form needs Activation.' }),
      };
    }
    return {
      ok: false,
      status: 404,
      headers: new Headers({ 'content-type': 'text/html' }),
      json: async () => ({}),
    };
  };
  const r3 = await sendLead({ phone: '+7 (914) 000-00-02', source: 'test' });
  assert.equal(r3.ok, false);
  assert.ok(r3.error && r3.error.includes('76-11-61'));
  assert.equal(ymCalls.length, 0);
  console.log('✔ Test 3: FormSubmit Activation error NOT treated as success, NO Metrika goal');

  // Test 4: FormSubmit success: "true" -> returns ok: true and fires send-order-83ee
  storageMap.clear();
  (globalThis as any).fetch = async () => ({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => ({ success: 'true' }),
  });
  const r4 = await sendLead({ phone: '+7 (914) 000-00-03', productName: 'MDV', source: 'modal' });
  assert.equal(r4.ok, true);
  assert.equal(ymCalls.length, 1);
  assert.equal(ymCalls[0][0], 101376260);
  assert.equal(ymCalls[0][1], 'reachGoal');
  assert.equal(ymCalls[0][2], 'send-order-83ee');
  console.log('✔ Test 4: FormSubmit success fires Metrika goal send-order-83ee (413948303)');

  // Test 5: Concurrent double-submit blocked by mutex
  storageMap.clear();
  let release!: () => void;
  const gate = new Promise<void>(res => { release = res; });
  (globalThis as any).fetch = async () => {
    await gate;
    return {
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: 'true' }),
    };
  };
  const p1 = sendLead({ phone: '+7 (914) 000-00-04', source: 'mutex1' });
  const r5b = await sendLead({ phone: '+7 (914) 000-00-04', source: 'mutex2' });
  assert.equal(r5b.ok, false);
  release();
  const r5a = await p1;
  assert.equal(r5a.ok, true);
  console.log('✔ Test 5: Concurrent double-submit blocked by mutex');

  console.log('🎉 ALL 5 TESTS FOR centr-kondicionerov PASSED!');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
