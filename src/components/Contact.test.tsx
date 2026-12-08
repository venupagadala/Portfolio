import React from "react";
import { render, screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Contact from "./Contact";
import { profile } from "../data/resume";

// Only count /send calls; the component also pings /health on mount.
const sendCalls = () =>
  (global.fetch as jest.Mock).mock.calls.filter(([url]) => String(url).endsWith("/send"));

const field = (label: RegExp) => screen.getByLabelText(label);
const type = (label: RegExp, value: string) => fireEvent.change(field(label), { target: { value } });
const leave = (label: RegExp) => fireEvent.blur(field(label));
const sendButton = () => screen.getByRole("button", { name: /^send/i });
const failureNotice = async () => {
  const text = await screen.findByText(/your message didn't send/i);
  return text.closest("[role=alert]") as HTMLElement;
};

const fillRequired = () => {
  type(/^name$/i, "Venu Pagadala");
  type(/^email$/i, "venupagadala18@gmail.com");
  type(/^message$/i, "Hello there");
};

describe("Contact form", () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true }) as unknown as typeof fetch;
  });

  test("send is disabled, with a hint, until the required fields are filled", () => {
    render(<Contact />);
    expect(sendButton()).toBeDisabled();
    expect(screen.getByText("To send, add your name, your email and a message.")).toBeInTheDocument();

    type(/^name$/i, "Venu");
    type(/^message$/i, "Hello");
    expect(screen.getByText("To send, add your email.")).toBeInTheDocument();

    type(/^email$/i, "venu@");
    expect(screen.getByText("To send, add a valid email.")).toBeInTheDocument();

    type(/^email$/i, "venupagadala18@gmail.com");
    expect(sendButton()).toBeEnabled();
    expect(screen.queryByText(/to send, add/i)).not.toBeInTheDocument();
  });

  test("errors appear on blur, not while typing, and clear once fixed", () => {
    render(<Contact />);
    type(/^email$/i, "not-an-email");
    expect(screen.queryByText(/doesn't look right/i)).not.toBeInTheDocument();

    leave(/^email$/i);
    expect(screen.getByText(/that email doesn't look right/i)).toBeInTheDocument();

    type(/^email$/i, "v@example.com");
    expect(screen.queryByText(/doesn't look right/i)).not.toBeInTheDocument();
  });

  test("leaving a required field empty names that field", () => {
    render(<Contact />);
    leave(/^name$/i);
    leave(/^email$/i);
    leave(/^message$/i);
    expect(screen.getByText("Please enter your name")).toBeInTheDocument();
    expect(screen.getByText("Please enter your email")).toBeInTheDocument();
    expect(screen.getByText("Please write a message")).toBeInTheDocument();
  });

  test("defaults to the US country code", () => {
    render(<Contact />);
    expect(field(/country code/i)).toHaveValue("US");
  });

  test("an invalid optional phone keeps send disabled and explains why on blur", () => {
    render(<Contact />);
    fillRequired();
    type(/^phone/i, "12345");
    expect(sendButton()).toBeDisabled();
    expect(screen.getByText(/to send, add a valid phone number/i)).toBeInTheDocument();
    leave(/^phone/i);
    expect(screen.getByText(/valid united states phone number/i)).toBeInTheDocument();
  });

  test("sends a US number with country code as +1…", async () => {
    render(<Contact />);
    fillRequired();
    type(/^phone/i, "14705009074");
    fireEvent.click(sendButton());
    await waitFor(() => expect(sendCalls()).toHaveLength(1));
    await screen.findByText("Thanks! Your message is on its way.");
    expect(JSON.parse(sendCalls()[0][1].body).phone).toBe("+14705009074");
  });

  test("validates against the chosen country", async () => {
    render(<Contact />);
    fillRequired();
    type(/^phone/i, "07911 123456");
    expect(sendButton()).toBeDisabled();

    fireEvent.change(field(/country code/i), { target: { value: "GB" } });
    expect(sendButton()).toBeEnabled();
    fireEvent.click(sendButton());
    await waitFor(() => expect(sendCalls()).toHaveLength(1));
    await screen.findByText("Thanks! Your message is on its way.");
    expect(JSON.parse(sendCalls()[0][1].body).phone).toBe("+447911123456");
  });

  test("the first field is labelled Name", () => {
    render(<Contact />);
    expect(field(/^name$/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/your name/i)).not.toBeInTheDocument();
  });

  test("each field's error slot is a polite live region its field points to, even while empty", () => {
    render(<Contact />);
    for (const [label, id] of [
      [/^name$/i, "contact-name-error"],
      [/^email$/i, "contact-email-error"],
      [/^phone/i, "contact-phone-error"],
      [/message/i, "contact-message-error"],
    ] as const) {
      const slot = document.getElementById(id);
      expect(slot).toHaveAttribute("aria-live", "polite");
      expect(slot).toBeEmptyDOMElement();
      expect(field(label).getAttribute("aria-describedby")).toContain(id);
    }
    leave(/^name$/i);
    expect(document.getElementById("contact-name-error")).toHaveTextContent("Please enter your name");
  });

  describe("message length", () => {
    test("tells the visitor the limit and caps the field at 5,000 characters", () => {
      render(<Contact />);
      expect(screen.getByText("Up to 5,000 characters.")).toBeInTheDocument();
      expect(field(/^message$/i)).toHaveAttribute("maxlength", "5000");
      expect(field(/^message$/i).getAttribute("aria-describedby")).toContain("contact-message-hint");
    });

    test("pasting more than 5,000 characters keeps the first 5,000", () => {
      render(<Contact />);
      const long = "a".repeat(4999) + "bc";
      act(() => {
        userEvent.click(field(/^message$/i));
        userEvent.paste(field(/^message$/i), long);
      });
      expect(field(/^message$/i)).toHaveValue("a".repeat(4999) + "b");
    });

    test("shows a live count from 4,500 and the limit message with an email link at 5,000", () => {
      render(<Contact />);
      type(/^message$/i, "a".repeat(4620));
      expect(screen.getByText("4,620 of 5,000 characters")).toBeInTheDocument();

      type(/^message$/i, "a".repeat(5000));
      expect(document.getElementById("contact-message-hint")).toHaveTextContent(
        "You've reached the 5,000-character limit. For a longer note, email me."
      );
      expect(screen.getAllByRole("status").map((el) => el.textContent)).toContain(
        "You've reached the 5,000-character limit."
      );
      expect(screen.getByRole("link", { name: "email me" })).toHaveAttribute(
        "href",
        `mailto:${profile.email}`
      );
    });
  });

  describe("sending", () => {
    afterEach(() => jest.useRealTimers());

    test("a second press while sending sends nothing, and focus stays on the button", async () => {
      let finish: (v: { ok: boolean }) => void = () => {};
      global.fetch = jest.fn().mockReturnValue(
        new Promise((resolve) => (finish = resolve))
      ) as unknown as typeof fetch;
      render(<Contact />);
      fillRequired();
      sendButton().focus();
      fireEvent.click(sendButton());
      expect(sendButton()).toHaveTextContent("Sending…");
      expect(sendButton()).toHaveAttribute("aria-disabled", "true");
      expect(sendButton()).not.toBeDisabled();
      expect(sendButton()).toHaveFocus();
      fireEvent.click(sendButton());
      expect(sendCalls()).toHaveLength(1);
      await act(async () => finish({ ok: true }));
    });

    test("after 5 seconds explains the server is waking up, and clears when sending ends", async () => {
      jest.useFakeTimers();
      let finish: (v: { ok: boolean }) => void = () => {};
      global.fetch = jest.fn().mockReturnValue(
        new Promise((resolve) => (finish = resolve))
      ) as unknown as typeof fetch;
      render(<Contact />);
      fillRequired();
      fireEvent.click(sendButton());
      const wakingUp = /the server is waking up, so this can take up to a minute/i;

      act(() => void jest.advanceTimersByTime(4900));
      expect(screen.queryByText(wakingUp)).not.toBeInTheDocument();
      act(() => void jest.advanceTimersByTime(200));
      expect(screen.getByText(wakingUp)).toBeInTheDocument();

      await act(async () => finish({ ok: true }));
      expect(screen.queryByText(wakingUp)).not.toBeInTheDocument();
    });

    test("success shows a status notice with focus, stays until dismissed, and Dismiss focuses Name", async () => {
      render(<Contact />);
      fillRequired();
      fireEvent.click(sendButton());
      const notice = await screen.findByText("Thanks! Your message is on its way.");
      expect(notice.closest("[role=status]")).toBeInTheDocument();
      await waitFor(() => expect(notice.parentElement).toHaveFocus());
      expect(field(/^name$/i)).toHaveValue("");

      jest.useFakeTimers();
      act(() => void jest.advanceTimersByTime(60000));
      expect(notice).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Dismiss message" }));
      expect(screen.queryByText("Thanks! Your message is on its way.")).not.toBeInTheDocument();
      expect(field(/^name$/i)).toHaveFocus();
    });

    test("typing a new message removes the success notice and keeps focus in the field", async () => {
      render(<Contact />);
      fillRequired();
      fireEvent.click(sendButton());
      const notice = await screen.findByText("Thanks! Your message is on its way.");
      // Wait for the notice's own focus effect to land first, or it can run after the
      // line below and pull focus back off the field.
      await waitFor(() => expect(notice.parentElement).toHaveFocus());
      field(/^name$/i).focus();
      type(/^name$/i, "Venu P");
      expect(screen.queryByText("Thanks! Your message is on its way.")).not.toBeInTheDocument();
      expect(field(/^name$/i)).toHaveFocus();
    });

    const failures: [string, () => unknown][] = [
      ["a server error", () => Promise.resolve({ ok: false, status: 500 })],
      ["a network error", () => Promise.reject(new TypeError("Failed to fetch"))],
      ["a timeout", () => Promise.reject(new DOMException("aborted", "AbortError"))],
    ];
    test.each(failures)("%s shows an alert with a mailto link, keeps the entries and focus is on it", async (_, outcome) => {
      jest.spyOn(console, "error").mockImplementation(() => {});
      global.fetch = jest.fn().mockImplementation(outcome) as unknown as typeof fetch;
      render(<Contact />);
      fillRequired();
      fireEvent.click(sendButton());
      const alert = await failureNotice();
      expect(alert).toHaveTextContent(/your message didn't send\. your note is still in the form/i);
      expect(within(alert).getByRole("link", { name: profile.email })).toHaveAttribute(
        "href",
        `mailto:${profile.email}`
      );
      await waitFor(() => expect(alert.firstElementChild).toHaveFocus());
      expect(field(/^message$/i)).toHaveValue("Hello there");
      expect(field(/^name$/i)).toHaveValue("Venu Pagadala");
    });

    test("a failure stays through edits, Dismiss returns focus to Send, and sending again replaces it", async () => {
      jest.spyOn(console, "error").mockImplementation(() => {});
      global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch")) as unknown as typeof fetch;
      render(<Contact />);
      fillRequired();
      fireEvent.click(sendButton());
      await failureNotice();

      userEvent.type(field(/^message$/i), "!");
      expect(screen.getByText(/your message didn't send/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Dismiss message" }));
      expect(screen.queryByText(/your message didn't send/i)).not.toBeInTheDocument();
      expect(sendButton()).toHaveFocus();

      global.fetch = jest.fn().mockResolvedValue({ ok: true }) as unknown as typeof fetch;
      fireEvent.click(sendButton());
      await screen.findByText("Thanks! Your message is on its way.");
      expect(screen.queryByText(/didn't send/i)).not.toBeInTheDocument();
    });

    test("sending again after a failure, without Dismiss, clears the old alert and focuses the new one", async () => {
      jest.spyOn(console, "error").mockImplementation(() => {});
      global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch")) as unknown as typeof fetch;
      render(<Contact />);
      fillRequired();
      fireEvent.click(sendButton());
      await failureNotice();

      let rejectSecond: (e: unknown) => void = () => {};
      global.fetch = jest.fn().mockImplementation(
        () => new Promise((_, reject) => { rejectSecond = reject; })
      ) as unknown as typeof fetch;
      fireEvent.click(sendButton());
      expect(screen.queryByText(/your message didn't send/i)).not.toBeInTheDocument();

      rejectSecond(new TypeError("Failed to fetch"));
      const alert = await failureNotice();
      await waitFor(() => expect(alert.firstElementChild).toHaveFocus());
    });
  });

  test("no toast container is rendered", () => {
    const { container } = render(<Contact />);
    expect(container.querySelector(".Toastify")).toBeNull();
  });
});
