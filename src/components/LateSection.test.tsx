import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LateSection from "./LateSection";
import { profile } from "../data/resume";
import { showSection } from "../sectionNavigation";

const Loaded = () => (
  <section id="projects" aria-labelledby="projects-title">
    <h2 id="projects-title">Projects</h2>
    <a href="#top">First control</a>
  </section>
);

const section = (load: () => Promise<{ default: React.ComponentType }>) => (
  <LateSection
    id="projects"
    kicker="Selected work"
    title="Projects"
    subject="Projects"
    retryLabel="Try loading Projects again"
    load={load}
  />
);

const failing = () => jest.fn().mockRejectedValue(new Error("offline"));
const retryButton = () => screen.getByRole("button", { name: "Try loading Projects again" });

beforeEach(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

describe("a late section", () => {
  test("shows only a busy placeholder while it loads", () => {
    render(section(() => new Promise(() => undefined)));
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  test("shows the section when it loads", async () => {
    render(section(() => Promise.resolve({ default: Loaded })));
    expect(await screen.findByRole("link", { name: "First control" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("when it cannot load, keeps its heading, says so, and links to the email in the resume data", async () => {
    render(section(failing()));
    const region = await screen.findByRole("region", { name: "Projects" });
    expect(region).toHaveAttribute("id", "projects");
    expect(screen.getByText("Selected work")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Projects" })).toBeInTheDocument();
    expect(region).toHaveTextContent(`Projects didn't load. Check your connection and try again, or email me at ${profile.email}.`);
    expect(screen.getByRole("link", { name: profile.email })).toHaveAttribute("href", `mailto:${profile.email}`);
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
    expect(retryButton()).toHaveTextContent("Try again");
  });

  test("tab order in the failed section is the email link, then Try again", async () => {
    render(section(failing()));
    await screen.findByRole("region", { name: "Projects" });
    userEvent.tab();
    expect(screen.getByRole("link", { name: profile.email })).toHaveFocus();
    userEvent.tab();
    expect(retryButton()).toHaveFocus();
  });

  test("a section that fails does not hide one that loads", async () => {
    render(
      <>
        {section(failing())}
        <LateSection
          id="contact"
          kicker="Say hello"
          title="Contact"
          subject="The contact form"
          retryLabel="Try loading the contact form again"
          load={() => Promise.resolve({ default: () => <p>Contact form</p> })}
        />
      </>
    );
    expect(await screen.findByText("Contact form")).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "Projects" })).toBeInTheDocument();
  });

  test("Try again that fails again says so, keeps focus on the button and can be pressed again", async () => {
    const load = failing();
    render(section(load));
    await screen.findByRole("region", { name: "Projects" });
    userEvent.click(retryButton());
    expect(await screen.findAllByText(/Projects still didn't load\. Try again in a moment/)).toHaveLength(2);
    expect(retryButton()).toHaveFocus();
    expect(retryButton()).toHaveTextContent("Try again");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(`still didn't load. Try again in a moment, or email me at ${profile.email}.`));
    userEvent.click(retryButton());
    await waitFor(() => expect(load).toHaveBeenCalledTimes(3));
  });

  test("the status element is empty at load and after the first failure, and gets the text after each failed retry", async () => {
    const rejections: Array<(error: Error) => void> = [];
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementation(() => new Promise((_, reject) => rejections.push(reject)));
    render(section(load));
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();
    await screen.findByRole("region", { name: "Projects" });
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toBeEmptyDOMElement();
    for (let attempt = 1; attempt <= 3; attempt++) {
      userEvent.click(retryButton());
      await waitFor(() => expect(retryButton()).toHaveTextContent("Trying again…"));
      expect(status).toBeEmptyDOMElement();
      rejections[attempt - 1](new Error("offline"));
      await waitFor(() => expect(status).toHaveTextContent(`Projects still didn't load. Try again in a moment, or email me at ${profile.email}.`));
      expect(screen.getByRole("status")).toBe(status);
    }
    expect(load).toHaveBeenCalledTimes(4);
  });

  test("while retrying the button says so and ignores further presses", async () => {
    let finish: (module: { default: React.ComponentType }) => void = () => undefined;
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    render(section(load));
    await screen.findByRole("region", { name: "Projects" });
    userEvent.click(retryButton());
    await waitFor(() => expect(retryButton()).toHaveTextContent("Trying again…"));
    expect(screen.getByText(/Projects didn't load\./)).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.getByRole("link", { name: profile.email })).toBeInTheDocument();
    userEvent.click(retryButton());
    expect(load).toHaveBeenCalledTimes(2);
    finish({ default: Loaded });
    await screen.findByRole("link", { name: "First control" });
  });

  test("Try again that works replaces the message in place and focuses the heading", async () => {
    const load = jest.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ default: Loaded });
    render(section(load));
    await screen.findByRole("region", { name: "Projects" });
    window.history.replaceState(null, "", "/");
    userEvent.click(retryButton());
    await waitFor(() => expect(screen.getByRole("heading", { name: "Projects" })).toHaveFocus());
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/didn't load/)).toBeNull();
    expect(window.location.hash).toBe("");
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    userEvent.tab();
    expect(screen.getByRole("link", { name: "First control" })).toHaveFocus();
  });

  test("navigating to a section that failed shows it and focuses its heading", async () => {
    render(section(failing()));
    await screen.findByRole("region", { name: "Projects" });
    showSection("projects", true);
    expect(screen.getByRole("heading", { name: "Projects" })).toHaveFocus();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  test("navigating to a section that is still loading waits, then focuses the failure heading", async () => {
    render(section(failing()));
    showSection("projects", false);
    await waitFor(() => expect(screen.getByRole("heading", { name: "Projects" })).toHaveFocus());
  });
});
