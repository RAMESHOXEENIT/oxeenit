type ServerSetting = 'CONTENT_DB_PATH' | 'PUBLIC_FORMSPREE_ENDPOINT';

export function getServerSetting(name: ServerSetting): string | undefined {
	const runtimeValue = process.env[name];
	if (runtimeValue) {
		if (name === 'CONTENT_DB_PATH' && process.env.VERCEL && !runtimeValue.startsWith('/')) {
			const fileName = runtimeValue.replace(/\\/g, '/').split('/').pop();
			return `/tmp/${fileName || 'oxeenit.sqlite'}`;
		}
		return runtimeValue;
	}
	if (name === 'CONTENT_DB_PATH' && process.env.VERCEL) return '/tmp/oxeenit.sqlite';
	return import.meta.env.DEV ? import.meta.env[name] : undefined;
}
