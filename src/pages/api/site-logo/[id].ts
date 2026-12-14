import type { APIRoute } from 'astro';
import { getSiteLogo } from '../../../lib/cms-store';

export const GET: APIRoute = async ({ params }) => {
	const id = params.id;
	if (!id || !/^[a-f0-9]{32}$/.test(id)) return new Response(null, { status: 404 });

	const logo = await getSiteLogo(id);
	if (!logo) return new Response(null, { status: 404 });

	return new Response(new Uint8Array(logo.content), {
		headers: {
			'Cache-Control': 'public, max-age=31536000, immutable',
			'Content-Type': logo.mimeType,
			'X-Content-Type-Options': 'nosniff',
		},
	});
};
