import { useEffect, useState } from "react";
import { useAuth } from "./auth";
import { Field, Status, useLoad, useSave } from "./hooks.jsx";

const SECTION_KEYS = ["projects", "skills", "about", "experience", "education", "contact"];
const PRESETS = [
  ["Purple (default)", ""],
  ["Blue", "#3b82f6"],
  ["Teal", "#14b8a6"],
  ["Green", "#22c55e"],
  ["Orange", "#f97316"],
  ["Rose", "#f43f5e"],
];

export default function SettingsPanel() {
  const { call } = useAuth();
  const { data, error } = useLoad("/settings");
  const [f, setF] = useState(null);
  useEffect(() => {
    if (data) setF(data);
  }, [data]);
  const { run, status, busy } = useSave(() => call("/settings", { method: "PUT", body: f }));

  if (error) return <p className="form-msg error">{error}</p>;
  if (!f) return <div className="spinner" />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setSection = (key, patch) =>
    setF({ ...f, sections: { ...f.sections, [key]: { ...f.sections[key], ...patch } } });

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        run();
      }}
    >
      <h2>Site and theme</h2>
      <Field label="Site title (nav and browser tab)">
        <input value={f.site_title} onChange={set("site_title")} required />
      </Field>
      <div className="two">
        <Field label="Default theme (visitors can still switch)">
          <select value={f.default_theme} onChange={set("default_theme")}>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </Field>
        <div className="field">
          <span className="label">Accent colour (the whole palette follows it)</span>
          <div className="row">
            <input
              type="color"
              aria-label="Accent colour"
              value={f.accent_color || "#7c3aed"}
              onChange={set("accent_color")}
            />
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setF({ ...f, accent_color: "" })}>
              {f.accent_color ? "Reset to default purple" : "Using default purple"}
            </button>
          </div>
          <div className="row" style={{ marginTop: "0.5rem" }}>
            {PRESETS.map(([name, hex]) => (
              <button
                type="button"
                key={name}
                className="swatch"
                title={name}
                aria-label={name}
                style={{ background: hex || "#7c3aed" }}
                onClick={() => setF({ ...f, accent_color: hex })}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="two">
        <Field label="Hero button 1">
          <input value={f.hero_primary_label} onChange={set("hero_primary_label")} />
        </Field>
        <Field label="Hero button 2">
          <input value={f.hero_secondary_label} onChange={set("hero_secondary_label")} />
        </Field>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={f.hero_decoration}
          onChange={(e) => setF({ ...f, hero_decoration: e.target.checked })}
        />
        Decorate the top of the home page with faded stars and rings
      </label>
      <Field label="Footer text (blank = copyright line)">
        <input value={f.footer_text} onChange={set("footer_text")} />
      </Field>

      <fieldset>
        <legend>Sections</legend>
        {SECTION_KEYS.map((key) => (
          <div className="row" key={key}>
            <label className="check">
              <input
                type="checkbox"
                checked={f.sections[key].visible}
                onChange={(e) => setSection(key, { visible: e.target.checked })}
              />
              Show {key}
            </label>
            <input
              aria-label={`${key} heading`}
              value={f.sections[key].title}
              onChange={(e) => setSection(key, { title: e.target.value })}
            />
          </div>
        ))}
      </fieldset>

      <div className="row">
        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : "Save settings"}
        </button>
        <Status status={status} />
      </div>
    </form>
  );
}
