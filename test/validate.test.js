import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../dev-server.js';

test('accepts a valid message and strips header newlines', () => {
  const { errors, data, spam } = validate({ name: 'Jane\r\nBcc: x@y.com', email: 'jane@acme.com', message: 'Hello, I need a Webflow site.' });
  assert.deepEqual(errors, {});
  assert.equal(spam, false);
  assert.ok(!/[\r\n]/.test(data.name));
});

test('rejects bad fields and flags honeypot', () => {
  const { errors, spam } = validate({ name: 'J', email: 'nope', message: 'short', company: 'bot' });
  assert.deepEqual(Object.keys(errors).sort(), ['email', 'message', 'name']);
  assert.equal(spam, true);
});

test('email HTML escapes visitor input', async () => {
  const { emailHtml } = await import('../dev-server.js');
  const html = emailHtml({ name: '<b>Eve</b>', email: 'eve@x.io', subject: '"><script>x</script>', message: 'line1\n<img src=x onerror=alert(1)>' });
  assert.ok(!html.includes('<script>') && !html.includes('<img') && !html.includes('<b>Eve'));
  assert.ok(html.includes('line1<br>&lt;img'));
});
