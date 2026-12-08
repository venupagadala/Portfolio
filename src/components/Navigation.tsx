import React, { useEffect, useState } from "react";
import { CloseIcon, DarkModeIcon, LightModeIcon, MenuIcon } from "./Icons";
import { HEADING_AT_TOP, sectionLinkClick } from "../sectionNavigation";
import "../assets/styles/Navigation.scss";

const navItems: [label: string, id: string][] = [
  ["Experience", "experience"],
  ["Work", "work"],
  ["Skills", "expertise"],
  ["Education", "education"],
  ["Projects", "projects"],
  ["Contact", "contact"],
];

type Props = {
  parentToChild: { mode: "light" | "dark" };
  modeChange: () => void;
};

function Navigation({ parentToChild, modeChange }: Props) {
  const { mode } = parentToChild;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");

  // Mark the last section whose heading has reached the top of the viewport.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = "";
      navItems.forEach(([, id]) => {
        const heading = document.getElementById(id)?.querySelector("h2");
        if (heading && heading.getBoundingClientRect().top <= HEADING_AT_TOP) current = id;
      });
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // Close the mobile menu on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const closeMenu = () => setOpen(false);

  return (
    <header className={`site-nav${open ? " is-open" : ""}`}>
      <nav className="site-nav__bar" aria-label="Main">
        <a className="site-nav__brand" href="#about" onClick={sectionLinkClick("about", closeMenu)}>
          Venu Pagadala
        </a>

        <ul className="site-nav__links" id="site-nav-links">
          {navItems.map(([label, id]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={sectionLinkClick(id, closeMenu)}
                aria-current={active === id ? "location" : undefined}
                className={active === id ? "is-active" : undefined}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="site-nav__icon"
          onClick={modeChange}
          aria-label={mode === "dark" ? "Switch to morning (light) theme" : "Switch to evening (dark) theme"}
          title={mode === "dark" ? "Morning" : "Evening"}
        >
          {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
        </button>

        <button
          type="button"
          className="site-nav__icon site-nav__toggle"
          aria-expanded={open}
          aria-controls="site-nav-links"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </nav>
    </header>
  );
}

export default Navigation;
