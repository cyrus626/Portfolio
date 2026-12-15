import { useState } from "react";
import { imageUrl } from "../api";
import { useAuth } from "./auth";
import { useLoad } from "./hooks.jsx";
import { UploadButton } from "./images.jsx";

export default function ImagesPanel() {
  const { call } = useAuth();
  const { data, error, reload } = useLoad("/images");
  const [msg, setMsg] = useState("");

  async function remove(i) {
    if (!window.confirm("Delete this image? Any project using it will show a broken image.")) return;
    try {
      await call(`/images/${i.id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  const totalKb = data ? Math.round(data.reduce((n, i) => n + i.size, 0) / 1024) : 0;

  return (
    <>
      <div className="panel-head">
        <h2>Images</h2>
        <UploadButton label="Upload image" onUploaded={reload} />
      </div>
      {data && (
        <p className="muted">
          {data.length} images, {totalKb} KB in total
        </p>
      )}
      {msg && <p className="form-msg error">{msg}</p>}
      {error && <p className="form-msg error">{error}</p>}
      <div className="lib wide">
        {data?.map((i) => (
          <div key={i.id} className="img-card">
            <img src={imageUrl(i.id)} alt={i.filename} loading="lazy" />
            <small>
              #{i.id} · {Math.round(i.size / 1024)} KB
            </small>
            <button className="btn btn-sm btn-danger" onClick={() => remove(i)}>
              Delete
            </button>
          </div>
        ))}
      </div>
      {data && data.length === 0 && <p className="muted">No images yet.</p>}
    </>
  );
}
