import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { getServerSetting } from './server-env';
import { defaultSiteContent, isValidSiteContent, type SiteContent } from './site-content';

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

const databasePath = resolve(getServerSetting('CONTENT_DB_PATH') || 'data/oxeenit.sqlite');
mkdirSync(dirname(databasePath), { recursive: true });

const database = new DatabaseSync(databasePath);
database.exec(`
	PRAGMA journal_mode = WAL;
	CREATE TABLE IF NOT EXISTS site_content (
		id INTEGER PRIMARY KEY CHECK (id = 1),
		content TEXT NOT NULL,
		updated_at TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS admin_user (
		id INTEGER PRIMARY KEY CHECK (id = 1),
		username TEXT NOT NULL UNIQUE,
		salt TEXT NOT NULL,
		password_hash TEXT NOT NULL,
		created_at TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS site_logo (
		id TEXT PRIMARY KEY,
		mime_type TEXT NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp')),
		content BLOB NOT NULL,
		created_at TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS inquiry (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT NOT NULL,
		email TEXT NOT NULL,
		company TEXT NOT NULL DEFAULT '',
		service TEXT NOT NULL DEFAULT '',
		message TEXT NOT NULL,
		created_at TEXT NOT NULL
	);
`);

database.prepare(`
	INSERT OR IGNORE INTO site_content (id, content, updated_at)
	VALUES (1, ?, ?)
`).run(JSON.stringify(defaultSiteContent), new Date().toISOString());

const sessions = new Map<string, number>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const inquiryAttempts = new Map<string, { count: number; resetAt: number }>();
const sessionLifetime = 8 * 60 * 60 * 1000;
const attemptWindow = 15 * 60 * 1000;
const maxAttempts = 8;
const inquiryWindow = 15 * 60 * 1000;
const maxInquiryAttempts = 5;

export function getSiteContent(): SiteContent {
	const row = database.prepare('SELECT content FROM site_content WHERE id = 1').get() as { content: string } | undefined;
	if (!row) throw new Error('The site content row is missing from the SQLite database.');
	const parsed: unknown = JSON.parse(row.content);
	if (!isValidSiteContent(parsed)) throw new Error('The saved site content is invalid. Restore a valid content document in the admin dashboard.');
	return parsed;
}

export function saveSiteContent(content: unknown): boolean {
	if (!isValidSiteContent(content)) return false;
	database.prepare(`
		UPDATE site_content SET content = ?, updated_at = ? WHERE id = 1
	`).run(JSON.stringify(content), new Date().toISOString());
	return true;
}

export function siteContentUpdatedAt(): string {
	const row = database.prepare('SELECT updated_at FROM site_content WHERE id = 1').get() as { updated_at: string } | undefined;
	if (!row) throw new Error('The site content row is missing from the SQLite database.');
	return row.updated_at;
}

export function saveSiteLogo(mimeType: 'image/png' | 'image/jpeg' | 'image/webp', content: Uint8Array): string {
	const id = randomBytes(16).toString('hex');
	database.prepare(`
		INSERT INTO site_logo (id, mime_type, content, created_at)
		VALUES (?, ?, ?, ?)
	`).run(id, mimeType, content, new Date().toISOString());
	return id;
}

export function getSiteLogo(id: string): { mimeType: string; content: Uint8Array } | undefined {
	const row = database.prepare('SELECT mime_type, content FROM site_logo WHERE id = ?').get(id) as
		| { mime_type: string; content: Uint8Array }
		| undefined;
	if (!row) return undefined;
	return { mimeType: row.mime_type, content: row.content };
}

export function saveInquiry(submission: InquirySubmission): number {
	const result = database.prepare(`
		INSERT INTO inquiry (name, email, company, service, message, created_at)
		VALUES (?, ?, ?, ?, ?, ?)
	`).run(
		submission.name,
		submission.email,
		submission.company,
		submission.service,
		submission.message,
		new Date().toISOString(),
	);
	return Number(result.lastInsertRowid);
}

export function listInquiries(beforeId?: number, limit = 25): {
	inquiries: Inquiry[];
	hasMore: boolean;
	total: number;
} {
	const rows = beforeId === undefined
		? database.prepare(`
			SELECT id, name, email, company, service, message, created_at
			FROM inquiry ORDER BY id DESC LIMIT ?
		`).all(limit + 1)
		: database.prepare(`
			SELECT id, name, email, company, service, message, created_at
			FROM inquiry WHERE id < ? ORDER BY id DESC LIMIT ?
		`).all(beforeId, limit + 1);
	const typedRows = rows as Array<{
		id: number;
		name: string;
		email: string;
		company: string;
		service: string;
		message: string;
		created_at: string;
	}>;
	const inquiries = typedRows.slice(0, limit).map((row) => ({
		id: row.id,
		name: row.name,
		email: row.email,
		company: row.company,
		service: row.service,
		message: row.message,
		createdAt: row.created_at,
	}));
	const countRow = database.prepare('SELECT COUNT(*) AS count FROM inquiry').get() as { count: number } | undefined;
	if (!countRow) throw new Error('Could not count stored inquiries.');
	return { inquiries, hasMore: typedRows.length > limit, total: Number(countRow.count) };
}

export function allowInquirySubmission(clientAddress: string): boolean {
	const now = Date.now();
	const attempt = inquiryAttempts.get(clientAddress);
	if (!attempt || attempt.resetAt <= now) {
		if (inquiryAttempts.size > 500) {
			for (const [address, entry] of inquiryAttempts) {
				if (entry.resetAt <= now) inquiryAttempts.delete(address);
			}
		}
		inquiryAttempts.set(clientAddress, { count: 1, resetAt: now + inquiryWindow });
		return true;
	}
	if (attempt.count >= maxInquiryAttempts) return false;
	attempt.count += 1;
	return true;
}

export function hasAdmin(): boolean {
	return Boolean(database.prepare('SELECT 1 FROM admin_user WHERE id = 1').get());
}

export function createAdmin(username: string, password: string): boolean {
	if (hasAdmin()) return false;
	const salt = randomBytes(16).toString('hex');
	const passwordHash = scryptSync(password, salt, 64).toString('hex');
	try {
		database.prepare(`
			INSERT INTO admin_user (id, username, salt, password_hash, created_at)
			VALUES (1, ?, ?, ?, ?)
		`).run(username, salt, passwordHash, new Date().toISOString());
		return true;
	} catch (error) {
		if (hasAdmin()) return false;
		throw error;
	}
}

export function verifyAdmin(username: string, password: string): boolean {
	const row = database.prepare('SELECT username, salt, password_hash FROM admin_user WHERE id = 1').get() as
		| { username: string; salt: string; password_hash: string }
		| undefined;
	if (!row || row.username !== username) return false;
	const candidateHash = scryptSync(password, row.salt, 64);
	const savedHash = Buffer.from(row.password_hash, 'hex');
	return candidateHash.length === savedHash.length && timingSafeEqual(candidateHash, savedHash);
}

export function createSession(): string {
	const token = randomBytes(32).toString('base64url');
	sessions.set(token, Date.now() + sessionLifetime);
	return token;
}

export function isValidSession(token: string | undefined): boolean {
	if (!token) return false;
	const expiresAt = sessions.get(token);
	if (!expiresAt) return false;
	if (expiresAt <= Date.now()) {
		sessions.delete(token);
		return false;
	}
	return true;
}

export function revokeSession(token: string | undefined): void {
	if (token) sessions.delete(token);
}

export function allowLoginAttempt(ipAddress: string): boolean {
	const now = Date.now();
	const attempt = loginAttempts.get(ipAddress);
	if (!attempt || attempt.resetAt <= now) {
		loginAttempts.set(ipAddress, { count: 1, resetAt: now + attemptWindow });
		return true;
	}
	if (attempt.count >= maxAttempts) return false;
	attempt.count += 1;
	return true;
}

export function clearLoginAttempts(ipAddress: string): void {
	loginAttempts.delete(ipAddress);
}
