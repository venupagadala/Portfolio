import React, { ComponentType, ReactNode, useEffect, useRef, useState } from "react";
import { profile } from "../data/resume";
import { focusHeading } from "../sectionNavigation";
import "../assets/styles/Notice.scss";

type Props = {
  id: string;
  kicker: string;
  title: string;
  /** Opens the failure message: "Projects", "The contact form". */
  subject: string;
  /** Accessible name of the retry button, so two failed sections are told apart. */
  retryLabel: string;
  load: () => Promise<{ default: ComponentType }>;
  /** Frames the loaded or failed section, as the section's page design does. */
  frame?: (content: ReactNode) => ReactNode;
};

/**
 * A below-the-fold section loaded on demand. While it loads, a blank placeholder;
 * if it cannot be loaded, its heading and a message with a way to try again, so the
 * rest of the page and links to the section keep working.
 */
function LateSection({ id, kicker, title, subject, retryLabel, load, frame = (content) => content }: Props) {
  const [Section, setSection] = useState<ComponentType | null>(null);
  const [failures, setFailures] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const focusOnLoad = useRef(false);

  const attempt = () =>
    load().then(
      (loaded) => setSection(() => loaded.default),
      () => setFailures((count) => count + 1)
    );

  useEffect(() => {
    attempt();
    // Load once, when the section mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!Section || !focusOnLoad.current) return;
    focusOnLoad.current = false;
    focusHeading(document.getElementById(id)!);
  }, [Section, id]);

  const retry = () => {
    if (retrying) return;
    setRetrying(true);
    focusOnLoad.current = true;
    attempt().then(() => setRetrying(false));
  };

  if (Section) return <>{frame(<Section />)}</>;
  if (!failures) return <div className="section" aria-busy="true" />;

  return (
    <>
      {frame(
        <section id={id} className="section" aria-labelledby={`${id}-title`}>
          <header className="section-head">
            <p className="kicker">{kicker}</p>
            <h2 id={`${id}-title`}>{title}</h2>
          </header>
          <div className="notice notice--failure">
            {/* Keyed on the failure count: each failed attempt mounts a fresh live region, so it is
                announced again. The message stays in place while a retry runs. */}
            <p role="status" key={failures}>
              {failures > 1
                ? `${subject} still didn't load. Try again in a moment, or email me at `
                : `${subject} didn't load. Check your connection and try again, or email me at `}
              <a href={`mailto:${profile.email}`}>{profile.email}</a>.
            </p>
            <button
              type="button"
              className="notice__dismiss"
              aria-label={retryLabel}
              aria-disabled={retrying}
              onClick={retry}
            >
              {retrying ? "Trying again…" : "Try again"}
            </button>
          </div>
        </section>
      )}
    </>
  );
}

export default LateSection;
