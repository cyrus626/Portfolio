# Deploying the portfolio (Neon + Render + Cloudflare)

Do the steps in this order, because each service needs the address of the previous one.

## 0. GitHub
Push this folder to a GitHub repo (it holds `backend/` and `frontend/`). Never commit a `.env` file;
both `.gitignore` files already exclude it.

## 1. Neon (already done locally)
- Postgres connection string -> `DATABASE_URL`
- Object Storage bucket + credential -> see `backend/README.md`

## 2. Render (backend)
New > Web Service > pick the repo.
- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables (same names as `backend/.env.example`):
  `DATABASE_URL`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` (paste the hash WITHOUT quotes),
  `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `STORAGE_BUCKET`,
  `FRONTEND_ORIGINS` (set in step 4), and `PYTHON_VERSION` (a full version such as 3.13.x, matching your laptop).
- When it is live, open `https://YOUR-SERVICE.onrender.com/health`. It should return `{"status":"ok"}`.

## 3. Cloudflare (frontend)
Workers & Pages > Create > connect the repo. Cloudflare now deploys a site like this as a "Worker with static assets",
configured by `frontend/wrangler.jsonc` (already included).
- Project name: must match `"name"` in `frontend/wrangler.jsonc` (edit that file if you pick a different name)
- Root directory / Path: `frontend`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Non-production branch deploy command (only if preview builds are on): `npx wrangler versions upload`
- Build variable: `VITE_API_URL` = your Render URL (no trailing slash). It must be a BUILD variable, because Vite bakes it in while building.
- Keep preview builds off: preview addresses are different from your real one, so the backend's CORS would reject them.
Your site will be at `https://<name>.<your-subdomain>.workers.dev`. `not_found_handling` in `wrangler.jsonc` makes
`/admin` and `/projects/...` work when refreshed.

## 4. Connect them
Back on Render, set `FRONTEND_ORIGINS` to your site address (for example `https://portfolio.yourname.workers.dev`,
no trailing slash; separate several with commas, such as a custom domain) and let it redeploy.

## 5. First use
Open `https://YOUR-SITE.workers.dev/admin`, sign in, then fill in Profile, Site & theme, Skills and Projects.

## Notes
- Free Render services sleep when idle, so the first visit after a quiet spell takes several seconds
  (the site shows a "waking up" message). A free uptime pinger hitting `/health` every 10 minutes keeps it awake.
- Changing `VITE_API_URL` needs a new frontend build; changing backend variables needs a Render redeploy.

## 6. Getting found on Google
Add these as BUILD variables in Cloudflare (next to `VITE_API_URL`), then redeploy:
- `SITE_URL` = your site address, for example `https://portfolio.yourname.workers.dev`
- `SITE_TITLE` = your name, shown when the link is shared
- `SITE_DESCRIPTION` = one or two sentences about you
- `GOOGLE_SITE_VERIFICATION` = the code from Search Console (step below)
The build then creates `robots.txt` and `sitemap.xml` and adds the page tags. Optional: put a 1200x630 picture named
`og-image.png` in `frontend/public/` for the preview shown when your link is shared on WhatsApp, LinkedIn and similar.

Then in https://search.google.com/search-console :
1. Add property > "URL prefix" > your site address (with a / at the end).
2. Choose the "HTML tag" verification method, copy only the `content="..."` code, save it as `GOOGLE_SITE_VERIFICATION`,
   redeploy, then press Verify.
3. Sitemaps > add `sitemap.xml` > Submit.
4. Paste your home address in the top search bar (URL inspection) > Request indexing.
Indexing usually takes a few days to a few weeks. Check progress by searching `site:your-site-address` on Google.
Keep the backend awake (uptime pinger on `/health`), because Google reads the page's content from your API.

## Updating later
When a change touches both folders, push it and wait until Render shows **Live** before the frontend finishes deploying.
The backend creates any new database tables by itself when it starts, so no manual database step is needed.
