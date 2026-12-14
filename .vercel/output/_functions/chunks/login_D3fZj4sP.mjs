import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { _ as verifyAdmin, a as createSession, c as hasAdmin, n as allowLoginAttempt, r as clearLoginAttempts } from "./cms-store_sIYTlNs1.mjs";
import { i as readJson, n as isSameOrigin, r as json, t as isRecord } from "./http_BVQyARp4.mjs";
// src/pages/api/admin/login.ts
var login_exports = /* @__PURE__ */ __exportAll({ POST: () => POST });
var POST = async ({ request, cookies, clientAddress }) => {
	if (!isSameOrigin(request)) return json({ error: "Request origin was not accepted." }, 403);
	if (!await hasAdmin()) return json({ error: "Create the first admin account before signing in." }, 409);
	if (!await allowLoginAttempt(clientAddress)) return new Response(JSON.stringify({ error: "Too many sign-in attempts. Try again in 15 minutes." }), {
		status: 429,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Retry-After": "900",
			"Cache-Control": "no-store"
		}
	});
	const parsed = await readJson(request);
	if (parsed.error || !isRecord(parsed.value)) return json({ error: parsed.error ?? "Invalid request." }, 400);
	const { username, password } = parsed.value;
	if (typeof username !== "string" || typeof password !== "string" || !await verifyAdmin(username.trim().toLowerCase(), password)) return json({ error: "The username or password is incorrect." }, 401);
	await clearLoginAttempts(clientAddress);
	const token = await createSession();
	cookies.set("oxeenit_admin", token, {
		httpOnly: true,
		sameSite: "strict",
		secure: new URL(request.url).protocol === "https:",
		path: "/",
		maxAge: 28800
	});
	return json({ authenticated: true });
};
// \0virtual:astro:page:src/pages/api/admin/login@_@ts
var page = () => login_exports;
export { page };
