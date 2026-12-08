import React from "react";
import "../assets/styles/Project.scss";
import { profile, projects, Project } from "../data/resume";
import { GitHubIcon } from "./Icons";

const RepoIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path
      fill="currentColor"
      d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.71 1.71.75.75 0 0 1-1.07 1.06A2.49 2.49 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.71A2.49 2.49 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.09a.25.25 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"
    />
  </svg>
);

const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

function RepoCard({ project }: { project: Project }) {
  const titleId = `repo-${project.repo}`;
  return (
    <article className="repo-card" aria-labelledby={titleId}>
      <header className="repo-card__head">
        <span className="repo-card__icon">
          <RepoIcon />
        </span>
        <div className="repo-card__titles">
          <h3 id={titleId}>{project.name}</h3>
          <code>{project.repo}</code>
        </div>
      </header>

      <p className="repo-card__desc">{project.description}</p>

      <ul className="repo-card__stack" aria-label="Technologies used">
        {project.stack.map((tech) => (
          <li key={tech}>{tech}</li>
        ))}
      </ul>

      <footer className="repo-card__foot">
        <span className="repo-card__links">
          {project.demo && (
            <a
              href={project.demo}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Live demo of ${project.name} (opens in a new tab)`}
            >
              Live demo <ArrowIcon />
            </a>
          )}
          <a
            href={`${profile.github}/${project.repo}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Source code of ${project.name} on GitHub (opens in a new tab)`}
          >
            Code <ArrowIcon />
          </a>
        </span>
      </footer>
    </article>
  );
}

function Projects() {
  return (
    <section id="projects" className="section projects" aria-labelledby="projects-title">
      <header className="section-head projects__header">
        <div>
          <p className="kicker">Selected work</p>
          <h2 id="projects-title">Projects</h2>
          <p>Selected AI and full stack projects, from coding-agent tooling to web apps.</p>
        </div>
        <a className="button button--plain" href={profile.github} target="_blank" rel="noopener noreferrer">
          <GitHubIcon /> View all on GitHub
        </a>
      </header>

      <div className="repo-grid">
        {projects.map((project) => (
          <RepoCard key={project.repo} project={project} />
        ))}
      </div>
    </section>
  );
}

export default Projects;
