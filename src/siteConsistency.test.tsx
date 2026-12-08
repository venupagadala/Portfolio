import fs from "fs";
import path from "path";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import Experience from "./components/Experience";

const read = (...parts: string[]) => fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");

describe("consistent job title and employer name", () => {
  test("the installed-app name carries the page title's job title", () => {
    const manifest = JSON.parse(read("public", "manifest.json"));
    expect(manifest.name).toContain("Senior AI Full Stack Engineer");
    expect(manifest.short_name).toBe("Venu Pagadala");
  });

  test("the structured data is a valid Person with the displayed employer", () => {
    const html = read("public", "index.html");
    const scripts = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g));
    const people = scripts.map((m) => JSON.parse(m[1])).filter((d) => d["@type"] === "Person");
    expect(people).toHaveLength(1);
    expect(people[0].jobTitle).toBe("Senior AI Full Stack Engineer");
    expect(people[0].worksFor.name).toBe("HD Supply / Home Depot");
  });
});

describe("experience card controls", () => {
  test("every expand control reads in sentence case and collapses to Less", () => {
    render(<Experience />);
    const toggles = screen.getAllByRole("button", { name: /^More details \(\d+\)$/ });
    expect(toggles).toHaveLength(3);
    toggles.forEach((toggle) => {
      fireEvent.click(toggle);
      expect(toggle).toHaveTextContent(/^Less$/);
    });
  });

  test("the toggle and the HD Supply site link are not uppercased by CSS", () => {
    const css = read("src", "assets", "styles", "ExperienceBrands.scss");
    const rules = Array.from(css.matchAll(/\.(?:xp-toggle|xp-live__ring)\s*\{([^{}]*)/g));
    expect(rules.length).toBeGreaterThanOrEqual(4);
    rules.forEach((rule) => {
      expect(rule[1]).not.toMatch(/text-transform\s*:\s*uppercase/);
      expect(rule[1]).not.toMatch(/letter-spacing\s*:\s*0?\.\d/);
    });
  });
});
