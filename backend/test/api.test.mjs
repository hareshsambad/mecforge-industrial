import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

Object.assign(process.env, { ADMIN_EMAIL: 'owner@example.com', ADMIN_PASSWORD: 'correct horse battery', SESSION_SECRET: 'x'.repeat(40), LOCAL_DB: 'memory://' });
delete process.env.DATABASE_URL;

let app, base, cookie = '';
const call = async (method, path, body, headers = {}) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', cookie, ...headers }, body: body && JSON.stringify(body) });
  return { status: r.status, headers: r.headers, data: await r.json() };
};
const buyer = { name: 'Amina', country: 'Kenya', phone: '+254 700 000000', piston: '76 mm piston (K-76)', quantity: '5,000' };

before(async () => {
  await import('reflect-metadata');
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('../dist/app.module.js');
  app = await NestFactory.create(AppModule, { logger: ['error'] });
  await app.listen(0);
  base = `http://127.0.0.1:${app.getHttpServer().address().port}`;
});
after(() => app.close());

test('client data is closed to anyone without a session', async () => {
  const id = '00000000-0000-4000-8000-000000000000';
  for (const [m, p, b] of [['GET', '/leads'], ['POST', '/leads/manual', buyer], ['PATCH', `/leads/${id}`, { status: 'pending' }], ['DELETE', `/leads/${id}`], ['GET', '/auth/me']]) {
    assert.equal((await call(m, p, b)).status, 401, `${m} ${p}`);
  }
  assert.equal((await call('GET', '/leads', undefined, { cookie: 'kriston_session=eyJhbGciOiJub25lIn0.eyJzdWIiOiJhZG1pbiJ9.' })).status, 401);
});

test('the website form saves a lead and gives nothing back', async () => {
  const r = await call('POST', '/leads', { ...buyer, status: 'complete', notes: 'injected' });
  assert.equal(r.status, 201);
  assert.deepEqual(r.data, { ok: true });
  assert.equal((await call('POST', '/leads', { name: 'No contact' })).status, 400);
  assert.equal((await call('POST', '/leads', { ...buyer, name: { a: 1 } })).status, 400);
  assert.equal((await call('POST', '/leads', { ...buyer, name: 'Bot', website: 'spam' })).status, 201);
});

test('login works only with the right details', async () => {
  assert.equal((await call('POST', '/auth/login', { email: 'owner@example.com', password: 'wrong' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'owner@example.com', password: ['x'] })).status, 400);
  const r = await call('POST', '/auth/login', { email: ' Owner@Example.com', password: 'correct horse battery' });
  assert.equal(r.status, 200);
  const set = r.headers.get('set-cookie');
  assert.match(set, /HttpOnly/i);
  assert.match(set, /SameSite=Strict/i);
  cookie = set.split(';')[0];
  assert.equal((await call('GET', '/auth/me')).status, 200);
});

test('list, filter, edit and delete', async () => {
  let r = await call('GET', '/leads');
  assert.equal(r.data.leads.length, 1, 'the bot was dropped');
  const lead = r.data.leads[0];
  assert.equal(lead.status, 'new');
  assert.equal(lead.notes, '', 'the public form cannot set notes');

  r = await call('PATCH', `/leads/${lead.id}`, { status: 'shipped', notes: "Sent ' by sea", quantity: '' });
  assert.equal(r.data.status, 'shipped');
  assert.equal(r.data.notes, "Sent ' by sea");
  assert.equal(r.data.quantity, '');
  assert.equal(r.data.name, 'Amina');
  assert.equal((await call('PATCH', `/leads/${lead.id}`, { status: 'lost' })).status, 400);
  assert.equal((await call('PATCH', `/leads/${lead.id}`, { name: '' })).status, 400);

  const manual = await call('POST', '/leads/manual', { name: 'Ravi 100%', status: 'pending' });
  assert.equal(manual.data.source, 'panel');
  r = await call('GET', '/leads?status=shipped');
  assert.deepEqual([r.data.leads.length, r.data.counts], [1, { shipped: 1, pending: 1 }]);
  assert.equal((await call('GET', '/leads?q=kenya')).data.leads.length, 1);
  assert.equal((await call('GET', '/leads?q=%25')).data.leads.length, 1, '% is plain text in a search');
  const day = 86_400_000, iso = (t) => encodeURIComponent(new Date(t).toISOString());
  assert.equal((await call('GET', `/leads?from=${iso(Date.now() - day)}&to=${iso(Date.now() + day)}`)).data.leads.length, 2);
  assert.equal((await call('GET', `/leads?to=${iso(Date.now() - day)}`)).data.leads.length, 0);
  assert.equal((await call('GET', '/leads?from=yesterday')).status, 400);

  assert.equal((await call('DELETE', `/leads/${lead.id}`)).status, 200);
  assert.equal((await call('PATCH', `/leads/${lead.id}`, { status: 'new' })).status, 404);
});

test('paging walks through everything once', async () => {
  for (let i = 0; i < 60; i++) await call('POST', '/leads/manual', { name: `Client ${i}` });
  const one = (await call('GET', '/leads')).data;
  const two = (await call('GET', `/leads?before=${encodeURIComponent(one.leads.at(-1).created_at)}`)).data;
  assert.deepEqual([one.leads.length, one.more, two.more], [50, true, false]);
  assert.equal(new Set([...one.leads, ...two.leads].map((l) => l.id)).size, 61);
});

test('a flood of website enquiries is slowed down', async () => {
  let last;
  for (let i = 0; i < 31; i++) last = await call('POST', '/leads', buyer);
  assert.equal(last.status, 429);
});

test('guessing the password is stopped', async () => {
  let last;
  for (let i = 0; i < 11; i++) last = await call('POST', '/auth/login', { email: 'owner@example.com', password: `guess ${i}` }, { 'x-forwarded-for': '203.0.113.9' });
  assert.equal(last.status, 429);
});
