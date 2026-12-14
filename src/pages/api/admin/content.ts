import type { APIRoute } from 'astro';
import { getSiteContent, isValidSession, saveSiteContent, siteContentUpdatedAt } from '../../../lib/cms-store';
import { isRecord, isSameOrigin, json, readJson } from '../../../lib/http';

export const GET: APIRoute = async ({ cookies }) => {
	if (!await isValidSession(cookies.get('oxeenit_admin')?.value)) return json({ error: 'Sign in to edit site content.' }, 401);
	return json({ content: await getSiteContent(), updatedAt: await siteContentUpdatedAt() });
};

export const PUT: APIRoute = async ({ request, cookies }) => {
	if (!isSameOrigin(request)) return json({ error: 'Request origin was not accepted.' }, 403);
	if (!await isValidSession(cookies.get('oxeenit_admin')?.value)) return json({ error: 'Sign in to edit site content.' }, 401);

	const parsed = await readJson(request);
	if (parsed.error || !isRecord(parsed.value)) return json({ error: parsed.error ?? 'Invalid request.' }, 400);
	if (!await saveSiteContent(parsed.value.content)) {
		return json({ error: 'Content did not match the site schema. Review the field values and try again.' }, 400);
	}
	return json({ saved: true, updatedAt: await siteContentUpdatedAt() });
};
