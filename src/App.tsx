import React, { ReactNode, useEffect, useState } from "react";
import {
  Main,
  Expertise,
  Experience,
  FeaturedWork,
  Education,
  Navigation,
  Footer,
} from "./components";
import LateSection from "./components/LateSection";
import { MeadowEdge, Sprig } from "./components/Scenery";
import { skipToMain, useHashNavigation } from "./sectionNavigation";
import "./index.scss";

// Below-the-fold sections that pull in extra dependencies load on demand.
const loadProjects = () => import("./components/Project");
const loadContact = () => import("./components/Contact");

const inMeadow = (content: ReactNode) => (
  <div className="meadow-band">
    <MeadowEdge />
    <div className="meadow">{content}</div>
    <MeadowEdge flip />
  </div>
);

type Mode = "light" | "dark";

function initialMode(): Mode {
  try {
    const saved = localStorage.getItem("theme-mode");
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* storage blocked: fall through to system preference */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function App() {
  const [mode, setMode] = useState<Mode>(initialMode);

  const handleModeChange = () => setMode((m) => (m === "dark" ? "light" : "dark"));

  useEffect(() => {
    try {
      localStorage.setItem("theme-mode", mode);
    } catch {
      /* ignore */
    }
    document.documentElement.style.colorScheme = mode;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", mode === "dark" ? "#18211c" : "#f6f1e6");
  }, [mode]);

  useHashNavigation();

  return (
    <div className={`main-container ${mode === "dark" ? "dark-mode" : "light-mode"}`}>
      <a className="skip-link" href="#main-content" onClick={skipToMain}>
        Skip to content
      </a>
      <Navigation parentToChild={{ mode }} modeChange={handleModeChange} />
      <main id="main-content" tabIndex={-1}>
        <Main />
        <Experience />
        <Sprig />
        <FeaturedWork />
        <div className="meadow-band">
          <MeadowEdge />
          <div className="meadow">
            <Expertise />
          </div>
          <MeadowEdge flip />
        </div>
        <Education />
        <LateSection
          id="projects"
          kicker="Selected work"
          title="Projects"
          subject="Projects"
          retryLabel="Try loading Projects again"
          load={loadProjects}
          frame={inMeadow}
        />
        <LateSection
          id="contact"
          kicker="Say hello"
          title="Contact"
          subject="The contact form"
          retryLabel="Try loading the contact form again"
          load={loadContact}
        />
      </main>
      <Footer />
    </div>
  );
}

export default App;
