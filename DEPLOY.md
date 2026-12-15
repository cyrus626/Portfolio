# Deploying the portfolio (Neon + Render + Cloudflare Pages)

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

## 3. Cloudflare Pages (frontend)
Workers & Pages > Create > Pages > connect the repo.
- Root directory: `frontend`
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `VITE_API_URL` = your Render URL (no trailing slash)
Cloudflare serves `index.html` for unknown paths by default, so `/admin` and `/projects/...` work on refresh.

## 4. Connect them
Back on Render, set `FRONTEND_ORIGINS` to your Pages address (for example `https://yourname.pages.dev`,
no trailing slash; separate several with commas, such as a custom domain) and let it redeploy.

## 5. First use
Open `https://YOUR-SITE.pages.dev/admin`, sign in, then fill in Profile, Site & theme, Skills and Projects.

## Notes
- Free Render services sleep when idle, so the first visit after a quiet spell takes several seconds
  (the site shows a "waking up" message). A free uptime pinger hitting `/health` every 10 minutes keeps it awake.
- Changing `VITE_API_URL` needs a new frontend build; changing backend variables needs a Render redeploy.
