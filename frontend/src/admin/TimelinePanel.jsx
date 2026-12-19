import { useState } from "react";
import { dateRange } from "../format";
import { useAuth } from "./auth";
import { Field, Status, useLoad, useSave } from "./hooks.jsx";

const KINDS = [
  ["work", "Work"],
  ["internship", "Internship"],
  ["volunteer", "Volunteering"],
  ["freelance", "Freelance"],
];

// One form for both Experience and Education; the props say which fields to use.
function TimelinePanel({ path, title, noun, primary, secondary, urlKey, kinds, currentLabel }) {
  const { call } = useAuth();
  const { data, error, reload } = useLoad(path);
  const blank = {
    ...(kinds ? { kind: "work" } : {}),
    [primary[0]]: "",
    [secondary[0]]: "",
    [urlKey]: "",
    location: "",
    start_date: "",
    end_date: "",
    is_current: false,
    description: "",
  };
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState("");

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const { run, status, busy } = useSave(async () => {
    const body = {
      ...(kinds ? { kind: f.kind } : {}),
      [primary[0]]: f[primary[0]],
      [secondary[0]]: f[secondary[0]],
      [urlKey]: (f[urlKey] || "").trim() || null,
      location: f.location,
      start_date: f.start_date,
      end_date: f.is_current || !f.end_date ? null : f.end_date,
      is_current: f.is_current,
      description: f.description,
    };
    await call(f.id ? `${path}/${f.id}` : path, { method: f.id ? "PUT" : "POST", body });
  });

  async function submit(e) {
    e.preventDefault();
    if (await run()) {
      setF(blank);
      reload();
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item[primary[0]]}"?`)) return;
    try {
      await call(`${path}/${item.id}`, { method: "DELETE" });
      if (f.id === item.id) setF(blank);
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  const edit = (item) => setF({ ...blank, ...item, [urlKey]: item[urlKey] || "", end_date: item.end_date || "" });
  const monthProps = { pattern: "\\d{4}-(0[1-9]|1[0-2])", placeholder: "2024-03" };

  return (
    <>
      <h2>{title}</h2>
      <form className="form" onSubmit={submit}>
        <h3>{f.id ? `Edit ${noun}` : `Add ${noun}`}</h3>
        {kinds && (
          <Field label="Type">
            <select value={f.kind} onChange={set("kind")}>
              {KINDS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        )}
        <div className="two">
          <Field label={primary[1]}>
            <input value={f[primary[0]]} onChange={set(primary[0])} required maxLength={200} />
          </Field>
          <Field label={secondary[1]}>
            <input value={f[secondary[0]]} onChange={set(secondary[0])} required maxLength={200} />
          </Field>
        </div>
        <div className="two">
          <Field label="Website (optional)">
            <input value={f[urlKey]} onChange={set(urlKey)} />
          </Field>
          <Field label="Location (optional)">
            <input value={f.location} onChange={set("location")} />
          </Field>
        </div>
        <div className="two">
          <Field label="Start (month)">
            <input type="month" value={f.start_date} onChange={set("start_date")} required {...monthProps} />
          </Field>
          <Field label="End (month)">
            <input type="month" value={f.is_current ? "" : f.end_date} onChange={set("end_date")} disabled={f.is_current} {...monthProps} />
          </Field>
        </div>
        <label className="check">
          <input type="checkbox" checked={f.is_current} onChange={set("is_current")} />
          {currentLabel}
        </label>
        <Field label="What you did (optional)">
          <textarea rows={5} value={f.description} onChange={set("description")} maxLength={3000} />
        </Field>
        <div className="row">
          <button className="btn" disabled={busy}>
            {f.id ? "Update" : "Add"}
          </button>
          {f.id && (
            <button type="button" className="btn btn-ghost" onClick={() => setF(blank)}>
              Cancel edit
            </button>
          )}
          <Status status={status} />
        </div>
      </form>

      {msg && <p className="form-msg error">{msg}</p>}
      {error && <p className="form-msg error">{error}</p>}
      <p className="muted" style={{ marginTop: "1.5rem" }}>
        Shown newest first on your site. This section hides itself while it is empty.
      </p>
      <div className="list">
        {data?.map((item) => (
          <div className="item" key={item.id}>
            <div className="grow">
              <strong>{item[primary[0]]}</strong>
              <span className="badge">{item[secondary[0]]}</span>
              <p>{dateRange(item.start_date, item.end_date, item.is_current)}</p>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => edit(item)}>
              Edit
            </button>
            <button className="btn btn-sm btn-danger" onClick={() => remove(item)}>
              Delete
            </button>
          </div>
        ))}
        {data && data.length === 0 && <p className="muted">Nothing added yet.</p>}
      </div>
    </>
  );
}

export const ExperiencePanel = () => (
  <TimelinePanel
    path="/experience"
    title="Experience"
    noun="experience"
    primary={["role", "Role / position"]}
    secondary={["organization", "Organisation"]}
    urlKey="org_url"
    kinds
    currentLabel="I currently work here"
  />
);

export const EducationPanel = () => (
  <TimelinePanel
    path="/education"
    title="Education"
    noun="education"
    primary={["qualification", "Qualification (e.g. BSc Computer Science)"]}
    secondary={["institution", "School / institution"]}
    urlKey="institution_url"
    currentLabel="I am currently studying here"
  />
);
