/* npm test — the real handler with Gmail replaced by an in-memory transport */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';

const sent = []; let failNext = false;
nodemailer.createTransport = () => ({
  sendMail: async m => { if (failNext) { failNext = false; throw Object.assign(new Error('bad login'), { code: 'EAUTH' }); } sent.push(m); }
});
const { POST } = await import('../api/submit.js');

let ip = 0;
beforeEach(() => { sent.length = 0; ip++; Object.assign(process.env, { GMAIL_USER: 'site@example.com', GMAIL_APP_PASSWORD: 'abcd efgh', MAIL_TO: 'inbox@example.com' }); });

const fields = { Name: 'Pat Doe', Email: 'pat@example.com', Message: 'Hello\nthere' };
const post = (body, headers = {}) => POST(new Request('https://site.test/api/submit', {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body),
  headers: { host: 'site.test', origin: 'https://site.test', 'content-type': 'application/json', 'x-real-ip': String(ip), ...headers }
}));

test('emails a valid submission with the sender as reply-to', async () => {
  const res = await post({ form: 'contact', subject: 'Hi\r\nBcc: x@example.com', fields });
  assert.equal(res.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'inbox@example.com');
  assert.equal(sent[0].from.address, 'site@example.com');
  assert.equal(sent[0].replyTo, 'pat@example.com');
  assert.equal(sent[0].subject, 'Hi Bcc: x@example.com');
  assert.match(sent[0].text, /Message:\nHello\nthere/);
});

test('escapes HTML in submitted values', async () => {
  await post({ form: 'contact', fields: { ...fields, Message: '<img src=x onerror=alert(1)>' } });
  assert.ok(!sent[0].html.includes('<img'));
});

test('rejects bad input without sending', async () => {
  assert.equal((await post('{nope')).status, 400);
  assert.equal((await post('null')).status, 400);
  assert.equal((await post({ form: 'constructor', fields })).status, 400);
  assert.equal((await post({ form: 'contact', fields: { ...fields, Message: ' ' } })).status, 400);
  assert.equal((await post({ form: 'contact', fields: { ...fields, Message: { a: 1 } } })).status, 400);
  assert.equal((await post({ form: 'contact', fields: { ...fields, Email: 'a@b.com, c@d.com' } })).status, 400);
  assert.equal((await post({ form: 'contact', fields: { ...fields, Message: 'x'.repeat(100_001) } })).status, 413);
  assert.equal((await post({ form: 'contact', fields }, { origin: 'https://evil.test' })).status, 403);
  assert.equal(sent.length, 0);
});

test('silently drops honeypot submissions', async () => {
  assert.equal((await post({ form: 'contact', fields, _honey: 'spam' })).status, 200);
  assert.equal(sent.length, 0);
});

test('limits repeated submissions from one address', async () => {
  for (let i = 0; i < 8; i++) assert.equal((await post({ form: 'contact', fields })).status, 200);
  assert.equal((await post({ form: 'contact', fields })).status, 429);
});

test('reports failure when Gmail is not configured or refuses', async () => {
  failNext = true;
  assert.equal((await post({ form: 'contact', fields })).status, 502);
  delete process.env.GMAIL_APP_PASSWORD;
  assert.equal((await post({ form: 'contact', fields })).status, 503);
});
