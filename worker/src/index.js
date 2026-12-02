const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ORIGINS = new Set([
    'https://wristreward.com',
    'https://www.wristreward.com',
    'http://localhost:8787',
    'http://127.0.0.1:8787'
]);

function corsHeaders(request) {
    const origin = request.headers.get('Origin');
    return origin && ALLOWED_ORIGINS.has(origin)
        ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' }
        : {};
}

function json(request, body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json; charset=UTF-8', ...corsHeaders(request) }
    });
}

async function readPayload(request) {
    const contentType = request.headers.get('Content-Type') || '';
    if (contentType.includes('application/json')) return request.json();
    const form = await request.formData();
    return Object.fromEntries(form);
}

async function verifyTurnstile(request, token, secret) {
    if (!secret) return true;
    if (!token) return false;

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            secret,
            response: token,
            remoteip: request.headers.get('CF-Connecting-IP')
        })
    });
    return (await response.json()).success === true;
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname !== '/api/waitlist') return json(request, { ok: false, error: 'Not found.' }, 404);

        if (request.method === 'OPTIONS') {
            return new Response(null, {
                status: 204,
                headers: {
                    ...corsHeaders(request),
                    'Access-Control-Allow-Methods': 'POST, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type, Accept',
                    'Access-Control-Max-Age': '86400'
                }
            });
        }
        if (request.method !== 'POST') return json(request, { ok: false, error: 'Method not allowed.' }, 405);

        const origin = request.headers.get('Origin');
        if (origin && !ALLOWED_ORIGINS.has(origin)) return json(request, { ok: false, error: 'Invalid request origin.' }, 403);

        let payload;
        try {
            payload = await readPayload(request);
        } catch {
            return json(request, { ok: false, error: 'Invalid request.' }, 400);
        }

        // A filled honeypot is treated as success so automated submitters get no signal.
        if (payload.website) return json(request, { ok: true });

        const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
        if (!EMAIL_PATTERN.test(email) || email.length > 254) {
            return json(request, { ok: false, error: 'Enter a valid email address.' }, 400);
        }

        const turnstileOK = await verifyTurnstile(request, payload['cf-turnstile-response'], env.TURNSTILE_SECRET);
        if (!turnstileOK) return json(request, { ok: false, error: 'Please complete the spam check and try again.' }, 400);

        await env.WAITLIST_EMAILS.put(`waitlist:${crypto.randomUUID()}`, JSON.stringify({
            email,
            createdAt: new Date().toISOString()
        }));
        return json(request, { ok: true });
    }
};
