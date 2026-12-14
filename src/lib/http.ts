export function json(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
	});
}

function getAllowedOrigins(): string[] {
	const raw = typeof process !== 'undefined' && process.env ? process.env.ALLOWED_ORIGINS : undefined;
	if (!raw) return [];
	return raw.split(',').map((origin) => origin.trim()).filter(Boolean);
}

export function isSameOrigin(request: Request): boolean {
	const origin = request.headers.get('origin');

	// No Origin header means the request is not cross-origin (e.g. same-page
	// fetch, same-origin script, or non-browser client). Allow it.
	if (origin === null) return true;

	const requestOrigin = new URL(request.url).origin;
	if (origin === requestOrigin) return true;

	// Allow explicit trusted origins for deployments behind a reverse proxy
	// (e.g. Nginx) where request.url reflects the internal server address.
	// Set ALLOWED_ORIGINS to a comma-separated list of public origins, e.g.
	// ALLOWED_ORIGINS=https://example.com,https://www.example.com
	return getAllowedOrigins().includes(origin);
}

export async function readJson(request: Request): Promise<{ value?: unknown; error?: string }> {
	const declaredLength = Number(request.headers.get('content-length') ?? 0);
	if (declaredLength > 128_000) return { error: 'Request body is too large.' };
	const text = await request.text();
	if (text.length > 128_000) return { error: 'Request body is too large.' };
	try {
		return { value: JSON.parse(text) as unknown };
	} catch {
		return { error: 'Request body must be valid JSON.' };
	}
}

export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
