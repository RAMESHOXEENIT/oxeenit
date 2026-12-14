import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { timingSafeEqual } from "node:crypto";
import { a as createSession, c as hasAdmin, i as createAdmin, v as getServerSetting } from "./cms-store_sIYTlNs1.mjs";
import { i as readJson, n as isSameOrigin, r as json, t as isRecord } from "./http_BVQyARp4.mjs";
// src/pages/api/admin/setup.ts
var setup_exports = /* @__PURE__ */ __exportAll({ POST: () => POST });
var POST = async ({ request, cookies }) => {
	if (!isSameOrigin(request)) return json({ error: "Request origin was not accepted." }, 403);
	if (await hasAdmin()) return json({ error: "Admin setup has already been completed." }, 409);
	const setupKey = getServerSetting("ADMIN_SETUP_KEY");
	if (!setupKey || setupKey.length < 24) return json({ error: "Set ADMIN_SETUP_KEY to a secret of at least 24 characters before creating the first admin." }, 503);
	const parsed = await readJson(request);
	if (parsed.error || !isRecord(parsed.value)) return json({ error: parsed.error ?? "Invalid request." }, 400);
	const { username: rawUsername, password, setupKey: suppliedKey } = parsed.value;
	if (typeof rawUsername !== "string" || typeof password !== "string" || typeof suppliedKey !== "string") return json({ error: "Username, password, and setup key are required." }, 400);
	const username = rawUsername.trim().toLowerCase();
	if (!/^[a-z0-9._@+-]{3,100}$/.test(username)) return json({ error: "Use a valid username or email address." }, 400);
	if (password.length < 12 || password.length > 200) return json({ error: "Choose a password between 12 and 200 characters." }, 400);
	const expectedKey = Buffer.from(setupKey);
	const actualKey = Buffer.from(suppliedKey);
	if (actualKey.length !== expectedKey.length || !timingSafeEqual(actualKey, expectedKey)) return json({ error: "The setup key is incorrect." }, 403);
	if (!await createAdmin(username, password)) return json({ error: "Admin setup has already been completed." }, 409);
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
// \0virtual:astro:page:src/pages/api/admin/setup@_@ts
var page = () => setup_exports;
export { page };
