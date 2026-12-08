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
  // Set only when a retry fails; emptied when the next retry starts.
  const [retryFailed, setRetryFailed] = useState(false);
  const focusOnLoad = useRef(false);

  const attempt = (isRetry: boolean) =>
    load().then(
      (loaded) => setSection(() => loaded.default),
      () => {
        setFailures((count) => count + 1);
        if (isRetry) setRetryFailed(true);
      }
    );

  useEffect(() => {
    attempt(false);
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
    setRetryFailed(false);
    focusOnLoad.current = true;
    attempt(true).then(() => setRetrying(false));
  };

  const stillFailed = `${subject} still didn't load. Try again in a moment, or email me at ${profile.email}.`;
  // One polite live region, always in the page and empty at load. It is emptied when a retry
  // starts and given the message when that retry fails, so every failed retry is announced.
  const status = (
    <p role="status" className="late-section__status">
      {retryFailed ? stillFailed : ""}
    </p>
  );

  if (Section)
    return (
      <>
        {frame(<Section />)}
        {status}
      </>
    );
  if (!failures)
    return (
      <>
        <div className="section" aria-busy="true" />
        {status}
      </>
    );

  return (
    <>
      {frame(
        <section id={id} className="section" aria-labelledby={`${id}-title`}>
          <header className="section-head">
            <p className="kicker">{kicker}</p>
            <h2 id={`${id}-title`}>{title}</h2>
          </header>
          <div className="notice notice--failure">
            <p>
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
      {status}
    </>
  );
}

export default LateSection;
