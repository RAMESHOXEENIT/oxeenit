import type { APIRoute } from 'astro';
import { isValidSession, listInquiries } from '../../../lib/cms-store';
import { json } from '../../../lib/http';

const pageSize = 25;

export const GET: APIRoute = async ({ cookies, url }) => {
	if (!await isValidSession(cookies.get('oxeenit_admin')?.value)) {
		return json({ error: 'Sign in to view inquiries.' }, 401);
	}

	const beforeValue = url.searchParams.get('before');
	const beforeId = beforeValue === null ? undefined : Number(beforeValue);
	if (beforeId !== undefined && (!Number.isSafeInteger(beforeId) || beforeId < 1)) {
		return json({ error: 'Inquiry cursor is invalid.' }, 400);
	}

	return json(await listInquiries(beforeId, pageSize));
};
