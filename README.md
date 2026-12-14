# OxeenIT Business Website

Responsive Astro website with a protected admin dashboard and database-backed content management.

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `ADMIN_SETUP_KEY` to a random secret with at least 24 characters.
3. Configure the Formspree endpoint later in Admin → Contact if you want inquiry email notifications.
4. Install dependencies and start the development server:

```sh
pnpm install
pnpm dev
```

Open `/admin` to create the first admin account using the setup key, then edit and save site content. Local development stores data in `data/oxeenit.sqlite` by default.
The admin can upload PNG, JPEG, or WebP logos, favicons, hero artwork, and portfolio previews up to 5 MB. The uploaded site logo is used as the favicon unless a separate favicon is uploaded in Admin → Branding. Brand Trust entries support logo uploads and can be added or removed from the admin. Both “Let’s talk” buttons call the India phone number set in Admin → Contact. The admin can review and delete contact inquiries; uploaded images and inquiries are stored alongside the site content.
Contact inquiries are stored in the database. If a valid `PUBLIC_FORMSPREE_ENDPOINT` is present in the environment during first setup or upgrade, it is imported into Admin → Contact; afterward, the admin setting is the source of truth. Leave that setting blank to disable email notifications while continuing to store inquiries.

## Local production preview

```sh
pnpm build
pnpm preview
```

## Deploy to AWS EC2 with Docker

This deployment runs one Astro Node server on one Ubuntu EC2 instance. It uses SQLite on the EC2 host for site content, admin credentials/sessions, uploaded images, and inquiries. The database is created automatically on the first request; there is no manual SQL setup.

### 1. Package the project on Windows

Open PowerShell on your computer and create a ZIP of the project. Set `$project` to your project folder. This excludes local secrets, databases, dependencies, and generated build output; the hidden `.dockerignore` file is included.

```powershell
$project = 'D:\oxeenit-master'
$archive = Join-Path $env:TEMP 'oxeenit-deploy.zip'
tar.exe -a -c -f $archive `
  --exclude='.git' `
  --exclude='node_modules' `
  --exclude='dist' `
  --exclude='.astro' `
  --exclude='data' `
  --exclude='.env' `
  --exclude='.env.*' `
  -C $project .
if ($LASTEXITCODE -ne 0) { throw 'Could not create the deployment ZIP.' }
```

Windows 10 and 11 include `tar.exe`. Keep this PowerShell window open; the `$archive` variable is used for the upload below.

### 2. Create and secure the EC2 instance

Launch an Ubuntu 24.04 EC2 instance. Allocate and associate an Elastic IP so its address remains stable. In its security group, allow:

- SSH (22) only from your current IP address.
- HTTP (80) and HTTPS (443) from the internet.

Do not open port 4321 to the internet. Point DNS A records for your domain (and `www`, if used) to the Elastic IP.

Connect to the instance over SSH, then install the required packages:

```sh
sudo apt update
sudo apt install -y docker.io nginx certbot python3-certbot-nginx unzip
sudo systemctl enable --now docker nginx
```

### 3. Upload and unpack the project

Back in your local PowerShell window, upload the ZIP using the EC2 key pair file you downloaded from AWS. Replace the key path and public IP:

```powershell
scp.exe -i "C:\path\to\your-ec2-key.pem" $archive ubuntu@EC2_PUBLIC_IP:/home/ubuntu/oxeenit-deploy.zip
```

SSH into EC2 again and unpack the project:

```sh
sudo mkdir -p /opt/oxeenit
sudo chown "$USER":"$USER" /opt/oxeenit
unzip -o /home/ubuntu/oxeenit-deploy.zip -d /opt/oxeenit
sudo install -d -o 1000 -g 1000 /opt/oxeenit/data
```

The Docker container runs as the `node` user (UID 1000). Giving it ownership of `data` lets it create and write the SQLite database.

### 4. Configure environment variables

Create a strong setup/reset key and save it somewhere secure:

```sh
openssl rand -base64 36
nano /opt/oxeenit/.env
```

Put the following in `.env`, replacing the setup key with the generated value:

```dotenv
ADMIN_SETUP_KEY=replace-with-generated-secret
CONTENT_DB_PATH=/data/oxeenit.sqlite
ALLOWED_ORIGINS=https://example.com
```

Replace `https://example.com` with the public domain (and `https://www.example.com` if applicable) you use to reach the admin on this host. Separate multiple origins with commas.

This is required when the app sits behind a reverse proxy (the Nginx setup below): the admin APIs verify the request origin, and without `ALLOWED_ORIGINS` they reject requests whose `Origin` header is the public domain while the server sees its internal address. Leave it unset for local development.

New installs do not need `PUBLIC_FORMSPREE_ENDPOINT`; set the URL in Admin → Contact after startup. If an earlier deployment already has that variable, keep it for the first upgraded startup so it can be imported. Save the file, then restrict access:

```sh
sudo chmod 600 /opt/oxeenit/.env
```

For this single-instance SQLite setup, leave `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` unset. `CONTENT_DB_PATH` is the path inside the container; the bind mount in the next step stores that file on the host at `/opt/oxeenit/data/oxeenit.sqlite`. Keep `ADMIN_SETUP_KEY` configured: the admin password reset flow also requires it. Never commit `.env`. An existing `PUBLIC_FORMSPREE_ENDPOINT` value is imported into Admin → Contact once when the new field is first initialized.

### Optional: move existing site content to EC2

If you already have content, admin credentials, inquiries, or uploaded images in your local SQLite database, copy it before the first container start. Stop the local site cleanly first so SQLite can finish writing. From Windows PowerShell, copy the file using your EC2 key and address:

```powershell
scp -i "C:\path\to\your-ec2-key.pem" "C:\path\to\project\data\oxeenit.sqlite" ubuntu@EC2_PUBLIC_IP:/tmp/oxeenit.sqlite
```

Then on EC2, install it into the persistent database directory before starting the container:

```sh
sudo install -o 1000 -g 1000 -m 600 /tmp/oxeenit.sqlite /opt/oxeenit/data/oxeenit.sqlite
rm /tmp/oxeenit.sqlite
```

Replace the example local paths and EC2 IP. If your local database is stored somewhere else, copy that file instead. Skip this step for a fresh site; the app creates a database with default content automatically. If your current site uses Turso, configure both Turso variables on EC2 instead of copying a local SQLite database.

### 5. Build and run the app

Run these commands from `/opt/oxeenit`:

```sh
sudo docker build -t oxeenit:latest .
sudo docker run -d --name oxeenit --restart unless-stopped \
  --env-file /opt/oxeenit/.env \
  -p 127.0.0.1:4321:4321 \
  -v /opt/oxeenit/data:/data \
  oxeenit:latest
curl -I http://127.0.0.1:4321/
sudo docker logs --tail 100 oxeenit
```

The app creates the tables and default content in `/data/oxeenit.sqlite` when first used. Uploaded images are stored as database BLOBs, so they persist with the same database file. Do not remove `/opt/oxeenit/data` when replacing the container.

### 6. Configure Nginx and HTTPS

Create `/etc/nginx/sites-available/oxeenit` and replace the example domain:

```nginx
server {
    listen 80;
    server_name example.com www.example.com;
    client_max_body_size 6m;

    location / {
        proxy_pass http://127.0.0.1:4321;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site and verify Nginx configuration:

```sh
sudo ln -s /etc/nginx/sites-available/oxeenit /etc/nginx/sites-enabled/oxeenit
sudo nginx -t
sudo systemctl reload nginx
```

After DNS points to the EC2 Elastic IP, issue the TLS certificate. Include `www.example.com` only if its DNS record is configured:

```sh
sudo certbot --nginx -d example.com -d www.example.com
```

Visit `https://example.com/admin`, create the first admin account using `ADMIN_SETUP_KEY`, and sign in. Use a unique admin password of at least 12 characters.

### Database backups and updates

Back up the SQLite database periodically. Stop the app first so SQLite's WAL data is included consistently:

```sh
sudo docker stop oxeenit
sudo tar -czf "/opt/oxeenit/database-backup-$(date +%F-%H%M).tar.gz" -C /opt/oxeenit/data .
sudo docker start oxeenit
```

Store a copy of the backup somewhere separate from the EC2 instance. To update without Git, recreate the ZIP using step 1, upload it using step 3, then run these commands on EC2. Build the new image before stopping the current container; the database directory remains on the host:

```sh
unzip -o /home/ubuntu/oxeenit-deploy.zip -d /opt/oxeenit
sudo docker build -t oxeenit:latest /opt/oxeenit
sudo docker stop oxeenit
sudo docker rm oxeenit
sudo docker run -d --name oxeenit --restart unless-stopped \
  --env-file /opt/oxeenit/.env \
  -p 127.0.0.1:4321:4321 \
  -v /opt/oxeenit/data:/data \
  oxeenit:latest
curl -I http://127.0.0.1:4321/
```

The `docker rm` command removes only the old container, not `/opt/oxeenit/data`. Do not remove that host directory unless you intentionally want to delete the site's database and uploaded content.

This setup is for one app instance using local SQLite. Do not run multiple app instances against separate local database files. If you later scale to multiple instances, configure both `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to use the supported Turso database instead.
