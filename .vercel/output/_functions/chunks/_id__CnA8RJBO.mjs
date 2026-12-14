import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { s as getSiteLogo } from "./cms-store_sIYTlNs1.mjs";
// src/pages/api/site-logo/[id].ts
var _id__exports = /* @__PURE__ */ __exportAll({ GET: () => GET });
var GET = async ({ params }) => {
	const id = params.id;
	if (!id || !/^[a-f0-9]{32}$/.test(id)) return new Response(null, { status: 404 });
	const logo = await getSiteLogo(id);
	if (!logo) return new Response(null, { status: 404 });
	return new Response(new Uint8Array(logo.content), { headers: {
		"Cache-Control": "public, max-age=31536000, immutable",
		"Content-Type": logo.mimeType,
		"X-Content-Type-Options": "nosniff"
	} });
};
// \0virtual:astro:page:src/pages/api/site-logo/[id]@_@ts
var page = () => _id__exports;
export { page };
