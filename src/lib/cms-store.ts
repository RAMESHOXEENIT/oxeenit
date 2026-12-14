import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { getServerSetting } from './server-env';
import { defaultSiteContent, isValidFormspreeEndpoint, isValidSiteContent, type SiteContent } from './site-content';

export interface InquirySubmission {
	name: string;
	email: string;
	company: string;
	service: string;
	message: string;
}

export interface Inquiry extends InquirySubmission {
	id: number;
	createdAt: string;
}

const tursoUrl = getServerSetting('TURSO_DATABASE_URL');
const tursoAuthToken = getServerSetting('TURSO_AUTH_TOKEN');
if (Boolean(tursoUrl) !== Boolean(tursoAuthToken)) {
	throw new Error('Configure both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to use Turso.');
}
const useTurso = Boolean(tursoUrl && tursoAuthToken);
const database = (() => {
	if (useTurso && tursoUrl && tursoAuthToken) return createClient({ url: tursoUrl, authToken: tursoAuthToken });
	const databasePath = resolve(getServerSetting('CONTENT_DB_PATH') || 'data/oxeenit.sqlite');
	mkdirSync(dirname(databasePath), { recursive: true });
	return createClient({ url: pathToFileURL(databasePath).href });
})();

function getLegacyFormspreeEndpoint(): string {
	const endpoint = getServerSetting('PUBLIC_FORMSPREE_ENDPOINT') ?? '';
	if (isValidFormspreeEndpoint(endpoint)) return endpoint;
	if (endpoint) console.error('Ignoring invalid PUBLIC_FORMSPREE_ENDPOINT. Set a valid Formspree URL in Admin → Contact.');
	return '';
}

const sessionLifetime = 8 * 60 * 60 * 1000;
const attemptWindow = 15 * 60 * 1000;
const maxAttempts = 8;
const inquiryWindow = 15 * 60 * 1000;
const maxInquiryAttempts = 5;
let databaseInitialization: Promise<void> | undefined;

function initializeDatabase(): Promise<void> {
	databaseInitialization ??= (async () => {
		if (!useTurso) await database.execute('PRAGMA journal_mode = WAL');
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
			sql: 'INSERT OR IGNORE INTO site_content (id, content, updated_at) VALUES (1, ?, ?)',
			args: [JSON.stringify({
				...defaultSiteContent,
				contact: {
					...defaultSiteContent.contact,
					formspreeEndpoint: getLegacyFormspreeEndpoint(),
				},
			}), new Date().toISOString()],
		});
	})();
	return databaseInitialization;
}

function readString(value: unknown, column: string): string {
	if (typeof value !== 'string') throw new Error(`The database returned an invalid ${column} value.`);
	return value;
}

function readNumber(value: unknown, column: string): number {
	if (typeof value === 'number' && Number.isSafeInteger(value)) return value;
	if (typeof value === 'bigint' && value >= BigInt(Number.MIN_SAFE_INTEGER) && value <= BigInt(Number.MAX_SAFE_INTEGER)) {
		return Number(value);
	}
	throw new Error(`The database returned an invalid ${column} value.`);
}

function addMissingContentDefaults(defaultValue: unknown, savedValue: unknown): unknown {
	if (savedValue === undefined) return defaultValue;
	if (Array.isArray(defaultValue)) return savedValue;
	if (typeof defaultValue !== 'object' || defaultValue === null) return savedValue;
	if (typeof savedValue !== 'object' || savedValue === null || Array.isArray(savedValue)) return savedValue;

	const savedObject = savedValue as Record<string, unknown>;
	const merged: Record<string, unknown> = { ...savedObject };
	for (const [key, defaultChild] of Object.entries(defaultValue)) {
		merged[key] = addMissingContentDefaults(defaultChild, savedObject[key]);
	}
	return merged;
}

function migrateLegacyContent(value: unknown): unknown {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
	const content = value as Record<string, unknown>;
	const branding = content['branding'];
	if (typeof branding === 'object' && branding !== null && !Array.isArray(branding)) {
		const brandingContent = branding as Record<string, unknown>;
		if (brandingContent['faviconSrc'] === '/favicon.svg') {
			content['branding'] = { ...brandingContent, faviconSrc: '' };
		}
	}
	const contact = content['contact'];
	if (typeof contact === 'object' && contact !== null && !Array.isArray(contact)) {
		const contactContent = contact as Record<string, unknown>;
		if (!('formspreeEndpoint' in contactContent)) {
			content['contact'] = {
				...contactContent,
				formspreeEndpoint: getLegacyFormspreeEndpoint(),
			};
		}
	}
	const brandTrust = content['brandTrust'];
	if (typeof brandTrust !== 'object' || brandTrust === null || Array.isArray(brandTrust)) return value;
	const items = (brandTrust as Record<string, unknown>)['items'];
	if (!Array.isArray(items)) return value;

	return {
		...content,
		brandTrust: {
			...brandTrust,
			items: items.map((item) => {
				if (typeof item !== 'object' || item === null || Array.isArray(item)) return item;
				const brand = item as Record<string, unknown>;
				if ('logoSrc' in brand || !('name' in brand) || !('specialty' in brand)) return item;
				const logoAlt = [brand['name'], brand['specialty']]
					.filter((part): part is string => typeof part === 'string' && part.length > 0)
					.join(' ');
				return { logoSrc: '', logoAlt };
			}),
		},
	};
}

export async function getSiteContent(): Promise<SiteContent> {
	await initializeDatabase();
	const result = await database.execute('SELECT content FROM site_content WHERE id = 1');
	const row = result.rows[0];
	if (!row) throw new Error('The site content row is missing from the database.');
	const parsed: unknown = migrateLegacyContent(JSON.parse(readString(row['content'], 'site content')));
	const content = addMissingContentDefaults(defaultSiteContent, parsed);
	if (!isValidSiteContent(content)) throw new Error('The saved site content is invalid. Restore a valid content document in the admin dashboard.');
	if (JSON.stringify(parsed) !== JSON.stringify(content)) {
		await database.execute({
			sql: 'UPDATE site_content SET content = ?, updated_at = ? WHERE id = 1',
			args: [JSON.stringify(content), new Date().toISOString()],
		});
	}
	return content;
}

export async function saveSiteContent(content: unknown): Promise<boolean> {
	if (!isValidSiteContent(content)) return false;
	await initializeDatabase();
	const result = await database.execute({
		sql: 'UPDATE site_content SET content = ?, updated_at = ? WHERE id = 1',
		args: [JSON.stringify(content), new Date().toISOString()],
	});
	return result.rowsAffected === 1;
}

export async function siteContentUpdatedAt(): Promise<string> {
	await initializeDatabase();
	const result = await database.execute('SELECT updated_at FROM site_content WHERE id = 1');
	const row = result.rows[0];
	if (!row) throw new Error('The site content row is missing from the database.');
	return readString(row['updated_at'], 'content update time');
}

export async function saveSiteLogo(mimeType: 'image/png' | 'image/jpeg' | 'image/webp', content: Uint8Array): Promise<string> {
	await initializeDatabase();
	const id = randomBytes(16).toString('hex');
	await database.execute({
		sql: 'INSERT INTO site_logo (id, mime_type, content, created_at) VALUES (?, ?, ?, ?)',
		args: [id, mimeType, content, new Date().toISOString()],
	});
	return id;
}

export async function getSiteLogo(id: string): Promise<{ mimeType: string; content: Uint8Array } | undefined> {
	await initializeDatabase();
	const result = await database.execute({
		sql: 'SELECT mime_type, content FROM site_logo WHERE id = ?',
		args: [id],
	});
	const row = result.rows[0];
	if (!row) return undefined;
	const storedContent = row['content'];
	const content = storedContent instanceof Uint8Array
		? storedContent
		: storedContent instanceof ArrayBuffer
			? new Uint8Array(storedContent)
			: undefined;
	if (!content) throw new Error('The database returned an invalid uploaded image.');
	return {
		mimeType: readString(row['mime_type'], 'uploaded image type'),
		content,
	};
}

export async function saveInquiry(submission: InquirySubmission): Promise<number> {
	await initializeDatabase();
	const result = await database.execute({
		sql: `INSERT INTO inquiry (name, email, company, service, message, created_at)
			VALUES (?, ?, ?, ?, ?, ?)`,
		args: [
			submission.name,
			submission.email,
			submission.company,
			submission.service,
			submission.message,
			new Date().toISOString(),
		],
	});
	return readNumber(result.lastInsertRowid, 'inquiry id');
}

export async function listInquiries(beforeId?: number, limit = 25): Promise<{
	inquiries: Inquiry[];
	hasMore: boolean;
	total: number;
}> {
	await initializeDatabase();
	const rows = beforeId === undefined
		? await database.execute({
			sql: `SELECT id, name, email, company, service, message, created_at
				FROM inquiry ORDER BY id DESC LIMIT ?`,
			args: [limit + 1],
		})
		: await database.execute({
			sql: `SELECT id, name, email, company, service, message, created_at
				FROM inquiry WHERE id < ? ORDER BY id DESC LIMIT ?`,
			args: [beforeId, limit + 1],
		});
	const countResult = await database.execute('SELECT COUNT(*) AS count FROM inquiry');
	const countRow = countResult.rows[0];
	if (!countRow) throw new Error('Could not count stored inquiries.');
	const inquiries = rows.rows.slice(0, limit).map((row) => ({
		id: readNumber(row['id'], 'inquiry id'),
		name: readString(row['name'], 'inquiry name'),
		email: readString(row['email'], 'inquiry email'),
		company: readString(row['company'], 'inquiry company'),
		service: readString(row['service'], 'inquiry service'),
		message: readString(row['message'], 'inquiry message'),
		createdAt: readString(row['created_at'], 'inquiry creation time'),
	}));
	return { inquiries, hasMore: rows.rows.length > limit, total: readNumber(countRow['count'], 'inquiry count') };
}

export async function deleteInquiry(id: number): Promise<boolean> {
	await initializeDatabase();
	const result = await database.execute({
		sql: 'DELETE FROM inquiry WHERE id = ?',
		args: [id],
	});
	return result.rowsAffected === 1;
}

async function allowAttempt(bucket: 'login' | 'inquiry', clientAddress: string, window: number, maximum: number): Promise<boolean> {
	await initializeDatabase();
	const now = Date.now();
	await database.execute({ sql: 'DELETE FROM request_attempt WHERE reset_at <= ?', args: [now] });
	await database.execute({
		sql: `INSERT INTO request_attempt (bucket, client_address, count, reset_at)
			VALUES (?, ?, 1, ?)
			ON CONFLICT (bucket, client_address) DO UPDATE SET count = count + 1`,
		args: [bucket, clientAddress, now + window],
	});
	const result = await database.execute({
		sql: 'SELECT count FROM request_attempt WHERE bucket = ? AND client_address = ?',
		args: [bucket, clientAddress],
	});
	const row = result.rows[0];
	if (!row) throw new Error('Could not record the request limit.');
	return readNumber(row['count'], 'request count') <= maximum;
}

export function allowInquirySubmission(clientAddress: string): Promise<boolean> {
	return allowAttempt('inquiry', clientAddress, inquiryWindow, maxInquiryAttempts);
}

export async function hasAdmin(): Promise<boolean> {
	await initializeDatabase();
	const result = await database.execute('SELECT 1 FROM admin_user WHERE id = 1');
	return result.rows.length > 0;
}

export async function createAdmin(username: string, password: string): Promise<boolean> {
	if (await hasAdmin()) return false;
	const salt = randomBytes(16).toString('hex');
	const passwordHash = scryptSync(password, salt, 64).toString('hex');
	try {
		await database.execute({
			sql: 'INSERT INTO admin_user (id, username, salt, password_hash, created_at) VALUES (1, ?, ?, ?, ?)',
			args: [username, salt, passwordHash, new Date().toISOString()],
		});
		return true;
	} catch (error) {
		if (await hasAdmin()) return false;
		throw error;
	}
}

export async function resetAdminPassword(username: string, password: string): Promise<boolean> {
	await initializeDatabase();
	const result = await database.execute('SELECT username FROM admin_user WHERE id = 1');
	const row = result.rows[0];
	if (!row || readString(row['username'], 'admin username') !== username) return false;
	const salt = randomBytes(16).toString('hex');
	const passwordHash = scryptSync(password, salt, 64).toString('hex');
	await database.execute({
		sql: 'UPDATE admin_user SET salt = ?, password_hash = ? WHERE id = 1',
		args: [salt, passwordHash],
	});
	await database.execute('DELETE FROM admin_session');
	await database.execute({
		sql: "DELETE FROM request_attempt WHERE bucket = 'login'",
		args: [],
	});
	return true;
}

export async function verifyAdmin(username: string, password: string): Promise<boolean> {
	await initializeDatabase();
	const result = await database.execute('SELECT username, salt, password_hash FROM admin_user WHERE id = 1');
	const row = result.rows[0];
	if (!row || readString(row['username'], 'admin username') !== username) return false;
	const salt = readString(row['salt'], 'admin password salt');
	const savedHash = Buffer.from(readString(row['password_hash'], 'admin password hash'), 'hex');
	const candidateHash = scryptSync(password, salt, 64);
	return candidateHash.length === savedHash.length && timingSafeEqual(candidateHash, savedHash);
}

function hashSessionToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

export async function createSession(): Promise<string> {
	await initializeDatabase();
	const token = randomBytes(32).toString('base64url');
	await database.execute({
		sql: 'INSERT INTO admin_session (token_hash, expires_at) VALUES (?, ?)',
		args: [hashSessionToken(token), Date.now() + sessionLifetime],
	});
	return token;
}

export async function isValidSession(token: string | undefined): Promise<boolean> {
	if (!token) return false;
	await initializeDatabase();
	const tokenHash = hashSessionToken(token);
	const result = await database.execute({
		sql: 'SELECT expires_at FROM admin_session WHERE token_hash = ?',
		args: [tokenHash],
	});
	const row = result.rows[0];
	if (!row) return false;
	if (readNumber(row['expires_at'], 'admin session expiry') > Date.now()) return true;
	await database.execute({ sql: 'DELETE FROM admin_session WHERE token_hash = ?', args: [tokenHash] });
	return false;
}

export async function revokeSession(token: string | undefined): Promise<void> {
	if (!token) return;
	await initializeDatabase();
	await database.execute({
		sql: 'DELETE FROM admin_session WHERE token_hash = ?',
		args: [hashSessionToken(token)],
	});
}

export function allowLoginAttempt(ipAddress: string): Promise<boolean> {
	return allowAttempt('login', ipAddress, attemptWindow, maxAttempts);
}

export async function clearLoginAttempts(ipAddress: string): Promise<void> {
	await initializeDatabase();
	await database.execute({
		sql: 'DELETE FROM request_attempt WHERE bucket = ? AND client_address = ?',
		args: ['login', ipAddress],
	});
}
