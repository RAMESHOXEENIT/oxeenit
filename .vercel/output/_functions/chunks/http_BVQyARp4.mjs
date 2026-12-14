// src/lib/http.ts
function json(data, status = 200) {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "no-store"
		}
	});
}
function isSameOrigin(request) {
	const origin = request.headers.get("origin");
	return origin !== null && origin === new URL(request.url).origin;
}
async function readJson(request) {
	if (Number(request.headers.get("content-length") ?? 0) > 128e3) return { error: "Request body is too large." };
	const text = await request.text();
	if (text.length > 128e3) return { error: "Request body is too large." };
	try {
		return { value: JSON.parse(text) };
	} catch {
		return { error: "Request body must be valid JSON." };
	}
}
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
export { readJson as i, isSameOrigin as n, json as r, isRecord as t };
