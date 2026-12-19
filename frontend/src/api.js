const BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

export const imageUrl = (id) => (id ? `${BASE}/images/${id}` : null);

async function fail(res) {
  let detail = res.statusText;
  try {
    detail = (await res.json()).detail || detail;
  } catch {
    /* ignore */
  }
  if (Array.isArray(detail)) {
    detail = detail
      .map((d) => {
        const where = (d.loc || []).slice(1).join(".");
        const msg = String(d.msg).replace(/^Value error, /, "");
        return where ? `${where}: ${msg}` : msg;
      })
      .join("; ");
  }
  const err = new Error(typeof detail === "string" && detail ? detail : "Request failed");
  err.status = res.status;
  throw err;
}

export async function api(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) await fail(res);
  return res.status === 204 ? null : res.json();
}

export async function upload(path, file, token) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (!res.ok) await fail(res);
  return res.json();
}

export const uploadImage = (file, token) => upload("/images", file, token);
export const cvUrl = `${BASE}/profile/cv`;
