import type { APIRoute } from 'astro';
import { createAdmin, createSession, hasAdmin } from '../../../lib/cms-store';
import { isRecord, isSameOrigin, json, readJson } from '../../../lib/http';

export const POST: APIRoute = async ({ request, cookies }) => {
	if (!isSameOrigin(request)) return json({ error: 'Request origin was not accepted.' }, 403);
	if (hasAdmin()) return json({ error: 'Admin setup has already been completed.' }, 409);

	const parsed = await readJson(request);
	if (parsed.error || !isRecord(parsed.value)) return json({ error: parsed.error ?? 'Invalid request.' }, 400);
	const { username: rawUsername, password } = parsed.value;
	if (typeof rawUsername !== 'string' || typeof password !== 'string') {
		return json({ error: 'Username and password are required.' }, 400);
	}
	const username = rawUsername.trim().toLowerCase();
	if (!/^[a-z0-9._@+-]{3,100}$/.test(username)) return json({ error: 'Use a valid username or email address.' }, 400);
	if (password.length < 12 || password.length > 200) return json({ error: 'Choose a password between 12 and 200 characters.' }, 400);

	if (!createAdmin(username, password)) return json({ error: 'Admin setup has already been completed.' }, 409);
	const token = createSession();
	cookies.set('oxeenit_admin', token, {
		httpOnly: true,
		sameSite: 'strict',
		secure: new URL(request.url).protocol === 'https:',
		path: '/',
		maxAge: 8 * 60 * 60,
	});
	return json({ authenticated: true });
};
