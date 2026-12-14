import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { g as siteContentUpdatedAt, l as isValidSession, m as saveSiteContent, o as getSiteContent } from "./cms-store_sIYTlNs1.mjs";
import { i as readJson, n as isSameOrigin, r as json, t as isRecord } from "./http_BVQyARp4.mjs";
// src/pages/api/admin/content.ts
var content_exports = /* @__PURE__ */ __exportAll({
	GET: () => GET,
	PUT: () => PUT
});
var GET = async ({ cookies }) => {
	if (!await isValidSession(cookies.get("oxeenit_admin")?.value)) return json({ error: "Sign in to edit site content." }, 401);
	return json({
		content: await getSiteContent(),
		updatedAt: await siteContentUpdatedAt()
	});
};
var PUT = async ({ request, cookies }) => {
	if (!isSameOrigin(request)) return json({ error: "Request origin was not accepted." }, 403);
	if (!await isValidSession(cookies.get("oxeenit_admin")?.value)) return json({ error: "Sign in to edit site content." }, 401);
	const parsed = await readJson(request);
	if (parsed.error || !isRecord(parsed.value)) return json({ error: parsed.error ?? "Invalid request." }, 400);
	if (!await saveSiteContent(parsed.value.content)) return json({ error: "Content did not match the site schema. Review the field values and try again." }, 400);
	return json({
		saved: true,
		updatedAt: await siteContentUpdatedAt()
	});
};
// \0virtual:astro:page:src/pages/api/admin/content@_@ts
var page = () => content_exports;
export { page };
