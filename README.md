# Green India News — Telugu Monthly

Full-stack news site: React (Vite) public homepage + standalone static admin
panel + Express API + MongoDB.

## Project layout

```
index.html              Homepage HTML entry point (Vite mounts React here)
src/
  main.jsx              React entry point
  App.jsx                Public site (home, articles, community, contact)
  PdfFlipViewer.jsx       Flipbook-style PDF reader (used to read article PDFs)
admin.html               Standalone admin panel — plain HTML/CSS/JS, not built by Vite
server.js                Express API + static file server (serves both the
                          built homepage and admin.html)
db/connect.js            MongoDB connection helper
models/                  Mongoose schemas (Article, Category, CommunityPost,
                          ContactMessage, SiteInfo, AdminUser)
storage/                 Uploaded PDFs and community images land here at
                          runtime — not built by Vite, not committed to git
public/                  Static assets bundled with the homepage (logo, etc.)
```

## How the pieces connect

- **Homepage** (`/`, `/about`, etc. inside the SPA): built by Vite from
  `index.html` + `src/`, output to `dist/`, served by Express as static files.
- **Admin panel** (`/admin`): `admin.html` is served directly by Express —
  it is *not* part of the Vite build. Visiting `/admin.html` redirects to
  `/admin`.
- **API** (`/api/...`): Express routes in `server.js`, backed by MongoDB via
  Mongoose models in `models/`.
- **Uploads** (`/uploads/...`): article PDFs and community-post images are
  saved to `storage/` on disk and served statically from there.

## First-time setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy the example file and fill in real values:

   ```bash
   cp .env.example .env
   ```

   - `MONGODB_URI` — your MongoDB connection string. For local development,
     install MongoDB Community Server and use
     `mongodb://localhost:27017/green-india-news`. For production, create a
     free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and
     paste the connection string it gives you (replace `<password>` with your
     real database user password).
   - `SESSION_SECRET` — any long random string. Generate one with:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - `ADMIN_SEED_USERNAME` / `ADMIN_SEED_PASSWORD` — the admin login created
     automatically the first time the server starts (only if no admin user
     exists yet in the database). Change the password from the admin panel's
     Account page after your first login.

3. **Build the homepage**

   ```bash
   npm run build
   ```

   This compiles `src/` into `dist/`, which `server.js` serves at `/`.

4. **Start the server**

   ```bash
   npm start
   ```

   Visit `http://localhost:3000` for the public site and
   `http://localhost:3000/admin` for the admin panel.

## Local development (with hot reload)

Run the API and the Vite dev server side by side:

```bash
# Terminal 1 — API on port 3000
npm start

# Terminal 2 — Vite dev server on port 5173, proxies /api and /uploads to :3000
npm run dev
```

During development, use `http://localhost:5173` for the homepage (hot
reload) and `http://localhost:3000/admin` for the admin panel (it's a plain
static file, so it's already "live" — just refresh after editing
`admin.html`).

## Verifying MongoDB is actually connected

On startup, the server logs one of these:

- `MongoDB connected → <database name>` — success.
- `Failed to start server: <error>` then the process exits — connection
  failed. The most common causes: `MONGODB_URI` is missing or wrong, your
  Atlas cluster's IP allowlist doesn't include your server's IP (add
  `0.0.0.0/0` for "allow from anywhere" while testing, then lock it down
  later), or the database user's password is wrong.

You can also confirm data is really persisting by publishing an article
from `/admin`, then restarting the server and reloading the homepage — the
article should still be there because it's stored in MongoDB, not in memory.

## Deploying

This is a standard Node.js + MongoDB app and runs on any host that supports
both (Render, Railway, Fly.io, a VPS, etc.):

1. Push this repository to GitHub (see below).
2. Set the same environment variables from `.env.example` in your host's
   dashboard — **never commit your real `.env` file**.
3. Set `NODE_ENV=production` — this makes session cookies HTTPS-only, which
   is required once your site is live on a real domain.
4. Build command: `npm install && npm run build`
5. Start command: `npm start`
6. Make sure your hosting plan persists the `storage/` directory across
   deploys (or switch to S3/Cloudinary for uploads if your host wipes the
   filesystem on every deploy — common on platforms like Heroku/Render's
   free tier).

## Pushing to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

`.gitignore` already excludes `node_modules/`, `dist/`, `.env`, and uploaded
files in `storage/`, so secrets and build artifacts won't be committed.

## A note on dependency versions

`pdfjs-dist` is pinned to `^3.x` on purpose. Starting in v4, pdfjs-dist
renamed its worker build output from `pdf.worker.min.js` to
`pdf.worker.min.mjs`, which would break the import in
`src/PdfFlipViewer.jsx`. If you ever upgrade this dependency, update that
import path to match.

## Default admin login

On first run, if no admin user exists yet, one is created automatically
from `ADMIN_SEED_USERNAME` / `ADMIN_SEED_PASSWORD` in your `.env` (defaults
to `admin` / `changeme123` if you don't set them — **change this
immediately** from the Account tab in `/admin` after your first login).
