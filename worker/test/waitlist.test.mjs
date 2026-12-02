import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

function request(body, origin = 'https://wristreward.com') {
    return new Request('https://wristreward.com/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify(body)
    });
}

test('stores a normalized waitlist email in KV', async () => {
    const writes = [];
    const response = await worker.fetch(request({ email: ' Person@Example.COM ' }), {
        WAITLIST_EMAILS: { put: async (key, value) => writes.push({ key, value }) }
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    assert.match(writes[0].key, /^waitlist:/);
    assert.equal(JSON.parse(writes[0].value).email, 'person@example.com');
});

test('rejects invalid emails and untrusted browser origins', async () => {
    const env = { WAITLIST_EMAILS: { put: async () => assert.fail('must not store') } };
    const invalid = await worker.fetch(request({ email: 'not-an-email' }), env);
    const untrusted = await worker.fetch(request({ email: 'person@example.com' }, 'https://example.com'), env);

    assert.equal(invalid.status, 400);
    assert.equal(untrusted.status, 403);
});

test('honeypot submissions return success without storing an email', async () => {
    const response = await worker.fetch(request({ email: 'bot@example.com', website: 'https://spam.example' }), {
        WAITLIST_EMAILS: { put: async () => assert.fail('must not store') }
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
});
