import { n as __exportAll } from "./rolldown-runtime_BuRBZLzk.mjs";
import { p as saveInquiry, t as allowInquirySubmission, v as getServerSetting } from "./cms-store_sIYTlNs1.mjs";
import { i as readJson, n as isSameOrigin, r as json, t as isRecord } from "./http_BVQyARp4.mjs";
// src/pages/api/inquiries.ts
var inquiries_exports = /* @__PURE__ */ __exportAll({ POST: () => POST });
function isValidEmail(value) {
	return value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
}
async function sendFormspreeNotification(submission) {
	const endpoint = getServerSetting("PUBLIC_FORMSPREE_ENDPOINT");
	if (!endpoint) return false;
	let target;
	try {
		target = new URL(endpoint);
	} catch (error) {
		console.error("Invalid Formspree endpoint URL.", error);
		return false;
	}
	if (target.origin !== "https://formspree.io" || !/^\/f\/[A-Za-z0-9]+$/.test(target.pathname)) {
		console.error("Formspree endpoint must use https://formspree.io/f/your-form-id.");
		return false;
	}
	const formData = new FormData();
	for (const [key, value] of Object.entries(submission)) formData.append(key, value);
	try {
		const response = await fetch(target, {
			method: "POST",
			body: formData,
			headers: { Accept: "application/json" },
			signal: AbortSignal.timeout(8e3)
		});
		if (!response.ok) console.error("Formspree rejected an inquiry notification.", response.status);
		return response.ok;
	} catch (error) {
		console.error("Formspree inquiry notification failed.", error);
		return false;
	}
}
var POST = async ({ request, clientAddress }) => {
	if (!isSameOrigin(request)) return json({ error: "Request origin was not accepted." }, 403);
	if (!await allowInquirySubmission(clientAddress)) return json({ error: "Too many inquiries were submitted. Please wait a while and try again." }, 429);
	const parsed = await readJson(request);
	if (parsed.error || !isRecord(parsed.value)) return json({ error: parsed.error ?? "Invalid inquiry." }, 400);
	const body = parsed.value;
	const name = typeof body.name === "string" ? body.name.trim() : "";
	const email = typeof body.email === "string" ? body.email.trim() : "";
	const company = typeof body.company === "string" ? body.company.trim() : "";
	const service = typeof body.service === "string" ? body.service.trim() : "";
	const message = typeof body.message === "string" ? body.message.trim() : "";
	if (!name || name.length > 150) return json({ error: "Enter your name (up to 150 characters)." }, 400);
	if (!isValidEmail(email)) return json({ error: "Enter a valid email address." }, 400);
	if (company.length > 200) return json({ error: "Company name must be 200 characters or fewer." }, 400);
	if (service.length > 150) return json({ error: "Service selection is too long." }, 400);
	if (!message || message.length > 5e3) return json({ error: "Enter a message of up to 5,000 characters." }, 400);
	const submission = {
		name,
		email,
		company,
		service,
		message
	};
	await saveInquiry(submission);
	const emailNotificationSent = await sendFormspreeNotification(submission);
	return json({
		saved: true,
		emailNotificationSent
	}, 201);
};
// \0virtual:astro:page:src/pages/api/inquiries@_@ts
var page = () => inquiries_exports;
export { page };
