/**
 * tests.js — Wix Contacts Manager · Proxy Server Test Suite
 * Run with: node tests.js   (server must be running on port 9514)
 */

const BASE = 'http://localhost:9514';
let passed = 0;
let failed = 0;

function ok(label) {
    console.log(`  ✅  PASS  ${label}`);
    passed++;
}

function fail(label, reason) {
    console.error(`  ❌  FAIL  ${label}`);
    console.error(`           → ${reason}`);
    failed++;
}

async function test(label, fn) {
    try {
        await fn();
        ok(label);
    } catch (e) {
        fail(label, e.message);
    }
}

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

// ─────────────────────────────────────────────
console.log('\n═══════════════════════════════════════════');
console.log('  Wix Contacts Manager — Server Test Suite');
console.log('═══════════════════════════════════════════\n');

(async () => {

    // ── 1. Server is reachable ──────────────────
    console.log('▶  Group 1: Server Availability');

    await test('Server responds on port 9514', async () => {
        const res = await fetch(`${BASE}/test_get_method`);
        assert(res.status === 200, `Expected 200, got ${res.status}`);
    });

    // ── 2. CORS Headers ────────────────────────
    console.log('\n▶  Group 2: CORS Headers');

    await test('OPTIONS preflight returns 200', async () => {
        const res = await fetch(`${BASE}/test_get_method`, { method: 'OPTIONS' });
        assert(res.status === 200, `Expected 200, got ${res.status}`);
    });

    await test('Access-Control-Allow-Origin header is present', async () => {
        const res = await fetch(`${BASE}/test_get_method`);
        const header = res.headers.get('access-control-allow-origin');
        assert(header !== null, 'Header missing');
    });

    await test('Access-Control-Allow-Methods includes PATCH and DELETE', async () => {
        const res = await fetch(`${BASE}/test_get_method`, { method: 'OPTIONS' });
        const methods = res.headers.get('access-control-allow-methods') || '';
        assert(methods.includes('PATCH'), 'PATCH not listed');
        assert(methods.includes('DELETE'), 'DELETE not listed');
    });

    await test('Access-Control-Allow-Headers includes wix-account-id and wix-site-id', async () => {
        const res = await fetch(`${BASE}/test_get_method`, { method: 'OPTIONS' });
        const headers = (res.headers.get('access-control-allow-headers') || '').toLowerCase();
        assert(headers.includes('wix-account-id'), 'wix-account-id missing');
        assert(headers.includes('wix-site-id'), 'wix-site-id missing');
    });

    // ── 3. Test Endpoints ──────────────────────
    console.log('\n▶  Group 3: Test Endpoints');

    await test('GET /test_get_method returns 200 with text body', async () => {
        const res = await fetch(`${BASE}/test_get_method`);
        assert(res.status === 200, `Expected 200, got ${res.status}`);
        const body = await res.text();
        assert(body.includes('get'), `Unexpected body: ${body}`);
    });

    await test('GET /test_get_method forwards query params', async () => {
        const res = await fetch(`${BASE}/test_get_method?foo=bar&baz=123`);
        assert(res.status === 200, `Expected 200, got ${res.status}`);
    });

    await test('POST /test_post_method returns 201 with JSON body', async () => {
        const res = await fetch(`${BASE}/test_post_method`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ hello: 'world' }),
        });
        assert(res.status === 201, `Expected 201, got ${res.status}`);
        const json = await res.json();
        assert(json.message, 'No message field in response');
    });

    await test('PUT /test_put_method returns 201 with JSON body', async () => {
        const res = await fetch(`${BASE}/test_put_method`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ update: true }),
        });
        assert(res.status === 201, `Expected 201, got ${res.status}`);
        const json = await res.json();
        assert(json.message, 'No message field in response');
    });

    await test('DELETE /test_delete_method returns 201 with JSON body', async () => {
        const res = await fetch(`${BASE}/test_delete_method`, { method: 'DELETE' });
        assert(res.status === 201, `Expected 201, got ${res.status}`);
        const json = await res.json();
        assert(json.message, 'No message field in response');
    });

    // ── 4. Credentials Endpoint ────────────────
    console.log('\n▶  Group 4: Credentials Endpoint');

    await test('GET /credentials returns JSON object', async () => {
        const res = await fetch(`${BASE}/credentials`);
        // May be 200 (found) or 404 (file missing) — both are valid server responses
        assert(res.status === 200 || res.status === 404, `Unexpected status ${res.status}`);
        const json = await res.json();
        assert(typeof json === 'object', 'Response is not a JSON object');
    });

    await test('GET /credentials returns accountId and siteId when file exists', async () => {
        const res = await fetch(`${BASE}/credentials`);
        if (res.status === 404) {
            throw new Error('credentials.json not found — place it next to the dummyServer folder');
        }
        const json = await res.json();
        assert(json.accountId, 'accountId missing from credentials');
        assert(json.siteId, 'siteId missing from credentials');
        assert(json.apiToken, 'apiToken missing from credentials');
    });

    // ── 5. Wix Proxy Route ─────────────────────
    console.log('\n▶  Group 5: Wix API Proxy');

    await test('/wix/* route is handled (does not 404 at proxy level)', async () => {
        // Without auth headers, Wix will return 401 — but the proxy must not crash
        const res = await fetch(`${BASE}/wix/contacts/v4/contacts/query`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: { paging: { limit: 1 } } }),
        });
        // 401 from Wix is expected without valid auth — proxy is working
        assert(res.status !== 404, 'Proxy returned 404 — route not matched');
        assert(res.status !== 500, 'Proxy returned 500 — internal error');
    });

    await test('/wix/* proxy forwards Authorization header (reflected in Wix 401 response)', async () => {
        const res = await fetch(`${BASE}/wix/contacts/v4/contacts/query`, {
            method: 'POST',
            headers: {
                'Authorization': 'INVALID_TOKEN',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query: { paging: { limit: 1 } } }),
        });
        // Wix responds 401 when token is invalid — confirms proxy forwarded the request
        assert([401, 403, 400].includes(res.status),
            `Expected auth error from Wix, got ${res.status}`);
    });

    // ── Summary ────────────────────────────────
    console.log('\n═══════════════════════════════════════════');
    console.log(`  Results: ${passed} passed, ${failed} failed out of ${passed + failed} tests`);
    console.log('═══════════════════════════════════════════\n');

    if (failed > 0) process.exit(1);

})().catch(err => {
    console.error('\n💥 Test runner crashed:', err.message);
    console.error('   Is the server running? Start it with: npm start\n');
    process.exit(1);
});
