# OxeenIT Business Website

Responsive Astro website with a protected admin dashboard and database-backed content management.

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `ADMIN_SETUP_KEY` to a random secret with at least 24 characters.
3. Optionally add the Formspree endpoint to `PUBLIC_FORMSPREE_ENDPOINT`.
4. Install dependencies and start the development server:

```sh
pnpm install
pnpm dev
```

Open `/admin` to create the first admin account using the setup key, then edit and save site content. Local development stores data in `data/oxeenit.sqlite` by default.
The admin can upload PNG, JPEG, or WebP logos, hero artwork, and portfolio previews up to 5 MB. Uploaded images and contact inquiries are stored alongside the site content.
When `PUBLIC_FORMSPREE_ENDPOINT` is configured, contact inquiries are also forwarded to Formspree for email notifications.

## Local production preview

```sh
pnpm build
pnpm preview
```

## Vercel

The app uses the Astro Vercel adapter and Turso/libSQL for persistent server-side data. SQLite files on Vercel's filesystem are temporary and must not be used for production content.

1. Create a Turso database and obtain its database URL and auth token.
2. Add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and a strong `ADMIN_SETUP_KEY` (at least 24 characters) in the Vercel project's environment variables.
3. Optionally add `PUBLIC_FORMSPREE_ENDPOINT`, then deploy.
4. Open `/admin` on the deployed site and create the first admin account using `ADMIN_SETUP_KEY`.

The first request initializes the Turso schema and seeds the default site content. The local SQLite database and its admin account are not committed or copied to Vercel. Remove `ADMIN_SETUP_KEY` from Vercel after creating the production admin.

For other Node.js hosts, configure a persistent SQLite path with `CONTENT_DB_PATH`, or use the same Turso environment variables.
