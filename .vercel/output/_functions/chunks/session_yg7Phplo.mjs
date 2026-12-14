import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { c as hasAdmin, l as isValidSession, v as getServerSetting } from "./cms-store_sIYTlNs1.mjs";
import { r as json } from "./http_BVQyARp4.mjs";
// src/pages/api/admin/session.ts
var session_exports = /* @__PURE__ */ __exportAll({ GET: () => GET });
var GET = async ({ cookies }) => {
	const setupKey = getServerSetting("ADMIN_SETUP_KEY");
	return json({
		setupRequired: !await hasAdmin(),
		setupAllowed: Boolean(setupKey && setupKey.length >= 24),
		authenticated: await isValidSession(cookies.get("oxeenit_admin")?.value)
	});
};
// \0virtual:astro:page:src/pages/api/admin/session@_@ts
var page = () => session_exports;
export { page };
