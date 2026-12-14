import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { f as revokeSession } from "./cms-store_sIYTlNs1.mjs";
import { n as isSameOrigin, r as json } from "./http_BVQyARp4.mjs";
// src/pages/api/admin/logout.ts
var logout_exports = /* @__PURE__ */ __exportAll({ POST: () => POST });
var POST = async ({ request, cookies }) => {
	if (!isSameOrigin(request)) return json({ error: "Request origin was not accepted." }, 403);
	await revokeSession(cookies.get("oxeenit_admin")?.value);
	cookies.delete("oxeenit_admin", { path: "/" });
	return json({ authenticated: false });
};
// \0virtual:astro:page:src/pages/api/admin/logout@_@ts
var page = () => logout_exports;
export { page };
