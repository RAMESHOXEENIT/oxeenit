import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
// src/lib/server-env.ts
function getServerSetting(name) {
	const runtimeValue = process.env[name];
	if (runtimeValue) return runtimeValue;
	return Object.assign({
		"ASSETS_PREFIX": void 0,
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"PUBLIC_FORMSPREE_ENDPOINT": "https://formspree.io/f/xyewrape",
		"SITE": void 0,
		"SSR": true
	}, {}).DEV ? Object.assign({
		"ASSETS_PREFIX": void 0,
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"PUBLIC_FORMSPREE_ENDPOINT": "https://formspree.io/f/xyewrape",
		"SITE": void 0,
		"SSR": true
	}, {})[name] : void 0;
}
// src/lib/site-content.ts
var defaultSiteContent = {
	meta: {
		title: "OxeenIT | AI-First Business Technology Partner",
		description: "OxeenIT helps businesses modernize operations with AI, automation, custom software and connected business systems."
	},
	branding: {
		logoSrc: "/oxeenit-logo.webp",
		logoAlt: "OxeenIT",
		navigation: [
			{
				label: "About",
				href: "#about"
			},
			{
				label: "Services",
				href: "#services"
			},
			{
				label: "Industries",
				href: "#industries"
			},
			{
				label: "Our Process",
				href: "#process"
			},
			{
				label: "Contact",
				href: "#contact"
			}
		],
		headerCta: "Let's talk",
		offerMessage: "Want to move your business forward?",
		navigationLabel: "Main navigation",
		menuOpenLabel: "Open navigation",
		menuCloseLabel: "Close navigation"
	},
	hero: {
		eyebrow: "AI-first business technology partner",
		titleStart: "Make technology work",
		titleHighlight: "smarter.",
		titleEnd: "Make business move faster.",
		description: "We help ambitious businesses turn complex challenges into intelligent solutions — combining AI, automation, custom software and connected business systems.",
		primaryCta: "Discuss your project",
		secondaryCta: "Explore our solutions",
		noteLead: "Think strategically.",
		noteText: "Build intelligently. Scale confidently.",
		formEyebrow: "Project inquiry",
		visualLabel: "Connected business technology capabilities",
		illustrationLabel: "Connected business system illustration",
		imageSrc: "/contractor-banner.png",
		imageAlt: "Animated contractor holding a mobile phone",
		coreSymbol: "✳",
		nodes: [
			{
				icon: "◈",
				title: "AI Agents",
				description: "Intelligent operations"
			},
			{
				icon: "⌘",
				title: "Integrations",
				description: "Connected systems"
			},
			{
				icon: "▤",
				title: "Business Data",
				description: "Insights and decisions"
			},
			{
				icon: "↗",
				title: "Automation",
				description: "Workflows that scale"
			}
		]
	},
	trust: {
		label: "Technology capabilities",
		items: [
			"AI & LLMs",
			"Custom Software",
			"CRM & Automation",
			"Cloud & APIs",
			"Business Intelligence"
		]
	},
	brandTrust: {
		label: "Recent brands we've worked with",
		ariaLabel: "Recent client brands",
		items: [
			{
				logoSrc: "",
				logoAlt: "HULK Electrical"
			},
			{
				logoSrc: "",
				logoAlt: "Bradford Carpentry"
			},
			{
				logoSrc: "",
				logoAlt: "Tony's Mobile Roadworthys"
			},
			{
				logoSrc: "",
				logoAlt: "HST Construction"
			},
			{
				logoSrc: "",
				logoAlt: "Infinite Pools & Landscapes"
			},
			{
				logoSrc: "",
				logoAlt: "Apex Systems"
			},
			{
				logoSrc: "",
				logoAlt: "Zenith Health"
			},
			{
				logoSrc: "",
				logoAlt: "Meridian Retail"
			},
			{
				logoSrc: "",
				logoAlt: "ClearView Logistics"
			},
			{
				logoSrc: "",
				logoAlt: "Nova Finance"
			},
			{
				logoSrc: "",
				logoAlt: "Pulse Marketing"
			},
			{
				logoSrc: "",
				logoAlt: "Ironclad Security"
			}
		]
	},
	portfolio: {
		eyebrow: "Selected work",
		title: "Websites built to make a great first impression",
		description: "Explore a few healthcare and wellness experiences across desktop and mobile.",
		ariaLabel: "Selected healthcare and wellness websites",
		visitLabel: "Visit",
		cta: "Have a project in mind?",
		items: [
			{
				title: "Ft. Campbell Chiropractic",
				category: "Chiropractic",
				location: "Clarksville, Tennessee",
				url: "https://ftcampbellchiro.com/",
				previewImage: "",
				previewImageAlt: "",
				previewEyebrow: "",
				previewHeadline: "",
				previewCta: ""
			},
			{
				title: "Brittian Chiropractic Center",
				category: "Chiropractic",
				location: "North Carolina & Georgia",
				url: "https://www.brittianchiropracticcenter.com/",
				previewImage: "",
				previewImageAlt: "",
				previewEyebrow: "",
				previewHeadline: "",
				previewCta: ""
			},
			{
				title: "Life Coach Jacquelyn",
				category: "Wellness coaching",
				location: "Virtual · United States",
				url: "https://www.lifecoachjacquelyn.com/",
				previewImage: "https://images.squarespace-cdn.com/content/v1/62863c9617ff545466f47566/1f7bc178-042b-4fbf-a86b-5fd700eb7ad0/Group+263.png",
				previewImageAlt: "Life Coach Jacquelyn website preview",
				previewEyebrow: "PERSONALIZED ADHD COACHING",
				previewHeadline: "Support that works with your brain",
				previewCta: "Book a free discovery call"
			},
			{
				title: "ClinicMaster Skincare",
				category: "Skincare",
				location: "Healthcare website demo",
				url: "https://clinicmaster.dexignzone.com/tailwind/skincare/?storefront=envato-elements&data-direction=ltr",
				previewImage: "",
				previewImageAlt: "",
				previewEyebrow: "",
				previewHeadline: "",
				previewCta: ""
			},
			{
				title: "Yogastic",
				category: "Yoga & fitness",
				location: "Wellness website demo",
				url: "https://html.designingmedia.com/yogastic/?storefront=envato-elements",
				previewImage: "",
				previewImageAlt: "",
				previewEyebrow: "",
				previewHeadline: "",
				previewCta: ""
			}
		]
	},
	testimonials: {
		title: "What our clients say",
		ariaLabel: "Client testimonials",
		previousLabel: "Previous testimonials",
		nextLabel: "Next testimonials",
		dotsLabel: "Choose testimonial",
		startLabel: "Start with testimonial",
		items: [
			{
				rating: "★★★★★",
				ratingLabel: "5 out of 5 stars",
				quote: "“The new system made our customer follow-up faster and gave our team a clear view of every opportunity.”",
				attribution: "Operations Director"
			},
			{
				rating: "★★★★★",
				ratingLabel: "5 out of 5 stars",
				quote: "“A polished, reliable solution that now supports the way our business actually works.”",
				attribution: "Business Owner"
			},
			{
				rating: "★★★★★",
				ratingLabel: "5 out of 5 stars",
				quote: "“OxeenIT understood the challenge quickly and delivered a platform our team could use from day one.”",
				attribution: "Sales Manager"
			}
		]
	},
	about: {
		eyebrow: "Beyond conventional development",
		title: "We don't just build software. We solve business problems.",
		paragraphs: ["OxeenIT partners with businesses to identify operational challenges, design the right technology strategy and deliver solutions that create measurable value.", "From AI-powered workflows to custom enterprise applications, we bring business understanding and engineering expertise together — from the first conversation through ongoing optimization."],
		points: [
			"Business-first discovery and solution architecture",
			"AI-assisted engineering with human-led quality control",
			"Integration with your existing platforms and systems",
			"Long-term technical support and optimization"
		],
		cta: "Talk to our team",
		architectureTitle: "How we connect your business",
		architectureLabel: "Business system map",
		architectureStatus: "Connected",
		approachLabel: "Our approach",
		approachTitle: "Business-first delivery",
		approachDetailsLabel: "View our approach",
		layers: [
			{
				title: "Customer Experience",
				description: "Websites · Portals · Mobile applications"
			},
			{
				title: "AI & Intelligence Layer",
				description: "LLMs · Agents · Knowledge assistants"
			},
			{
				title: "Automation & Integrations",
				description: "CRM · APIs · Workflows · Webhooks"
			},
			{
				title: "Data & Infrastructure",
				description: "Databases · Cloud · Security · Monitoring"
			}
		],
		architectureNote: "A connected technology ecosystem designed around your business — not disconnected tools."
	},
	services: {
		eyebrow: "What we do",
		title: "Technology solutions built around your business.",
		description: "From intelligent automation to full-scale application development, we help you make the right technology investments and put them to work.",
		items: [
			{
				icon: "✳",
				title: "AI Agents & Automation",
				description: "Deploy AI receptionists, conversational agents and intelligent workflows to handle repetitive tasks, qualify leads and improve customer experiences.",
				link: "Explore AI solutions"
			},
			{
				icon: "▣",
				title: "Custom Software & SaaS",
				description: "Build scalable web applications, customer portals, internal tools and SaaS products designed around your unique business requirements.",
				link: "Explore development"
			},
			{
				icon: "⌘",
				title: "CRM & System Integration",
				description: "Connect GoHighLevel, HubSpot, Shopify, WordPress and your business tools through reliable APIs and automated workflows.",
				link: "Connect your systems"
			},
			{
				icon: "◫",
				title: "AI Knowledge & RAG",
				description: "Make your business knowledge accessible through intelligent assistants, document search and context-aware AI applications.",
				link: "Build AI knowledge systems"
			},
			{
				icon: "▥",
				title: "Data & Business Intelligence",
				description: "Transform disconnected business data into actionable insights through custom dashboards, reporting and analytics automation.",
				link: "Improve visibility"
			},
			{
				icon: "⬡",
				title: "Technology Consulting",
				description: "Evaluate your technology landscape, identify opportunities, plan modernization and build a practical roadmap for digital transformation.",
				link: "Plan your roadmap"
			}
		]
	},
	industries: {
		eyebrow: "Who we help",
		title: "Practical technology for real-world industries.",
		description: "We focus on business processes, customer experience and operational efficiency — adapting technology to the way each industry works.",
		items: [
			{
				icon: "✚",
				title: "Healthcare & Clinics",
				description: "Appointment workflows, patient communication and AI-assisted front-desk operations."
			},
			{
				icon: "▤",
				title: "Professional Services",
				description: "Lead management, client onboarding, follow-ups and operational automation."
			},
			{
				icon: "◈",
				title: "Marketing Agencies",
				description: "White-label CRM systems, reporting, campaign integrations and workflow automation."
			},
			{
				icon: "▦",
				title: "E-commerce & Retail",
				description: "Store integrations, order workflows, customer experience and custom applications."
			}
		]
	},
	process: {
		eyebrow: "Our approach",
		title: "From business challenge to working solution.",
		description: "A transparent process that keeps business goals, technical quality and measurable outcomes at the centre.",
		steps: [
			{
				label: "01 / DISCOVER",
				title: "Understand the business",
				description: "We assess your current processes, challenges, users and business objectives before recommending technology."
			},
			{
				label: "02 / DESIGN",
				title: "Architect the solution",
				description: "We define the technical architecture, integrations, implementation scope, timeline and success measures."
			},
			{
				label: "03 / BUILD",
				title: "Develop and validate",
				description: "We use modern engineering and AI-assisted development, backed by testing, reviews and quality assurance."
			},
			{
				label: "04 / OPTIMIZE",
				title: "Deploy and improve",
				description: "We launch, monitor and refine the solution as your business and operational needs evolve."
			}
		]
	},
	highlight: {
		title: "Your next business advantage could be AI.",
		description: "Let's identify where automation, intelligent software or better integrations can make the biggest difference.",
		cta: "Book a consultation"
	},
	faq: {
		eyebrow: "Frequently asked questions",
		title: "Questions before getting started?",
		description: "A few things businesses often want to understand before beginning a technology project.",
		items: [
			{
				question: "Can you work with our existing software and systems?",
				answer: "Yes. We can assess your current platforms and explore API integrations, workflow automation, data synchronization and modernization without unnecessarily replacing systems that already work."
			},
			{
				question: "Do you build custom AI agents for businesses?",
				answer: "Yes. We can design AI agents for customer inquiries, voice interactions, knowledge retrieval, lead qualification and business workflows, with appropriate safeguards and human oversight."
			},
			{
				question: "Can you develop a complete SaaS application?",
				answer: "We can support discovery, product planning, UI/UX, frontend and backend engineering, database design, integrations, deployment and ongoing maintenance."
			},
			{
				question: "Do you offer dedicated development teams?",
				answer: "Yes. We can discuss dedicated development resources and technical support based on your project requirements, technology stack and engagement model."
			},
			{
				question: "How do we get started?",
				answer: "Share your business challenge or project idea. We will discuss the requirements and determine the appropriate discovery, technical assessment and implementation approach."
			}
		]
	},
	contact: {
		eyebrow: "Let's build something better",
		title: "Tell us what your business needs.",
		description: "Whether you are exploring AI, modernizing existing systems or developing a new product, let's discuss a practical way forward.",
		emailLabel: "Email us",
		email: "info@oxeenit.com",
		indiaLabel: "India",
		indiaPhone: "+91 8968 900775",
		usLabel: "United States",
		usPhone: "+1 214 295 7199",
		officeLabel: "Office",
		office: "IT Park, Panchkula, Haryana, India",
		regionsLabel: "Working with clients",
		regions: "USA · UK · Australia · India",
		formTitle: "Start a conversation",
		formDescription: "Tell us a little about your project. Our team will get in touch.",
		nameLabel: "Your name *",
		namePlaceholder: "Full name",
		emailFieldLabel: "Business email *",
		emailPlaceholder: "you@company.com",
		companyLabel: "Company",
		companyPlaceholder: "Company name",
		serviceLabel: "What do you need?",
		serviceOptions: [
			"AI Agents & Automation",
			"Custom Software & SaaS",
			"CRM & System Integration",
			"AI Knowledge & RAG",
			"Data & Business Intelligence",
			"Technology Consulting",
			"Dedicated Development Team",
			"Other"
		],
		messageLabel: "Tell us about your challenge *",
		messagePlaceholder: "What are you trying to achieve?",
		submitLabel: "Send inquiry",
		privacyNote: "Your inquiry is stored securely for the OxeenIT team. The team may also be notified by email.",
		sendingMessage: "Sending your inquiry…",
		failureMessage: "We could not save your inquiry. Please try again.",
		successMessage: "Thank you. Your inquiry was received and the team was notified.",
		successStoredMessage: "Thank you. Your inquiry was received and is available to our team.",
		networkErrorMessage: "A network error prevented your inquiry from being saved. Please try again."
	},
	footer: {
		tagline: "Business-first technology. AI-powered possibilities. Engineering built for what comes next.",
		groups: [
			{
				title: "Explore",
				links: [
					{
						label: "About OxeenIT",
						href: "#about"
					},
					{
						label: "Our Services",
						href: "#services"
					},
					{
						label: "Industries",
						href: "#industries"
					},
					{
						label: "Our Process",
						href: "#process"
					}
				]
			},
			{
				title: "Solutions",
				links: [
					{
						label: "AI Automation",
						href: "#services"
					},
					{
						label: "Custom Software",
						href: "#services"
					},
					{
						label: "CRM Integration",
						href: "#services"
					},
					{
						label: "Technology Consulting",
						href: "#services"
					}
				]
			},
			{
				title: "Get in touch",
				links: [
					{
						label: "info@oxeenit.com",
						href: "mailto:info@oxeenit.com"
					},
					{
						label: "+91 8968 900775",
						href: "tel:+918968900775"
					},
					{
						label: "+1 214 295 7199",
						href: "tel:+12142957199"
					},
					{
						label: "Start a project ↗",
						href: "#contact"
					}
				]
			}
		],
		copyright: "© 2026 OxeenIT Pro Pvt. Ltd. All rights reserved."
	}
};
function isSafeUrl(value) {
	return /^(#|\/(?!\/)|https:\/\/|mailto:|tel:)/i.test(value);
}
function isSafeImageSource(value) {
	return /^(\/(?!\/)|https:\/\/)/i.test(value);
}
function matchesSchema(value, schema, key = "", path = []) {
	if (typeof schema === "string") {
		if (typeof value !== "string" || value.length > 3e3) return false;
		if (key === "url") return /^https:\/\//i.test(value);
		if (key === "previewImage") return value === "" || isSafeImageSource(value);
		if (key === "logoSrc") return path[0] === "brandTrust" && path[1] === "items" ? value === "" || isSafeImageSource(value) : isSafeImageSource(value);
		if (key === "imageSrc") return isSafeImageSource(value);
		return key === "href" ? isSafeUrl(value) : true;
	}
	if (Array.isArray(schema)) {
		if (!Array.isArray(value) || value.length > 30) return false;
		const itemSchema = schema[0];
		return itemSchema === void 0 ? value.length === 0 : value.every((item, index) => matchesSchema(item, itemSchema, "", [...path, index]));
	}
	if (typeof schema === "object" && schema !== null) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const schemaKeys = Object.keys(schema);
		const valueKeys = Object.keys(value);
		if (schemaKeys.length !== valueKeys.length || !schemaKeys.every((schemaKey) => valueKeys.includes(schemaKey))) return false;
		return schemaKeys.every((schemaKey) => matchesSchema(value[schemaKey], schema[schemaKey], schemaKey, [...path, schemaKey]));
	}
	return false;
}
function isValidSiteContent(value) {
	return matchesSchema(value, defaultSiteContent);
}
// src/lib/cms-store.ts
var tursoUrl = getServerSetting("TURSO_DATABASE_URL");
var tursoAuthToken = getServerSetting("TURSO_AUTH_TOKEN");
if (Boolean(tursoUrl) !== Boolean(tursoAuthToken)) throw new Error("Configure both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to use Turso.");
if (process.env.VERCEL && !tursoUrl) throw new Error("Configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for persistent Vercel storage.");
var useTurso = Boolean(tursoUrl && tursoAuthToken);
var database = (() => {
	if (useTurso && tursoUrl && tursoAuthToken) return createClient({
		url: tursoUrl,
		authToken: tursoAuthToken
	});
	const databasePath = resolve(getServerSetting("CONTENT_DB_PATH") || "data/oxeenit.sqlite");
	mkdirSync(dirname(databasePath), { recursive: true });
	return createClient({ url: pathToFileURL(databasePath).href });
})();
var sessionLifetime = 288e5;
var attemptWindow = 9e5;
var maxAttempts = 8;
var inquiryWindow = 9e5;
var maxInquiryAttempts = 5;
var databaseInitialization;
function initializeDatabase() {
	databaseInitialization ??= (async () => {
		if (!useTurso) await database.execute("PRAGMA journal_mode = WAL");
		await database.execute(`
			CREATE TABLE IF NOT EXISTS site_content (
				id INTEGER PRIMARY KEY CHECK (id = 1),
				content TEXT NOT NULL,
				updated_at TEXT NOT NULL
			)
		`);
		await database.execute(`
			CREATE TABLE IF NOT EXISTS admin_user (
				id INTEGER PRIMARY KEY CHECK (id = 1),
				username TEXT NOT NULL UNIQUE,
				salt TEXT NOT NULL,
				password_hash TEXT NOT NULL,
				created_at TEXT NOT NULL
			)
		`);
		await database.execute(`
			CREATE TABLE IF NOT EXISTS site_logo (
				id TEXT PRIMARY KEY,
				mime_type TEXT NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp')),
				content BLOB NOT NULL,
				created_at TEXT NOT NULL
			)
		`);
		await database.execute(`
			CREATE TABLE IF NOT EXISTS inquiry (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				name TEXT NOT NULL,
				email TEXT NOT NULL,
				company TEXT NOT NULL DEFAULT '',
				service TEXT NOT NULL DEFAULT '',
				message TEXT NOT NULL,
				created_at TEXT NOT NULL
			)
		`);
		await database.execute(`
			CREATE TABLE IF NOT EXISTS admin_session (
				token_hash TEXT PRIMARY KEY,
				expires_at INTEGER NOT NULL
			)
		`);
		await database.execute(`
			CREATE TABLE IF NOT EXISTS request_attempt (
				bucket TEXT NOT NULL,
				client_address TEXT NOT NULL,
				count INTEGER NOT NULL,
				reset_at INTEGER NOT NULL,
				PRIMARY KEY (bucket, client_address)
			)
		`);
		await database.execute({
			sql: "INSERT OR IGNORE INTO site_content (id, content, updated_at) VALUES (1, ?, ?)",
			args: [JSON.stringify(defaultSiteContent), (/* @__PURE__ */ new Date()).toISOString()]
		});
	})();
	return databaseInitialization;
}
function readString(value, column) {
	if (typeof value !== "string") throw new Error(`The database returned an invalid ${column} value.`);
	return value;
}
function readNumber(value, column) {
	if (typeof value === "number" && Number.isSafeInteger(value)) return value;
	if (typeof value === "bigint" && value >= BigInt(Number.MIN_SAFE_INTEGER) && value <= BigInt(Number.MAX_SAFE_INTEGER)) return Number(value);
	throw new Error(`The database returned an invalid ${column} value.`);
}
function addMissingContentDefaults(defaultValue, savedValue) {
	if (savedValue === void 0) return defaultValue;
	if (Array.isArray(defaultValue)) return savedValue;
	if (typeof defaultValue !== "object" || defaultValue === null) return savedValue;
	if (typeof savedValue !== "object" || savedValue === null || Array.isArray(savedValue)) return savedValue;
	const savedObject = savedValue;
	const merged = { ...savedObject };
	for (const [key, defaultChild] of Object.entries(defaultValue)) merged[key] = addMissingContentDefaults(defaultChild, savedObject[key]);
	return merged;
}
function migrateBrandTrustItems(value) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
	const content = value;
	const brandTrust = content["brandTrust"];
	if (typeof brandTrust !== "object" || brandTrust === null || Array.isArray(brandTrust)) return value;
	const items = brandTrust["items"];
	if (!Array.isArray(items)) return value;
	return {
		...content,
		brandTrust: {
			...brandTrust,
			items: items.map((item) => {
				if (typeof item !== "object" || item === null || Array.isArray(item)) return item;
				const brand = item;
				if ("logoSrc" in brand || !("name" in brand) || !("specialty" in brand)) return item;
				return {
					logoSrc: "",
					logoAlt: [brand["name"], brand["specialty"]].filter((part) => typeof part === "string" && part.length > 0).join(" ")
				};
			})
		}
	};
}
async function getSiteContent() {
	await initializeDatabase();
	const row = (await database.execute("SELECT content FROM site_content WHERE id = 1")).rows[0];
	if (!row) throw new Error("The site content row is missing from the database.");
	const parsed = migrateBrandTrustItems(JSON.parse(readString(row["content"], "site content")));
	const content = addMissingContentDefaults(defaultSiteContent, parsed);
	if (!isValidSiteContent(content)) throw new Error("The saved site content is invalid. Restore a valid content document in the admin dashboard.");
	if (JSON.stringify(parsed) !== JSON.stringify(content)) await database.execute({
		sql: "UPDATE site_content SET content = ?, updated_at = ? WHERE id = 1",
		args: [JSON.stringify(content), (/* @__PURE__ */ new Date()).toISOString()]
	});
	return content;
}
async function saveSiteContent(content) {
	if (!isValidSiteContent(content)) return false;
	await initializeDatabase();
	return (await database.execute({
		sql: "UPDATE site_content SET content = ?, updated_at = ? WHERE id = 1",
		args: [JSON.stringify(content), (/* @__PURE__ */ new Date()).toISOString()]
	})).rowsAffected === 1;
}
async function siteContentUpdatedAt() {
	await initializeDatabase();
	const row = (await database.execute("SELECT updated_at FROM site_content WHERE id = 1")).rows[0];
	if (!row) throw new Error("The site content row is missing from the database.");
	return readString(row["updated_at"], "content update time");
}
async function saveSiteLogo(mimeType, content) {
	await initializeDatabase();
	const id = randomBytes(16).toString("hex");
	await database.execute({
		sql: "INSERT INTO site_logo (id, mime_type, content, created_at) VALUES (?, ?, ?, ?)",
		args: [
			id,
			mimeType,
			content,
			(/* @__PURE__ */ new Date()).toISOString()
		]
	});
	return id;
}
async function getSiteLogo(id) {
	await initializeDatabase();
	const row = (await database.execute({
		sql: "SELECT mime_type, content FROM site_logo WHERE id = ?",
		args: [id]
	})).rows[0];
	if (!row) return void 0;
	const storedContent = row["content"];
	const content = storedContent instanceof Uint8Array ? storedContent : storedContent instanceof ArrayBuffer ? new Uint8Array(storedContent) : void 0;
	if (!content) throw new Error("The database returned an invalid uploaded image.");
	return {
		mimeType: readString(row["mime_type"], "uploaded image type"),
		content
	};
}
async function saveInquiry(submission) {
	await initializeDatabase();
	return readNumber((await database.execute({
		sql: `INSERT INTO inquiry (name, email, company, service, message, created_at)
			VALUES (?, ?, ?, ?, ?, ?)`,
		args: [
			submission.name,
			submission.email,
			submission.company,
			submission.service,
			submission.message,
			(/* @__PURE__ */ new Date()).toISOString()
		]
	})).lastInsertRowid, "inquiry id");
}
async function listInquiries(beforeId, limit = 25) {
	await initializeDatabase();
	const rows = beforeId === void 0 ? await database.execute({
		sql: `SELECT id, name, email, company, service, message, created_at
				FROM inquiry ORDER BY id DESC LIMIT ?`,
		args: [limit + 1]
	}) : await database.execute({
		sql: `SELECT id, name, email, company, service, message, created_at
				FROM inquiry WHERE id < ? ORDER BY id DESC LIMIT ?`,
		args: [beforeId, limit + 1]
	});
	const countRow = (await database.execute("SELECT COUNT(*) AS count FROM inquiry")).rows[0];
	if (!countRow) throw new Error("Could not count stored inquiries.");
	return {
		inquiries: rows.rows.slice(0, limit).map((row) => ({
			id: readNumber(row["id"], "inquiry id"),
			name: readString(row["name"], "inquiry name"),
			email: readString(row["email"], "inquiry email"),
			company: readString(row["company"], "inquiry company"),
			service: readString(row["service"], "inquiry service"),
			message: readString(row["message"], "inquiry message"),
			createdAt: readString(row["created_at"], "inquiry creation time")
		})),
		hasMore: rows.rows.length > limit,
		total: readNumber(countRow["count"], "inquiry count")
	};
}
async function allowAttempt(bucket, clientAddress, window, maximum) {
	await initializeDatabase();
	const now = Date.now();
	await database.execute({
		sql: "DELETE FROM request_attempt WHERE reset_at <= ?",
		args: [now]
	});
	await database.execute({
		sql: `INSERT INTO request_attempt (bucket, client_address, count, reset_at)
			VALUES (?, ?, 1, ?)
			ON CONFLICT (bucket, client_address) DO UPDATE SET count = count + 1`,
		args: [
			bucket,
			clientAddress,
			now + window
		]
	});
	const row = (await database.execute({
		sql: "SELECT count FROM request_attempt WHERE bucket = ? AND client_address = ?",
		args: [bucket, clientAddress]
	})).rows[0];
	if (!row) throw new Error("Could not record the request limit.");
	return readNumber(row["count"], "request count") <= maximum;
}
function allowInquirySubmission(clientAddress) {
	return allowAttempt("inquiry", clientAddress, inquiryWindow, maxInquiryAttempts);
}
async function hasAdmin() {
	await initializeDatabase();
	return (await database.execute("SELECT 1 FROM admin_user WHERE id = 1")).rows.length > 0;
}
async function createAdmin(username, password) {
	if (await hasAdmin()) return false;
	const salt = randomBytes(16).toString("hex");
	const passwordHash = scryptSync(password, salt, 64).toString("hex");
	try {
		await database.execute({
			sql: "INSERT INTO admin_user (id, username, salt, password_hash, created_at) VALUES (1, ?, ?, ?, ?)",
			args: [
				username,
				salt,
				passwordHash,
				(/* @__PURE__ */ new Date()).toISOString()
			]
		});
		return true;
	} catch (error) {
		if (await hasAdmin()) return false;
		throw error;
	}
}
async function resetAdminPassword(username, password) {
	await initializeDatabase();
	const row = (await database.execute("SELECT username FROM admin_user WHERE id = 1")).rows[0];
	if (!row || readString(row["username"], "admin username") !== username) return false;
	const salt = randomBytes(16).toString("hex");
	const passwordHash = scryptSync(password, salt, 64).toString("hex");
	await database.execute({
		sql: "UPDATE admin_user SET salt = ?, password_hash = ? WHERE id = 1",
		args: [salt, passwordHash]
	});
	await database.execute("DELETE FROM admin_session");
	await database.execute({
		sql: "DELETE FROM request_attempt WHERE bucket = 'login'",
		args: []
	});
	return true;
}
async function verifyAdmin(username, password) {
	await initializeDatabase();
	const row = (await database.execute("SELECT username, salt, password_hash FROM admin_user WHERE id = 1")).rows[0];
	if (!row || readString(row["username"], "admin username") !== username) return false;
	const salt = readString(row["salt"], "admin password salt");
	const savedHash = Buffer.from(readString(row["password_hash"], "admin password hash"), "hex");
	const candidateHash = scryptSync(password, salt, 64);
	return candidateHash.length === savedHash.length && timingSafeEqual(candidateHash, savedHash);
}
function hashSessionToken(token) {
	return createHash("sha256").update(token).digest("hex");
}
async function createSession() {
	await initializeDatabase();
	const token = randomBytes(32).toString("base64url");
	await database.execute({
		sql: "INSERT INTO admin_session (token_hash, expires_at) VALUES (?, ?)",
		args: [hashSessionToken(token), Date.now() + sessionLifetime]
	});
	return token;
}
async function isValidSession(token) {
	if (!token) return false;
	await initializeDatabase();
	const tokenHash = hashSessionToken(token);
	const row = (await database.execute({
		sql: "SELECT expires_at FROM admin_session WHERE token_hash = ?",
		args: [tokenHash]
	})).rows[0];
	if (!row) return false;
	if (readNumber(row["expires_at"], "admin session expiry") > Date.now()) return true;
	await database.execute({
		sql: "DELETE FROM admin_session WHERE token_hash = ?",
		args: [tokenHash]
	});
	return false;
}
async function revokeSession(token) {
	if (!token) return;
	await initializeDatabase();
	await database.execute({
		sql: "DELETE FROM admin_session WHERE token_hash = ?",
		args: [hashSessionToken(token)]
	});
}
function allowLoginAttempt(ipAddress) {
	return allowAttempt("login", ipAddress, attemptWindow, maxAttempts);
}
async function clearLoginAttempts(ipAddress) {
	await initializeDatabase();
	await database.execute({
		sql: "DELETE FROM request_attempt WHERE bucket = ? AND client_address = ?",
		args: ["login", ipAddress]
	});
}
export { verifyAdmin as _, createSession as a, hasAdmin as c, resetAdminPassword as d, revokeSession as f, siteContentUpdatedAt as g, saveSiteLogo as h, createAdmin as i, isValidSession as l, saveSiteContent as m, allowLoginAttempt as n, getSiteContent as o, saveInquiry as p, clearLoginAttempts as r, getSiteLogo as s, allowInquirySubmission as t, listInquiries as u, getServerSetting as v };
