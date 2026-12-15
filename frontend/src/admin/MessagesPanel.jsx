import { useState } from "react";
import { useAuth } from "./auth";
import { useLoad } from "./hooks.jsx";

export default function MessagesPanel() {
  const { call } = useAuth();
  const { data, error, reload } = useLoad("/contact");
  const [msg, setMsg] = useState("");

  async function remove(m) {
    if (!window.confirm("Delete this message?")) return;
    try {
      await call(`/contact/${m.id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  return (
    <>
      <h2>Messages</h2>
      {msg && <p className="form-msg error">{msg}</p>}
      {error && <p className="form-msg error">{error}</p>}
      {data && data.length === 0 && <p className="muted">No messages yet.</p>}
      <div className="list">
        {data?.map((m) => (
          <div className="item" key={m.id} style={{ alignItems: "flex-start" }}>
            <div className="grow">
              <strong>{m.name}</strong> <a href={`mailto:${m.email}`}>{m.email}</a>
              <p>{new Date(m.created_at).toLocaleString()}</p>
              <p style={{ whiteSpace: "pre-wrap", color: "var(--text)", marginTop: "0.5rem" }}>{m.message}</p>
            </div>
            <button className="btn btn-sm btn-danger" onClick={() => remove(m)}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
