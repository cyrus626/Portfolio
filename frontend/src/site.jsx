import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { themeFromHex } from "./color";
import { useTheme } from "./theme";

const SiteCtx = createContext(null);

// Lets a newer frontend run against a backend that has not been updated yet.
const DEFAULT_SECTIONS = {
  projects: { visible: true, title: "Projects" },
  skills: { visible: true, title: "Skills" },
  about: { visible: true, title: "About" },
  experience: { visible: true, title: "Experience" },
  education: { visible: true, title: "Education" },
  contact: { visible: true, title: "Contact" },
};

export function SiteProvider({ children }) {
  const { applyDefault } = useTheme();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 3000);
    Promise.all([api("/settings"), api("/profile"), api("/projects"), api("/skills"), api("/experience").catch(() => []), api("/education").catch(() => [])])
      .then(([settings, profile, projects, skills, experience, education]) => {
        settings.sections = { ...DEFAULT_SECTIONS, ...settings.sections };
        setData({ settings, profile, projects, skills, experience, education });
        applyDefault(settings.default_theme);
      })
      .catch((e) => setError(e.message))
      .finally(() => clearTimeout(timer));
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!data) return;
    const root = document.documentElement.style;
    const t = themeFromHex(data.settings.accent_color);
    if (t) {
      root.setProperty("--hue", String(t.hue));
      root.setProperty("--k", String(t.k));
      root.setProperty("--on-accent", t.onAccent);
      root.setProperty("--al", t.accentL);
    } else {
      ["--hue", "--k", "--on-accent", "--al"].forEach((v) => root.removeProperty(v));
    }
  }, [data]);

  return <SiteCtx.Provider value={{ data, error, slow }}>{children}</SiteCtx.Provider>;
}

export const useSite = () => useContext(SiteCtx);
