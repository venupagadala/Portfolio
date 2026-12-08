import fs from "fs";
import path from "path";
import React from "react";
import { render } from "@testing-library/react";
import Footer from "./components/Footer";

const read = (...parts: string[]) => fs.readFileSync(path.join(__dirname, ...parts), "utf8");
const indexScss = read("index.scss");

const AA_TEXT = 4.5;
const PAPER_TEXT = "#f3eedf";

// The light palette is the first block of custom properties, the dark one follows `.dark-mode`.
const [lightBlock, darkBlock] = indexScss.split(".main-container.dark-mode");
const token = (block: string, name: string) => {
  const match = block.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`--${name} is not defined`);
  return match[1].toLowerCase();
};

const channel = (hex: string, offset: number) => {
  const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("light-mode text contrast", () => {
  const surfaces = ["paper", "sky", "meadow"];

  test.each(surfaces)("section labels and the greeting read at 4.5:1 on %s", (surface) => {
    expect(contrast(token(lightBlock, "sage-text"), token(lightBlock, surface))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  test("the hovered solid button and Send message keep paper text at 4.5:1", () => {
    expect(contrast(token(lightBlock, "paper"), token(lightBlock, "olive-hover"))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  test("the footer text reads at 4.5:1 on the footer band", () => {
    expect(contrast(PAPER_TEXT, token(lightBlock, "footer-band"))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  test("dark mode keeps its colours and still passes", () => {
    expect(token(darkBlock, "sage-text")).toBe("#9dbb84");
    expect(token(darkBlock, "olive-hover")).toBe("#9dbb84");
    expect(token(darkBlock, "footer-band")).toBe("#1c2a22");
    expect(contrast(token(darkBlock, "sage-text"), token(darkBlock, "paper"))).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(token(darkBlock, "paper"), token(darkBlock, "olive-hover"))).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrast(PAPER_TEXT, token(darkBlock, "footer-band"))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  test("decorative sage and the hero hills are unchanged", () => {
    expect(token(lightBlock, "sage")).toBe("#6f8b58");
    expect(token(lightBlock, "hill-near")).toBe("#6f8b58");
  });
});

describe("text colours are wired to the text-safe tokens", () => {
  const rule = (file: string, selector: string) => {
    const css = read(...file.split("/"));
    const match = css.match(new RegExp(`${selector}\\s*\\{([^{}]*)`));
    if (!match) throw new Error(`${selector} not found in ${file}`);
    return match[1];
  };

  test.each([
    ["index.scss", "\\.kicker"],
    ["assets/styles/Main.scss", "&__hello"],
    ["assets/styles/Education.scss", "&__label"],
  ])("%s %s uses --sage-text", (file, selector) => {
    expect(rule(file, selector)).toContain("color: var(--sage-text)");
  });

  test.each([
    ["index.scss", "&--solid"],
    ["components/contact.scss", "&:hover:not\\(:disabled\\)"],
  ])("%s hover state uses --olive-hover", (file, selector) => {
    const css = read(...file.split("/"));
    const hover = css.slice(css.indexOf(selector.replace(/\\/g, "")));
    expect(hover).toMatch(/background: var\(--olive-hover\)[\s\S]*?border-color: var\(--olive-hover\)/);
  });

  test("the footer band and its front hill share one colour", () => {
    expect(rule("assets/styles/Footer.scss", "&__inner")).toContain("background: var(--footer-band)");
    const { container } = render(<Footer />);
    const hills = container.querySelectorAll("svg path");
    expect(hills[1].getAttribute("fill")).toBe("var(--footer-band)");
  });
});
