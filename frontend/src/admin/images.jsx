import { useState } from "react";
import { imageUrl, uploadImage } from "../api";
import { useAuth } from "./auth";
import { useLoad } from "./hooks";

export function UploadButton({ onUploaded, label = "Upload new" }) {
  const { token } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pick(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      onUploaded(await uploadImage(file, token));
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <label className="btn btn-sm">
        {busy ? "Uploading…" : label}
        <input type="file" accept="image/*" hidden onChange={pick} disabled={busy} />
      </label>
      {err && <span className="form-msg error">{err}</span>}
    </>
  );
}

function Library({ onPick }) {
  const { data, error } = useLoad("/images");
  if (error) return <p className="form-msg error">{error}</p>;
  if (!data) return <div className="spinner" />;
  if (!data.length) return <p className="muted">No images uploaded yet.</p>;
  return (
    <div className="lib">
      {data.map((i) => (
        <button type="button" key={i.id} className="lib-item" onClick={() => onPick(i.id)} title={i.filename}>
          <img src={imageUrl(i.id)} alt={i.filename} loading="lazy" />
        </button>
      ))}
    </div>
  );
}

function ImageAdder({ onAdd }) {
  const [picking, setPicking] = useState(false);
  return (
    <div className="stack-col">
      <div className="row">
        <UploadButton onUploaded={(img) => onAdd(img.id)} />
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPicking(!picking)}>
          {picking ? "Close library" : "Pick existing"}
        </button>
      </div>
      {picking && (
        <Library
          onPick={(id) => {
            onAdd(id);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

export function ImageField({ label, value, onChange }) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="imgfield">
        {value ? <img className="thumb" src={imageUrl(value)} alt="" /> : <div className="thumb ph">None</div>}
        <div className="stack-col">
          <ImageAdder onAdd={onChange} />
          {value && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange(null)}>
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function MultiImageField({ label, value, onChange }) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      {value.length > 0 && (
        <div className="thumbs">
          {value.map((id) => (
            <div key={id} className="thumb-wrap">
              <img className="thumb" src={imageUrl(id)} alt="" />
              <button
                type="button"
                className="x"
                aria-label="Remove image"
                onClick={() => onChange(value.filter((v) => v !== id))}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      <ImageAdder onAdd={(id) => !value.includes(id) && onChange([...value, id])} />
    </div>
  );
}
