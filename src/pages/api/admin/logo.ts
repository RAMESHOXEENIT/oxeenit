import type { APIRoute } from 'astro';
import { getServerSetting } from '../../../lib/server-env';
import { isSameOrigin, json } from '../../../lib/http';
import { isValidSession, saveSiteLogo } from '../../../lib/cms-store';

const maxImageSize = 5 * 1024 * 1024;

function getImageMimeType(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | undefined {
	if (
		bytes.length >= 8
		&& bytes[0] === 0x89
		&& bytes[1] === 0x50
		&& bytes[2] === 0x4e
		&& bytes[3] === 0x47
		&& bytes[4] === 0x0d
		&& bytes[5] === 0x0a
		&& bytes[6] === 0x1a
		&& bytes[7] === 0x0a
	) return 'image/png';
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
	if (
		bytes.length >= 12
		&& String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF'
		&& String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
	) return 'image/webp';
	return undefined;
}

export const POST: APIRoute = async ({ request, cookies }) => {
	if (!isSameOrigin(request)) return json({ error: 'Request origin was not accepted.' }, 403);
	if (!await isValidSession(cookies.get('oxeenit_admin')?.value)) return json({ error: 'Sign in to upload an image.' }, 401);

	const contentLength = Number(request.headers.get('content-length') ?? 0);
	if (contentLength > maxImageSize + 64_000) return json({ error: 'Choose an image no larger than 5 MB.' }, 413);

	let formData: FormData;
	try {
		formData = await request.formData();
	} catch {
		return json({ error: 'Choose an image file and try again.' }, 400);
	}

	const file = formData.get('image') ?? formData.get('logo');
	if (!(file instanceof File)) return json({ error: 'Choose an image file to upload.' }, 400);
	if (file.size === 0) return json({ error: 'The selected image is empty.' }, 400);
	if (file.size > maxImageSize) return json({ error: 'Choose an image no larger than 5 MB.' }, 413);

	const bytes = new Uint8Array(await file.arrayBuffer());
	const mimeType = getImageMimeType(bytes);
	if (!mimeType) return json({ error: 'Use a PNG, JPEG, or WebP image.' }, 415);

	const id = await saveSiteLogo(mimeType, bytes);
	const imageSrc = `/api/site-logo/${id}`;
	return json({ imageSrc, logoSrc: imageSrc, mimeType });
};
