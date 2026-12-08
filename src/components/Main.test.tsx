import React from "react";
import { render, screen } from "@testing-library/react";
import Main from "./Main";
import { profile } from "../data/resume";

const MAX_SUMMARY_WORDS = 40;

describe("Hero", () => {
  test("summary is short and states role, experience, AI work and openness to roles", () => {
    render(<Main />);
    const summary = screen.getByText(/open to new/i);
    const words = (summary.textContent ?? "").trim().split(/\s+/);
    expect(words.length).toBeLessThanOrEqual(MAX_SUMMARY_WORDS);
    expect(summary).toHaveTextContent(/AI full stack engineer/);
    expect(summary).toHaveTextContent(/5\+ years/);
    expect(summary).toHaveTextContent(/LLM|RAG/);
  });

  test("keeps the title and the LinkedIn, GitHub and email links", () => {
    render(<Main />);
    expect(screen.getByText(/Senior AI Full Stack Engineer/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", profile.linkedin);
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", profile.github);
    expect(screen.getByRole("link", { name: profile.email })).toHaveAttribute(
      "href",
      `mailto:${profile.email}`
    );
  });

  test("hero contact links come before any other link outside the navigation", () => {
    render(<Main />);
    const names = screen.getAllByRole("link").map((l) => l.textContent);
    expect(names).toEqual(["Read my experience", "Get in touch", "LinkedIn", "GitHub", profile.email]);
  });
});
