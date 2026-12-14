import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { n as isSameOrigin, r as json } from "./http_BVQyARp4.mjs";
import { h as saveSiteLogo, l as isValidSession } from "./cms-store_sIYTlNs1.mjs";
// src/pages/api/admin/logo.ts
var logo_exports = /* @__PURE__ */ __exportAll({ POST: () => POST });
var maxImageSize = 5242880;
function getImageMimeType(bytes) {
	if (bytes.length >= 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) return "image/png";
	if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
	if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
}
var POST = async ({ request, cookies }) => {
	if (!isSameOrigin(request)) return json({ error: "Request origin was not accepted." }, 403);
	if (!await isValidSession(cookies.get("oxeenit_admin")?.value)) return json({ error: "Sign in to upload an image." }, 401);
	if (Number(request.headers.get("content-length") ?? 0) > 5306880) return json({ error: "Choose an image no larger than 5 MB." }, 413);
	let formData;
	try {
		formData = await request.formData();
	} catch {
		return json({ error: "Choose an image file and try again." }, 400);
	}
	const file = formData.get("image") ?? formData.get("logo");
	if (!(file instanceof File)) return json({ error: "Choose an image file to upload." }, 400);
	if (file.size === 0) return json({ error: "The selected image is empty." }, 400);
	if (file.size > maxImageSize) return json({ error: "Choose an image no larger than 5 MB." }, 413);
	const bytes = new Uint8Array(await file.arrayBuffer());
	const mimeType = getImageMimeType(bytes);
	if (!mimeType) return json({ error: "Use a PNG, JPEG, or WebP image." }, 415);
	const imageSrc = `/api/site-logo/${await saveSiteLogo(mimeType, bytes)}`;
	return json({
		imageSrc,
		logoSrc: imageSrc,
		mimeType
	});
};
// \0virtual:astro:page:src/pages/api/admin/logo@_@ts
var page = () => logo_exports;
export { page };
