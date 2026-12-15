# Portfolio backend (FastAPI + Neon)

## 1. Neon Postgres
Copy your connection string into `DATABASE_URL` (keep `?sslmode=require`).

## 2. Neon Object Storage (images)
1. Create a bucket (Neon Console, or `neon buckets create portfolio`) and put its name in `STORAGE_BUCKET`.
2. Create a credential with `storage:read` and `storage:write`
   (Project > Settings > Credentials > Create credential, or
   `neon credentials create --scope storage:read --scope storage:write --name portfolio-api`).
   The secret is shown only once. Token id -> `AWS_ACCESS_KEY_ID`, S3 secret -> `AWS_SECRET_ACCESS_KEY`.
3. Set `AWS_ENDPOINT_URL_S3` and `AWS_REGION` to your branch's storage endpoint and region
   (shown in Neon's Object Storage quickstart for your branch).

Your CV PDF also lives in this bucket (upload it from the admin's Profile tab).

If an older version of this app already created an `images` table in your database, drop it once
(Neon SQL editor: `DROP TABLE images;`) so it is recreated with the new `object_key` column.

## 3. Run
```
python -m venv .venv
.venv/scripts/activate
pip install -r requirements.txt
python scripts/hash_password.py
copy .env.example .env
uvicorn app.main:app --reload
```
Docs at http://localhost:8000/docs
