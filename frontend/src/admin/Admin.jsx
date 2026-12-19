import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../theme";
import { AuthProvider, useAuth } from "./auth";
import ProjectsPanel from "./ProjectsPanel.jsx";
import SkillsPanel from "./SkillsPanel.jsx";
import ProfilePanel from "./ProfilePanel.jsx";
import SettingsPanel from "./SettingsPanel.jsx";
import ImagesPanel from "./ImagesPanel.jsx";
import MessagesPanel from "./MessagesPanel.jsx";
import { EducationPanel, ExperiencePanel } from "./TimelinePanel.jsx";

const TABS = [
  ["projects", "Projects", ProjectsPanel],
  ["skills", "Skills", SkillsPanel],
  ["profile", "Profile", ProfilePanel],
  ["experience", "Experience", ExperiencePanel],
  ["education", "Education", EducationPanel],
  ["settings", "Site & theme", SettingsPanel],
  ["images", "Images", ImagesPanel],
  ["messages", "Messages", MessagesPanel],
];

function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(username, password);
    } catch (err) {
      setError(
        err.status === 429 ? "Too many attempts. Wait a minute and try again." : err.status === 401 ? "Wrong username or password." : err.message
      );
      setBusy(false);
    }
  }

  return (
    <form className="login form" onSubmit={submit}>
      <h2>Admin login</h2>
      <label>
        Username
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      <button className="btn" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
      {error && <p className="form-msg error">{error}</p>}
    </form>
  );
}

function Shell() {
  const { token, logout } = useAuth();
  const { theme, choose } = useTheme();
  const [tab, setTab] = useState("projects");

  // keep the admin out of search engines
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    document.title = "Admin";
    return () => meta.remove();
  }, []);

  if (!token) return <Login />;
  const Panel = TABS.find((t) => t[0] === tab)[2];

  return (
    <div className="admin">
      <div className="admin-bar">
        <div className="container">
          <strong>Admin</strong>
          <Link to="/">View site</Link>
          <button className="icon-btn" onClick={() => choose(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
            {theme === "dark" ? "☀" : "☾"}
          </button>
          <button className="btn btn-sm btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
      <div className="container">
        <div className="tabs">
          {TABS.map(([key, label]) => (
            <button key={key} className={`tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
        <div className="panel">
          <Panel key={tab} />
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
