import { useState } from "react";
import { useAuth } from "./auth";
import { Field, Status, useLoad, useSave } from "./hooks.jsx";

const blank = { name: "", category: "", sort_order: 0 };

export default function SkillsPanel() {
  const { call } = useAuth();
  const { data, error, reload } = useLoad("/skills");
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState("");

  const { run, status, busy } = useSave(async () => {
    const body = { name: f.name, category: f.category, sort_order: Number(f.sort_order) || 0 };
    await call(f.id ? `/skills/${f.id}` : "/skills", { method: f.id ? "PUT" : "POST", body });
  });

  async function submit(e) {
    e.preventDefault();
    if (await run()) {
      setF(blank);
      reload();
    }
  }

  async function remove(s) {
    if (!window.confirm(`Delete skill "${s.name}"?`)) return;
    try {
      await call(`/skills/${s.id}`, { method: "DELETE" });
      if (f.id === s.id) setF(blank);
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  const categories = [...new Set((data || []).map((s) => s.category))];
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <h2>Skills</h2>
      <form className="form" onSubmit={submit}>
        <div className="two">
          <Field label="Skill">
            <input value={f.name} onChange={set("name")} required maxLength={100} />
          </Field>
          <Field label="Category">
            <input value={f.category} onChange={set("category")} list="skill-categories" required maxLength={100} />
            <datalist id="skill-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
        </div>
        <Field label="Sort order (lowest first)">
          <input type="number" value={f.sort_order} onChange={set("sort_order")} />
        </Field>
        <div className="row">
          <button className="btn" disabled={busy}>
            {f.id ? "Update skill" : "Add skill"}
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
      <div className="list" style={{ marginTop: "1.5rem" }}>
        {data?.map((s) => (
          <div className="item" key={s.id}>
            <div className="grow">
              <strong>{s.name}</strong>
              <span className="badge">{s.category}</span>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => setF(s)}>
              Edit
            </button>
            <button className="btn btn-sm btn-danger" onClick={() => remove(s)}>
              Delete
            </button>
          </div>
        ))}
        {data && data.length === 0 && <p className="muted">No skills yet.</p>}
      </div>
    </>
  );
}
