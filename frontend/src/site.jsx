import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { themeFromHex } from "./color";
import { useTheme } from "./theme";

const SiteCtx = createContext(null);

export function SiteProvider({ children }) {
  const { applyDefault } = useTheme();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 3000);
    Promise.all([api("/settings"), api("/profile"), api("/projects"), api("/skills")])
      .then(([settings, profile, projects, skills]) => {
        setData({ settings, profile, projects, skills });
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
    document.title = data.settings.site_title;
  }, [data]);

  return <SiteCtx.Provider value={{ data, error, slow }}>{children}</SiteCtx.Provider>;
}

export const useSite = () => useContext(SiteCtx);
