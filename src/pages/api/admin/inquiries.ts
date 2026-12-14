import type { APIRoute } from 'astro';
import { deleteInquiry, isValidSession, listInquiries } from '../../../lib/cms-store';
import { isSameOrigin, json } from '../../../lib/http';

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

export const DELETE: APIRoute = async ({ cookies, request, url }) => {
	if (!isSameOrigin(request)) return json({ error: 'Request origin was not accepted.' }, 403);
	if (!await isValidSession(cookies.get('oxeenit_admin')?.value)) {
		return json({ error: 'Sign in to delete inquiries.' }, 401);
	}

	const idValue = url.searchParams.get('id');
	const id = idValue === null ? Number.NaN : Number(idValue);
	if (!Number.isSafeInteger(id) || id < 1) return json({ error: 'Inquiry id is invalid.' }, 400);
	if (!await deleteInquiry(id)) return json({ error: 'Inquiry was not found.' }, 404);
	return json({ deleted: true });
};
