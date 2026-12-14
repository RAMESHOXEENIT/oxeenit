import type { APIRoute } from 'astro';
import { allowLoginAttempt, clearLoginAttempts, createSession, hasAdmin, verifyAdmin } from '../../../lib/cms-store';
import { isRecord, isSameOrigin, json, readJson } from '../../../lib/http';

export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
	if (!isSameOrigin(request)) return json({ error: 'Request origin was not accepted.' }, 403);
	if (!await hasAdmin()) return json({ error: 'Create the first admin account before signing in.' }, 409);
	if (!await allowLoginAttempt(clientAddress)) {
		return new Response(JSON.stringify({ error: 'Too many sign-in attempts. Try again in 15 minutes.' }), {
			status: 429,
			headers: { 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '900', 'Cache-Control': 'no-store' },
		});
	}

	const parsed = await readJson(request);
	if (parsed.error || !isRecord(parsed.value)) return json({ error: parsed.error ?? 'Invalid request.' }, 400);
	const { username, password } = parsed.value;
	if (typeof username !== 'string' || typeof password !== 'string' || !await verifyAdmin(username.trim().toLowerCase(), password)) {
		return json({ error: 'The username or password is incorrect.' }, 401);
	}

	await clearLoginAttempts(clientAddress);
	const token = await createSession();
	cookies.set('oxeenit_admin', token, {
		httpOnly: true,
		sameSite: 'strict',
		secure: new URL(request.url).protocol === 'https:',
		path: '/',
		maxAge: 8 * 60 * 60,
	});
	return json({ authenticated: true });
};
