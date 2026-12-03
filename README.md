# OxeenIT Business Website

Responsive Astro website with a protected admin dashboard and SQLite-backed content management.

## Local setup

1. Copy `.env.example` to `.env`.
2. Optionally add the Formspree endpoint to `PUBLIC_FORMSPREE_ENDPOINT`.
3. Install dependencies and start the development server:

```sh
pnpm install
pnpm dev
```

Open `/admin` to create the first admin account, then edit and save site content. Updates are stored in the SQLite database at `data/oxeenit.sqlite` by default.
The branding section can upload PNG, JPEG, or WebP logos up to 5 MB; uploaded images are stored in the same SQLite database.
Contact form submissions are saved in SQLite and available from the admin dashboard's **Inquiries** tab. When `PUBLIC_FORMSPREE_ENDPOINT` is configured, submissions are also forwarded to Formspree for email notifications.

## Production

```sh
pnpm build
pnpm start
```

Deploy to a Node.js host with a persistent writable volume for the SQLite database. Configure `CONTENT_DB_PATH` and `PUBLIC_FORMSPREE_ENDPOINT` in the deployment environment. Create the first admin account at `/admin` before the site is publicly reachable; that endpoint only works until an admin exists.
