import { createContext, useContext, useEffect, useState } from "react";

const ThemeCtx = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // A visitor's own choice is remembered and always wins over the site default.
  const choose = (t) => {
    setTheme(t);
    try {
      localStorage.setItem("theme", t);
    } catch {
      /* storage unavailable */
    }
  };

  const applyDefault = (t) => {
    try {
      if (localStorage.getItem("theme")) return;
    } catch {
      /* ignore */
    }
    setTheme(t);
  };

  return <ThemeCtx.Provider value={{ theme, choose, applyDefault }}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
