import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { l as isValidSession, u as listInquiries } from "./cms-store_sIYTlNs1.mjs";
import { r as json } from "./http_BVQyARp4.mjs";
// src/pages/api/admin/inquiries.ts
var inquiries_exports = /* @__PURE__ */ __exportAll({ GET: () => GET });
var pageSize = 25;
var GET = async ({ cookies, url }) => {
	if (!await isValidSession(cookies.get("oxeenit_admin")?.value)) return json({ error: "Sign in to view inquiries." }, 401);
	const beforeValue = url.searchParams.get("before");
	const beforeId = beforeValue === null ? void 0 : Number(beforeValue);
	if (beforeId !== void 0 && (!Number.isSafeInteger(beforeId) || beforeId < 1)) return json({ error: "Inquiry cursor is invalid." }, 400);
	return json(await listInquiries(beforeId, pageSize));
};
// \0virtual:astro:page:src/pages/api/admin/inquiries@_@ts
var page = () => inquiries_exports;
export { page };
