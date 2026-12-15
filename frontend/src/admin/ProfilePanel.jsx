import { useEffect, useState } from "react";
import { cvUrl, upload } from "../api";
import { useAuth } from "./auth";
import { Field, Status, useLoad, useSave } from "./hooks.jsx";
import { ImageField } from "./images.jsx";

// The CV uploads (and is removed) immediately; it is not part of the Save button.
function CvField({ f, setF }) {
  const { token, call } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const merge = (p) => setF((cur) => ({ ...cur, has_cv: p.has_cv, cv_filename: p.cv_filename }));

  async function pick(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      merge(await upload("/profile/cv", file, token));
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Remove your CV?")) return;
    try {
      await call("/profile/cv", { method: "DELETE" });
      merge({ has_cv: false, cv_filename: "" });
    } catch (x) {
      setErr(x.message);
    }
  }

  return (
    <div className="field">
      <span className="label">CV (PDF, uploads immediately)</span>
      <div className="row">
        {f.has_cv && (
          <a href={cvUrl} target="_blank" rel="noreferrer">
            {f.cv_filename || "CV.pdf"}
          </a>
        )}
        <label className="btn btn-sm">
          {busy ? "Uploading…" : f.has_cv ? "Replace PDF" : "Upload PDF"}
          <input type="file" accept="application/pdf" hidden onChange={pick} disabled={busy} />
        </label>
        {f.has_cv && (
          <button type="button" className="btn btn-sm btn-danger" onClick={remove}>
            Remove
          </button>
        )}
      </div>
      {err && <p className="form-msg error">{err}</p>}
    </div>
  );
}

export default function ProfilePanel() {
  const { call } = useAuth();
  const { data, error } = useLoad("/profile");
  const [f, setF] = useState(null);
  useEffect(() => {
    if (data) setF(data);
  }, [data]);
  const { run, status, busy } = useSave(() => call("/profile", { method: "PUT", body: f }));

  if (error) return <p className="form-msg error">{error}</p>;
  if (!f) return <div className="spinner" />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        run();
      }}
    >
      <h2>Profile</h2>
      <div className="two">
        <Field label="Name">
          <input value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Email">
          <input value={f.email} onChange={set("email")} />
        </Field>
      </div>
      <Field label="Headline">
        <input value={f.headline} onChange={set("headline")} placeholder="Full-stack developer: React + FastAPI" />
      </Field>
      <Field label="Bio">
        <textarea rows={7} value={f.bio} onChange={set("bio")} />
      </Field>
      <ImageField label="Photo" value={f.photo_image_id} onChange={(id) => setF({ ...f, photo_image_id: id })} />
      <div className="two">
        <Field label="GitHub URL">
          <input value={f.github_url} onChange={set("github_url")} />
        </Field>
        <Field label="LinkedIn URL">
          <input value={f.linkedin_url} onChange={set("linkedin_url")} />
        </Field>
      </div>
      <CvField f={f} setF={setF} />
      <div className="row">
        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
        <Status status={status} />
      </div>
    </form>
  );
}
