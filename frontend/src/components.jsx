import { useState } from "react";
import { api } from "./api";

export function Tags({ tags = [] }) {
  if (!tags.length) return null;
  return (
    <ul className="tags">
      {tags.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

export function ContactForm() {
  const empty = { name: "", email: "", message: "" };
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState({ state: "idle", text: "" });

  const on = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setStatus({ state: "sending", text: "" });
    try {
      await api("/contact", { method: "POST", body: form });
      setForm(empty);
      setStatus({ state: "ok", text: "Message sent. Thank you!" });
    } catch {
      setStatus({ state: "error", text: "Could not send the message. Please try again later." });
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>
        Name
        <input value={form.name} onChange={on("name")} required maxLength={200} />
      </label>
      <label>
        Email
        <input type="email" value={form.email} onChange={on("email")} required />
      </label>
      <label>
        Message
        <textarea rows={5} value={form.message} onChange={on("message")} required maxLength={5000} />
      </label>
      <button className="btn" disabled={status.state === "sending"}>
        {status.state === "sending" ? "Sending…" : "Send message"}
      </button>
      {status.text && <p className={`form-msg ${status.state}`}>{status.text}</p>}
    </form>
  );
}
