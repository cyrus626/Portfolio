import { Link, Outlet, Route, Routes } from "react-router-dom";
import { ThemeProvider, useTheme } from "./theme";
import { SiteProvider, useSite } from "./site";
import Home from "./pages/Home.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import Admin from "./admin/Admin.jsx";

const SECTION_ORDER = ["projects", "skills", "about", "experience", "education", "contact"];

function Layout() {
  const { data, error, slow } = useSite();
  const { theme, choose } = useTheme();

  if (error)
    return (
      <div className="center">
        <p>Could not reach the server. Please try again in a moment.</p>
      </div>
    );
  if (!data)
    return (
      <div className="center">
        <div className="spinner" />
        {slow && <p className="muted">Waking up the server, this can take a few seconds…</p>}
      </div>
    );

  const { settings } = data;
  const sections = settings.sections;

  return (
    <>
      <header className="nav">
        <div className="container nav-inner">
          <Link to="/" className="brand">
            {settings.site_title}
          </Link>
          <nav>
            {SECTION_ORDER.filter((k) => sections[k].visible).map((k) => (
              <Link key={k} to={`/#${k}`}>
                {sections[k].title}
              </Link>
            ))}
            <button
              className="icon-btn"
              onClick={() => choose(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle light and dark theme"
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer>
        <div className="container">
          {settings.footer_text || `© ${new Date().getFullYear()} ${data.profile.name || settings.site_title}`}
        </div>
      </footer>
    </>
  );
}

function SiteLayout() {
  return (
    <SiteProvider>
      <Layout />
    </SiteProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Routes>
        {/* not linked anywhere on the public site */}
        <Route path="admin/*" element={<Admin />} />
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          <Route path="projects/:slug" element={<ProjectPage />} />
          <Route
            path="*"
            element={
              <div className="container section">
                <h1>Page not found</h1>
                <Link to="/">Back home</Link>
              </div>
            }
          />
        </Route>
      </Routes>
    </ThemeProvider>
  );
}
