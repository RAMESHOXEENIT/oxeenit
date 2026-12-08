type ServerSetting =
	| 'ADMIN_SETUP_KEY'
	| 'CONTENT_DB_PATH'
	| 'PUBLIC_FORMSPREE_ENDPOINT'
	| 'TURSO_AUTH_TOKEN'
	| 'TURSO_DATABASE_URL';

export function getServerSetting(name: ServerSetting): string | undefined {
	const runtimeValue = process.env[name];
	if (runtimeValue) return runtimeValue;
	return import.meta.env.DEV ? import.meta.env[name] : undefined;
}
