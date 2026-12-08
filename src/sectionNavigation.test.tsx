import React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { showSection } from "./sectionNavigation";

const scrollIntoView = jest.fn();
const scrollTo = jest.fn();
let reducedMotion = false;
// jsdom has no layout: every heading sits far below the top unless a test says otherwise.
let headingTops: Record<string, number> = {};

beforeEach(() => {
  headingTops = {};
  jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return { top: headingTops[this.id] ?? 2000 } as DOMRect;
  });
  window.history.replaceState(null, "", "/");
  scrollIntoView.mockClear();
  scrollTo.mockClear();
  window.scrollTo = scrollTo;
  reducedMotion = false;
  Element.prototype.scrollIntoView = scrollIntoView;
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce") && reducedMotion,
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => jest.restoreAllMocks());

const nav = () => screen.getByRole("navigation", { name: "Main" });
const navLink = (name: string) => within(nav()).getByRole("link", { name });
const heading = (name: string, level = 2) => screen.findByRole("heading", { level, name });
const scrolledSection = (call = 0) => scrollIntoView.mock.instances[call] as HTMLElement;

describe("skip link", () => {
  test("moves focus to the main area so the next Tab enters the content, without a history entry", () => {
    render(<App />);
    userEvent.click(screen.getByRole("link", { name: "Skip to content" }));
    expect(document.getElementById("main-content")).toHaveFocus();
    expect(window.location.hash).toBe("");
    userEvent.tab();
    expect(screen.getByRole("link", { name: "Read my experience" })).toHaveFocus();
  });
});

describe("navigation links", () => {
  test("focus the section heading, add the hash and scroll smoothly", async () => {
    render(<App />);
    const projects = await heading("Projects");
    userEvent.click(navLink("Projects"));
    expect(projects).toHaveFocus();
    expect(window.location.hash).toBe("#projects");
    expect(scrolledSection().id).toBe("projects");
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
    userEvent.tab();
    expect(screen.getByRole("link", { name: "View all on GitHub" })).toHaveFocus();
  });

  test("scroll without animation when the visitor asks for reduced motion", () => {
    reducedMotion = true;
    render(<App />);
    userEvent.click(navLink("Skills"));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
    expect(document.getElementById("expertise-title")).toHaveFocus();
  });

  test("the brand link goes to the hero heading and marks no section", () => {
    render(<App />);
    userEvent.click(screen.getByRole("link", { name: "Venu Pagadala" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(window.location.hash).toBe("#about");
    expect(within(nav()).queryByRole("link", { current: "location" })).toBeNull();
  });

  test("choosing the section already in the address bar adds no history entry", () => {
    render(<App />);
    userEvent.click(navLink("Education"));
    const entries = window.history.length;
    userEvent.click(navLink("Education"));
    expect(window.history.length).toBe(entries);
  });

  test.each([{ ctrlKey: true }, { button: 1 }])("a modified click %p is left to the browser", (init) => {
    render(<App />);
    fireEvent.click(navLink("Education"), init);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("");
  });

  test("Back returns to the earlier section and then to the start", async () => {
    render(<App />);
    userEvent.click(navLink("Experience"));
    userEvent.click(navLink("Education"));
    scrollIntoView.mockClear();
    act(() => window.history.back());
    await waitFor(() => expect(window.location.hash).toBe("#experience"));
    await waitFor(() => expect(document.getElementById("experience-title")).toHaveFocus());
    expect(scrolledSection().id).toBe("experience");
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
    act(() => window.history.back());
    await waitFor(() => expect(window.location.hash).toBe(""));
  });

  test("Back to the bare address puts focus back at the start of the page", async () => {
    render(<App />);
    userEvent.click(navLink("Experience"));
    userEvent.click(screen.getAllByRole("button", { name: /more details/i })[0]);
    userEvent.click(navLink("Education"));
    expect(document.getElementById("education-title")).toHaveFocus();
    act(() => window.history.go(-2));
    await waitFor(() => expect(window.location.hash).toBe(""));
    await waitFor(() => expect(document.body).toHaveFocus());
    expect(document.body).not.toHaveAttribute("tabindex");
    userEvent.tab();
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveFocus();
  });
});

describe("scrolling by hand during a navigation scroll", () => {
  const input: [string, () => void][] = [
    ["wheel", () => fireEvent.wheel(window)],
    ["touch", () => fireEvent.touchStart(window)],
    ["a scroll key", () => fireEvent.keyDown(window, { key: "PageDown" })],
    ["the scrollbar", () => fireEvent.mouseDown(document.documentElement)],
  ];

  test.each(input)("%s stops the smooth scroll where it is, once", (_, scrollByHand) => {
    render(<App />);
    userEvent.click(navLink("Education"));
    expect(scrollTo).not.toHaveBeenCalled();
    scrollByHand();
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith(window.scrollX, window.scrollY);
    scrollByHand();
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(window.location.hash).toBe("#education");
  });

  test("keys that do not scroll leave the navigation scroll alone", () => {
    render(<App />);
    userEvent.click(navLink("Education"));
    fireEvent.keyDown(window, { key: "Tab" });
    fireEvent.mouseDown(screen.getByRole("main"));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test("a scroll that has finished is not interrupted by later hand scrolling", async () => {
    render(<App />);
    userEvent.click(navLink("Education"));
    await act(async () => {
      fireEvent(window, new Event("scrollend"));
    });
    fireEvent.wheel(window);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test("reduced motion jumps at once and does not wait for a scroll to end", async () => {
    reducedMotion = true;
    render(<App />);
    userEvent.click(navLink("Education"));
    await act(async () => undefined);
    fireEvent.wheel(window);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("web fonts arriving after the scroll", () => {
  let fontsLoaded: () => void;
  beforeEach(() => {
    const ready = new Promise<void>((resolve) => (fontsLoaded = resolve));
    Object.defineProperty(document, "fonts", { value: { ready }, configurable: true });
  });
  afterEach(() => delete (document as { fonts?: unknown }).fonts);

  test("bring the section back to the top once they have loaded", async () => {
    window.history.replaceState(null, "", "/#experience");
    render(<App />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    await act(async () => fontsLoaded());
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrolledSection(1).id).toBe("experience");
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: "auto", block: "start" });
  });

  test("leave the page where the visitor scrolled it", async () => {
    window.history.replaceState(null, "", "/#experience");
    render(<App />);
    fireEvent.wheel(window);
    await act(async () => fontsLoaded());
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  test("do not pull the page back after Back to the bare address", async () => {
    render(<App />);
    userEvent.click(navLink("Experience"));
    act(() => window.history.back());
    await waitFor(() => expect(window.location.hash).toBe(""));
    scrollIntoView.mockClear();
    await act(async () => fontsLoaded());
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

describe("mobile menu", () => {
  test("choosing a section closes the menu and moves focus to the heading", () => {
    render(<App />);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(navLink("Education"));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("education-title")).toHaveFocus();
    expect(window.location.hash).toBe("#education");
  });
});

describe("Experience company index", () => {
  test("focuses the role title, adds the hash and respects reduced motion", () => {
    reducedMotion = true;
    render(<App />);
    const index = screen.getByRole("navigation", { name: "Jump to a company" });
    userEvent.click(within(index).getAllByRole("link")[1]);
    const card = scrolledSection();
    expect(card.id).toMatch(/^xp-/);
    expect(window.location.hash).toBe(`#${card.id}`);
    expect(screen.getByRole("heading", { level: 3, name: within(card).getByRole("heading", { level: 3 }).textContent! })).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
  });
});

describe("opening a link with a hash", () => {
  test("shows the section named in the address bar, without animation", async () => {
    window.history.replaceState(null, "", "/#projects");
    render(<App />);
    const projects = await heading("Projects");
    await waitFor(() => expect(projects).toHaveFocus());
    expect(scrolledSection().id).toBe("projects");
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
  });

  test("waits for a section that is still loading, then shows it", async () => {
    const page = document.body.appendChild(document.createElement("div"));
    page.innerHTML = '<div aria-busy="true"></div>';
    showSection("late", false);
    expect(scrollIntoView).not.toHaveBeenCalled();
    page.innerHTML = '<section id="late"><h2>Late</h2></section>';
    await waitFor(() => expect(screen.getByRole("heading", { name: "Late" })).toHaveFocus());
    expect(scrolledSection().id).toBe("late");
    page.remove();
  });

  test("Back to the bare address cancels a wait still pending for the section", async () => {
    const page = document.body.appendChild(document.createElement("div"));
    page.innerHTML = '<div aria-busy="true"></div>';
    const { unmount } = render(<App />);
    window.history.pushState(null, "", "#late");
    showSection("late", false);
    window.history.pushState(null, "", "/");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await act(() => new Promise((r) => requestAnimationFrame(() => r(undefined))));
    page.innerHTML = '<section id="late"><h2>Late</h2></section>';
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Late" })).not.toHaveFocus();
    unmount();
    page.remove();
  });

  test.each(["#nope", "#%", "#"])("leaves the page at the top for %s", async (hash) => {
    const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
    window.history.replaceState(null, "", `/${hash}`);
    render(<App />);
    await heading("Projects");
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(document.body).toHaveFocus();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("current section marker", () => {
  test("marks nothing while the hero fills the screen", () => {
    headingTops = { "experience-title": 700 };
    render(<App />);
    expect(within(nav()).queryByRole("link", { current: "location" })).toBeNull();
  });

  test("marks only the section whose heading has reached the top", async () => {
    headingTops = { "experience-title": -900, "featured-title": -300, "expertise-title": 600 };
    render(<App />);
    await waitFor(() => expect(within(nav()).getAllByRole("link", { current: "location" })).toHaveLength(1));
    expect(navLink("Work")).toHaveAttribute("aria-current", "location");
  });
});
