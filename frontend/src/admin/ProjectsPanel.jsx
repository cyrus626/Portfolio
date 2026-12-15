import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { imageUrl } from "../api";
import { useAuth } from "./auth";
import { Field, Status, useLoad, useSave } from "./hooks.jsx";
import { ImageField, MultiImageField } from "./images.jsx";

const blank = {
  slug: "",
  title: "",
  summary: "",
  case_study: "",
  tagsText: "",
  live_url: "",
  github_url: "",
  cover_image_id: null,
  screenshot_ids: [],
  featured: false,
  sort_order: 0,
};

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Saves the live site's link-preview image (the one WhatsApp or Slack would show) as the cover.
function PreviewFromUrl({ url, onImage }) {
  const { call } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go() {
    setBusy(true);
    setErr("");
    try {
      const img = await call("/images/from-url", { method: "POST", body: { url: url.trim() } });
      onImage(img.id);
    } catch (e) {
      setErr(`${e.message}. You can upload a screenshot instead.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="row">
      <button type="button" className="btn btn-sm btn-ghost" disabled={!url.trim() || busy} onClick={go}>
        {busy ? "Fetching…" : "Use the live site's link preview as cover"}
      </button>
      {!url.trim() && <span className="muted">Add a live demo URL first</span>}
      {err && <span className="form-msg error">{err}</span>}
    </div>
  );
}

function ProjectForm({ initial, onDone, onCancel }) {
  const { call } = useAuth();
  const [f, setF] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [preview, setPreview] = useState(false);

  const set = (k) => (e) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const setTitle = (e) => {
    const title = e.target.value;
    setF({ ...f, title, ...(slugTouched ? {} : { slug: slugify(title) }) });
  };

  const { run, status, busy } = useSave(async () => {
    const body = {
      slug: f.slug,
      title: f.title,
      summary: f.summary,
      case_study: f.case_study,
      tags: f.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
      live_url: f.live_url.trim() || null,
      github_url: f.github_url.trim() || null,
      cover_image_id: f.cover_image_id,
      screenshot_ids: f.screenshot_ids,
      featured: f.featured,
      sort_order: Number(f.sort_order) || 0,
    };
    await call(f.id ? `/projects/${f.id}` : "/projects", { method: f.id ? "PUT" : "POST", body });
  });

  async function submit(e) {
    e.preventDefault();
    if (await run()) onDone();
  }

  return (
    <form className="form" onSubmit={submit}>
      <h2>{f.id ? "Edit project" : "New project"}</h2>
      <div className="two">
        <Field label="Title">
          <input value={f.title} onChange={setTitle} required />
        </Field>
        <Field label="Slug (the page address)">
          <input
            value={f.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set("slug")(e);
            }}
            required
          />
        </Field>
      </div>
      <Field label="Short summary">
        <input value={f.summary} onChange={set("summary")} maxLength={500} />
      </Field>
      <Field label="Tags (comma separated)">
        <input value={f.tagsText} onChange={set("tagsText")} placeholder="React, FastAPI, PostgreSQL" />
      </Field>
      <div className="two">
        <Field label="Live demo URL">
          <input value={f.live_url} onChange={set("live_url")} />
        </Field>
        <Field label="GitHub URL">
          <input value={f.github_url} onChange={set("github_url")} />
        </Field>
      </div>
      <ImageField label="Cover image" value={f.cover_image_id} onChange={(id) => setF({ ...f, cover_image_id: id })} />
      <PreviewFromUrl url={f.live_url} onImage={(id) => setF({ ...f, cover_image_id: id })} />
      <MultiImageField
        label="Screenshots"
        value={f.screenshot_ids}
        onChange={(ids) => setF({ ...f, screenshot_ids: ids })}
      />
      <div className="field">
        <div className="row">
          <span className="label">Case study (Markdown)</span>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPreview(!preview)}>
            {preview ? "Edit" : "Preview"}
          </button>
        </div>
        {preview ? (
          <div className="prose preview">
            <ReactMarkdown>{f.case_study || "*Nothing to preview yet.*"}</ReactMarkdown>
          </div>
        ) : (
          <textarea
            className="mono"
            rows={14}
            aria-label="Case study"
            value={f.case_study}
            onChange={set("case_study")}
            placeholder={"## The problem\n\n## What I built\n\n## Stack\n"}
          />
        )}
      </div>
      <div className="two">
        <Field label="Sort order (lowest first)">
          <input type="number" value={f.sort_order} onChange={set("sort_order")} />
        </Field>
        <label className="check">
          <input type="checkbox" checked={f.featured} onChange={set("featured")} />
          Featured
        </label>
      </div>
      <div className="row">
        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : "Save project"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <Status status={status} />
      </div>
    </form>
  );
}

export default function ProjectsPanel() {
  const { call } = useAuth();
  const { data, error, reload } = useLoad("/projects");
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState("");

  async function edit(slug) {
    setMsg("");
    try {
      const p = await call(`/projects/${slug}`);
      setEditing({
        ...p,
        tagsText: p.tags.join(", "),
        live_url: p.live_url || "",
        github_url: p.github_url || "",
      });
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function remove(p) {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    try {
      await call(`/projects/${p.id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  if (editing)
    return (
      <ProjectForm
        initial={editing}
        onCancel={() => setEditing(null)}
        onDone={() => {
          setEditing(null);
          reload();
        }}
      />
    );

  return (
    <>
      <div className="panel-head">
        <h2>Projects</h2>
        <button className="btn" onClick={() => setEditing(blank)}>
          New project
        </button>
      </div>
      {msg && <p className="form-msg error">{msg}</p>}
      {error && <p className="form-msg error">{error}</p>}
      {!data && !error && <div className="spinner" />}
      {data && data.length === 0 && <p className="muted">No projects yet.</p>}
      <div className="list">
        {data?.map((p) => (
          <div className="item" key={p.id}>
            {p.cover_image_id ? <img className="thumb" src={imageUrl(p.cover_image_id)} alt="" /> : <div className="thumb ph">None</div>}
            <div className="grow">
              <strong>{p.title}</strong>
              {p.featured && <span className="badge">featured</span>}
              <p>{p.summary}</p>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => edit(p.slug)}>
              Edit
            </button>
            <button className="btn btn-sm btn-danger" onClick={() => remove(p)}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
