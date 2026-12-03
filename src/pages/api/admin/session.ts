import type { APIRoute } from 'astro';
import { hasAdmin, isValidSession } from '../../../lib/cms-store';
import { json } from '../../../lib/http';

export const GET: APIRoute = ({ cookies }) => {
	return json({
		setupRequired: !hasAdmin(),
		authenticated: isValidSession(cookies.get('oxeenit_admin')?.value),
	});
};
