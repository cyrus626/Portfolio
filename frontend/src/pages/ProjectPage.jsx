import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { api, imageUrl } from "../api";
import { Tags } from "../components.jsx";
import { usePageMeta } from "../seo";
import { useSite } from "../site";

export default function ProjectPage() {
  const { slug } = useParams();
  const [project, setProject] = useState(null);
  const [error, setError] = useState(false);
  const { data } = useSite();

  useEffect(() => {
    setProject(null);
    setError(false);
    window.scrollTo(0, 0);
    api(`/projects/${slug}`)
      .then(setProject)
      .catch(() => setError(true));
  }, [slug]);

  usePageMeta(project ? `${project.title} | ${data.settings.site_title}` : undefined, project?.summary);

  if (error)
    return (
      <div className="container section">
        <p>Project not found.</p>
        <Link to="/#projects">← All projects</Link>
      </div>
    );
  if (!project)
    return (
      <div className="container section">
        <div className="spinner" />
      </div>
    );

  return (
    <article className="container narrow section project">
      <Link to="/#projects" className="back">
        ← All projects
      </Link>
      <h1>{project.title}</h1>
      <p className="lead">{project.summary}</p>
      <Tags tags={project.tags} />
      <div className="actions">
        {project.live_url && (
          <a className="btn" href={project.live_url} target="_blank" rel="noreferrer">
            Live Demo
          </a>
        )}
        {project.github_url && (
          <a className="btn btn-ghost" href={project.github_url} target="_blank" rel="noreferrer">
            GitHub
          </a>
        )}
      </div>
      {project.cover_image_id && <img className="cover" src={imageUrl(project.cover_image_id)} alt="" />}
      <div className="prose">
        <ReactMarkdown>{project.case_study}</ReactMarkdown>
      </div>
      {project.screenshot_ids.length > 0 && (
        <div className="shots">
          {project.screenshot_ids.map((id) => (
            <img key={id} src={imageUrl(id)} alt="" loading="lazy" />
          ))}
        </div>
      )}
    </article>
  );
}
