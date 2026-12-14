import type { APIRoute } from 'astro';
import { hasAdmin, isValidSession } from '../../../lib/cms-store';
import { json } from '../../../lib/http';
import { getServerSetting } from '../../../lib/server-env';

export const GET: APIRoute = async ({ cookies }) => {
	const setupKey = getServerSetting('ADMIN_SETUP_KEY');
	return json({
		setupRequired: !await hasAdmin(),
		setupAllowed: Boolean(setupKey && setupKey.length >= 24),
		authenticated: await isValidSession(cookies.get('oxeenit_admin')?.value),
	});
};
