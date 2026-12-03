export function json(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
	});
}

export function isSameOrigin(request: Request): boolean {
	const origin = request.headers.get('origin');
	return origin !== null && origin === new URL(request.url).origin;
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
