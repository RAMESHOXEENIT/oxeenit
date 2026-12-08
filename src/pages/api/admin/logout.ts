import type { APIRoute } from 'astro';
import { revokeSession } from '../../../lib/cms-store';
import { isSameOrigin, json } from '../../../lib/http';

export const POST: APIRoute = async ({ request, cookies }) => {
	if (!isSameOrigin(request)) return json({ error: 'Request origin was not accepted.' }, 403);
	await revokeSession(cookies.get('oxeenit_admin')?.value);
	cookies.delete('oxeenit_admin', { path: '/' });
	return json({ authenticated: false });
};
