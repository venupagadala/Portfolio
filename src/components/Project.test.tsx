import React from "react";
import { render, screen, within } from "@testing-library/react";
import Projects from "./Project";
import { projects } from "../data/resume";

const cardTitles = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);

describe("Projects", () => {
  test("shows the curated cards in a fixed order with the AI work first", () => {
    render(<Projects />);
    expect(cardTitles()).toEqual([
      "Venu AI SDLC",
      "ApplyTrack",
      "Talking Extrovert",
      "Movie Explorer",
      "Patient Dashboard",
      "JavaScript Polyfills",
    ]);
  });

  test("omits the low-signal repositories and slug-derived titles", () => {
    render(<Projects />);
    const text = document.body.textContent ?? "";
    ["Portfolio", "my-website", "Venu Ai Sdlc", "Things I build for fun", "No description yet."].forEach((s) =>
      expect(text).not.toContain(s)
    );
  });

  test("renders without calling GitHub and never shows the unavailable message", () => {
    const fetchSpy = jest.fn().mockRejectedValue(new Error("blocked"));
    global.fetch = fetchSpy;
    render(<Projects />);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.queryByText(/isn't responding/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(projects.length);
  });

  test("each card shows a description, technologies and a named GitHub link", () => {
    render(<Projects />);
    projects.forEach((p) => {
      const card = screen.getByRole("article", { name: p.name });
      expect(within(card).getByText(p.description)).toBeInTheDocument();
      expect(within(card).getByRole("list", { name: "Technologies used" }).children).toHaveLength(p.stack.length);
      const code = within(card).getByRole("link", { name: `Source code of ${p.name} on GitHub (opens in a new tab)` });
      expect(code).toHaveAttribute("href", `https://github.com/venupagadala/${p.repo}`);
      expect(code).toHaveAttribute("target", "_blank");
      expect(code).toHaveAttribute("rel", expect.stringContaining("noopener"));
    });
  });

  test("only Movie Explorer has a live demo, and it opens in a new tab", () => {
    render(<Projects />);
    const demos = screen.getAllByRole("link", { name: /^Live demo of/ });
    expect(demos).toHaveLength(1);
    expect(demos[0]).toHaveAccessibleName("Live demo of Movie Explorer (opens in a new tab)");
    expect(demos[0]).toHaveAttribute("href", "https://my-movie-explorer-puce.vercel.app");
    expect(demos[0]).toHaveAttribute("target", "_blank");
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs.some((h) => h?.includes("healthz") || h?.includes("talking-extrovert.vercel.app"))).toBe(false);
  });

  test("keeps the section intro and the View all on GitHub link", () => {
    render(<Projects />);
    expect(screen.getByText("Selected work")).toBeInTheDocument();
    expect(screen.getByText(/Selected AI and full stack projects/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View all on GitHub/ })).toHaveAttribute(
      "href",
      "https://github.com/venupagadala"
    );
  });
});
