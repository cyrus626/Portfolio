import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { cvUrl, imageUrl } from "../api";
import { useSite } from "../site";
import { ContactForm, Tags } from "../components.jsx";
import HeroDecor from "../HeroDecor.jsx";
import Timeline from "../Timeline.jsx";
import { usePageMeta } from "../seo";

export default function Home() {
  const { data } = useSite();
  const { settings, profile, projects, skills, experience, education } = data;
  const sec = settings.sections;
  const { hash } = useLocation();

  const title = profile.name
    ? `${profile.name}${profile.headline ? " | " + profile.headline : ""}`
    : settings.site_title;
  usePageMeta(title, (profile.bio || profile.headline || "").replace(/\s+/g, " ").slice(0, 160));

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    else window.scrollTo(0, 0);
  }, [hash]);

  const skillGroups = skills.reduce((acc, s) => {
    (acc[s.category] ||= []).push(s);
    return acc;
  }, {});

  return (
    <>
      <section className="hero-wrap">
        {settings.hero_decoration && <HeroDecor />}
        <div className="hero container">
        <h1>{profile.name || "Your Name"}</h1>
        {profile.headline && <p className="lead">{profile.headline}</p>}
        <div className="actions">
          {sec.projects.visible && (
            <a className="btn" href="#projects">
              {settings.hero_primary_label}
            </a>
          )}
          {sec.contact.visible && (
            <a className="btn btn-ghost" href="#contact">
              {settings.hero_secondary_label}
            </a>
          )}
        </div>
        </div>
      </section>

      {sec.projects.visible && (
        <section id="projects" className="section container">
          <h2>{sec.projects.title}</h2>
          {projects.length === 0 ? (
            <p className="muted">No projects yet.</p>
          ) : (
            <div className="grid">
              {projects.map((p) => (
                <article key={p.id} className="card">
                  <Link to={`/projects/${p.slug}`} className="card-link">
                    {p.cover_image_id ? (
                      <img src={imageUrl(p.cover_image_id)} alt="" loading="lazy" />
                    ) : (
                      <div className="card-ph">{p.title}</div>
                    )}
                    <div className="card-body">
                      <h3>{p.title}</h3>
                      <p>{p.summary}</p>
                      <Tags tags={p.tags} />
                    </div>
                  </Link>
                  {(p.live_url || p.github_url) && (
                    <div className="card-actions">
                      {p.live_url && (
                        <a href={p.live_url} target="_blank" rel="noreferrer">
                          Live Demo
                        </a>
                      )}
                      {p.github_url && (
                        <a href={p.github_url} target="_blank" rel="noreferrer">
                          GitHub
                        </a>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {sec.skills.visible && skills.length > 0 && (
        <section id="skills" className="section container">
          <h2>{sec.skills.title}</h2>
          <div className="skill-groups">
            {Object.entries(skillGroups).map(([category, items]) => (
              <div key={category}>
                <h3>{category}</h3>
                <ul className="tags">
                  {items.map((s) => (
                    <li key={s.id}>{s.name}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {sec.about.visible && (
        <section id="about" className="section container">
          <h2>{sec.about.title}</h2>
          <div className="about">
            {profile.photo_image_id && (
              <img className="avatar" src={imageUrl(profile.photo_image_id)} alt={profile.name} />
            )}
            <div>
              <p className="bio">{profile.bio}</p>
              <div className="actions">
                {profile.has_cv && (
                  <a className="btn" href={cvUrl} target="_blank" rel="noreferrer">
                    Download CV
                  </a>
                )}
                {profile.github_url && (
                  <a className="btn btn-ghost" href={profile.github_url} target="_blank" rel="noreferrer">
                    GitHub
                  </a>
                )}
                {profile.linkedin_url && (
                  <a className="btn btn-ghost" href={profile.linkedin_url} target="_blank" rel="noreferrer">
                    LinkedIn
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {sec.experience.visible && experience.length > 0 && (
        <section id="experience" className="section container">
          <h2>{sec.experience.title}</h2>
          <Timeline items={experience} primary="role" secondary="organization" urlKey="org_url" />
        </section>
      )}

      {sec.education.visible && education.length > 0 && (
        <section id="education" className="section container">
          <h2>{sec.education.title}</h2>
          <Timeline items={education} primary="qualification" secondary="institution" urlKey="institution_url" />
        </section>
      )}

      {sec.contact.visible && (
        <section id="contact" className="section container narrow">
          <h2>{sec.contact.title}</h2>
          {profile.email && (
            <p className="muted">
              Or email me directly at <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </p>
          )}
          <ContactForm />
        </section>
      )}
    </>
  );
}
