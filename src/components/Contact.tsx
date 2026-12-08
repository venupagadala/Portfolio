import React, { useEffect, useRef, useState } from "react";
import "./contact.scss";
import "../assets/styles/Notice.scss";
import { profile } from "../data/resume";
import { Mailbox } from "./Scenery";
import {
  CountryCode,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from "libphonenumber-js/min";

// ✅ Email RegEx validation
const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email.trim());
};

// Phone is optional. Numbers are validated against Google's libphonenumber
// rules for the chosen country (default United States). A number typed with
// its own "+code" is checked against that code instead.
const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;
const countryName = (cc: CountryCode) => regionNames?.of(cc) ?? cc;
const flag = (cc: string) =>
  cc.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
const COUNTRIES = getCountries()
  .map((cc) => ({ cc, name: countryName(cc), dial: getCountryCallingCode(cc) }))
  .sort((a, b) => (a.cc === "US" ? -1 : b.cc === "US" ? 1 : a.name.localeCompare(b.name)));
const parsePhone = (value: string, cc: CountryCode) => parsePhoneNumberFromString(value, cc);

const API_BASE = "https://portfolio-backend-1wl9.onrender.com";
const MESSAGE_LIMIT = 5000;
const MESSAGE_COUNT_FROM = 4500;
const SEND_TIMEOUT_MS = 45000;
// After this long the backend is probably waking from its free-tier sleep.
const SLOW_SEND_MS = 5000;

type Notice = "success" | "failure";

function Contact() {
  // The backend sleeps on Render's free plan. Wake it as soon as this section
  // loads so it's ready by the time the visitor presses Send.
  useEffect(() => {
    fetch(`${API_BASE}/health`).catch(() => {
      /* best effort only */
    });
  }, []);

  const [country, setCountry] = useState<CountryCode>("US");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const [errors, setErrors] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const [sending, setSending] = useState(false);
  const [slowSend, setSlowSend] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);

  // Move focus to a notice as it appears, so keyboard and screen reader users land on it.
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    phone: false,
    message: false,
  });

  // ✅ Validation function
  const validateField = (name: string, value: string, cc: CountryCode = country): string => {
    switch (name) {
      case "name":
        return value.trim() ? "" : "Please enter your name";
      case "email":
        if (!value.trim()) return "Please enter your email";
        return isValidEmail(value) ? "" : "That email doesn't look right. Try name@example.com";
      case "phone":
        if (!value.trim()) return "";
        return parsePhone(value, cc)?.isValid()
          ? ""
          : `Enter a valid ${countryName(cc)} phone number (or pick another country code)`;
      case "message":
        return value.trim() ? "" : "Please write a message";
      default:
        return "";
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setNotice((current) => (current === "success" ? null : current));

    // Errors appear on blur, not while typing. While typing we only clear an
    // existing error once the field becomes valid.
    const key = name as keyof typeof errors;
    if (errors[key] && !validateField(name, value)) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));

    // Tidy a valid phone number into its usual format, e.g. (470) 500-9074.
    if (name === "phone" && value.trim()) {
      const parsed = parsePhone(value, country);
      if (parsed?.isValid()) {
        const pretty =
          parsed.country === country ? parsed.formatNational() : parsed.formatInternational();
        setFormData((prev) => ({ ...prev, phone: pretty }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;

    // Validate all fields before submission
    const newErrors = {
      name: validateField("name", formData.name),
      email: validateField("email", formData.email),
      phone: validateField("phone", formData.phone),
      message: validateField("message", formData.message),
    };

    setErrors(newErrors);
    setTouched({
      name: true,
      email: true,
      phone: true,
      message: true,
    });

    const firstInvalid = (Object.keys(newErrors) as (keyof typeof newErrors)[]).find(
      (k) => newErrors[k]
    );
    if (firstInvalid) {
      // Take the visitor straight to the first thing that needs fixing.
      document.getElementById(`contact-${firstInvalid}`)?.focus();
      return;
    }

    setSending(true);
    setNotice(null);
    // The backend sleeps on its free tier, so allow a slow cold start.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    const slowTimer = setTimeout(() => setSlowSend(true), SLOW_SEND_MS);
    try {
      const res = await fetch(`${API_BASE}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          // Send the full international number, e.g. +14705009074.
          phone: formData.phone ? parsePhone(formData.phone, country)?.number ?? formData.phone : "",
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Send failed with status ${res.status}`);
      setNotice("success");
      setFormData({ name: "", email: "", phone: "", message: "" });
      setTouched({ name: false, email: false, phone: false, message: false });
    } catch (error) {
      console.error("Email send error:", error);
      setNotice("failure");
    } finally {
      clearTimeout(timer);
      clearTimeout(slowTimer);
      setSlowSend(false);
      setSending(false);
    }
  };

  const dismissNotice = () => {
    // After a success the form is empty and Send is disabled, so go to the first field.
    if (notice === "success") document.getElementById("contact-name")?.focus();
    else sendRef.current?.focus();
    setNotice(null);
  };

  const messageLength = formData.message.length;
  const messageAtLimit = messageLength >= MESSAGE_LIMIT;
  const messageHint = messageAtLimit ? (
    <>
      You've reached the {MESSAGE_LIMIT.toLocaleString("en-US")}-character limit. For a longer
      note, <a href={`mailto:${profile.email}`}>email me</a>.
    </>
  ) : messageLength >= MESSAGE_COUNT_FROM ? (
    `${messageLength.toLocaleString("en-US")} of ${MESSAGE_LIMIT.toLocaleString("en-US")} characters`
  ) : (
    `Up to ${MESSAGE_LIMIT.toLocaleString("en-US")} characters.`
  );

  // Send is enabled only when every required field is valid (and the
  // optional phone, if entered, is valid too).
  const canSend = (Object.keys(formData) as (keyof typeof formData)[]).every(
    (k) => !validateField(k, formData[k])
  );

  // Name only what's still missing or wrong, e.g. "To send, add your email."
  const stillNeeded = [
    !formData.name.trim() && "your name",
    !formData.email.trim()
      ? "your email"
      : !isValidEmail(formData.email) && "a valid email",
    !formData.message.trim() && "a message",
    formData.phone.trim() && validateField("phone", formData.phone) && "a valid phone number (or leave it empty)",
  ].filter(Boolean) as string[];
  const sendHint = stillNeeded.length
    ? `To send, add ${
        stillNeeded.length === 1
          ? stillNeeded[0]
          : `${stillNeeded.slice(0, -1).join(", ")} and ${stillNeeded[stillNeeded.length - 1]}`
      }.`
    : "";

  return (
    <section className="section contact" id="contact" aria-labelledby="contact-title">
      <header className="section-head">
        <p className="kicker">Say hello</p>
        <h2 id="contact-title">Contact</h2>
        <p>
          The easiest way to reach me is email:{" "}
          <a href={`mailto:${profile.email}`}>{profile.email}</a>. Or leave a note below and it
          will land in my inbox.
        </p>
      </header>

      <div className="contact__layout">
      <form className="contact-form" onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          {["name", "email", "phone"].map((field) => (
            <div
              key={field}
              className={`floating-label${field === "phone" ? " floating-label--phone" : ""}`}
            >
              {field === "phone" && (
                <span className="phone-country">
                  <span aria-hidden="true">
                    {flag(country)} +{getCountryCallingCode(country)}
                  </span>
                  <select
                    aria-label="Country code"
                    value={country}
                    onChange={(e) => {
                      const cc = e.target.value as CountryCode;
                      setCountry(cc);
                      if (touched.phone) {
                        setErrors((prev) => ({ ...prev, phone: validateField("phone", formData.phone, cc) }));
                      }
                    }}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.cc} value={c.cc}>
                        {flag(c.cc)} {c.name} (+{c.dial})
                      </option>
                    ))}
                  </select>
                </span>
              )}
              <input
                id={`contact-${field}`}
                type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
                inputMode={field === "phone" ? "tel" : undefined}
                autoComplete={field === "name" ? "name" : field === "email" ? "email" : "tel"}
                aria-invalid={Boolean(touched[field as keyof typeof touched] && errors[field as keyof typeof errors])}
                aria-describedby={`contact-${field}-error`}
                name={field}
                value={formData[field as keyof typeof formData]}
                onChange={handleChange}
                onBlur={handleBlur}
                onInput={
                  field === "phone"
                    ? (e) =>
                        ((e.target as HTMLInputElement).value =
                          e.currentTarget.value.replace(/[^\d+()\-.\s]/g, ""))
                    : undefined
                }
                className={errors[field as keyof typeof errors] ? "error" : ""}
                required={field !== "phone"}
              />
              <label
                htmlFor={`contact-${field}`}
                className={
                  field === "phone" || formData[field as keyof typeof formData] ? "active" : ""
                }
              >
                {field === "name"
                  ? "Name"
                  : field === "email"
                  ? "Email"
                  : "Phone (optional)"}
              </label>

              <span className="error-slot" id={`contact-${field}-error`} aria-live="polite">
                {touched[field as keyof typeof touched] &&
                  errors[field as keyof typeof errors] && (
                    <span className="error-text">{errors[field as keyof typeof errors]}</span>
                  )}
              </span>
            </div>
          ))}
        </div>

        <div className="floating-label full-width">
          <textarea
            id="contact-message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            onBlur={handleBlur}
            className={errors.message ? "error" : ""}
            aria-invalid={Boolean(touched.message && errors.message)}
            aria-describedby="contact-message-error contact-message-hint"
            maxLength={MESSAGE_LIMIT}
            rows={6}
            required
          />
          <label htmlFor="contact-message" className={formData.message ? "active" : ""}>
            Message
          </label>
          <span className="error-slot" id="contact-message-error" aria-live="polite">
            {touched.message && errors.message && (
              <span className="error-text">{errors.message}</span>
            )}
          </span>
          <span className="form-hint message-hint" id="contact-message-hint">
            {messageHint}
          </span>
          <span className="visually-hidden" role="status">
            {messageAtLimit && `You've reached the ${MESSAGE_LIMIT.toLocaleString("en-US")}-character limit.`}
          </span>
        </div>

        <div className="form-notices">
          <div role="status">
            {notice === "success" && (
              <div className="notice notice--success" tabIndex={-1} ref={noticeRef}>
                <p>Thanks! Your message is on its way.</p>
                <button type="button" className="notice__dismiss" onClick={dismissNotice} aria-label="Dismiss message">
                  Dismiss
                </button>
              </div>
            )}
          </div>
          <div role="alert">
            {notice === "failure" && (
              <div className="notice notice--failure" tabIndex={-1} ref={noticeRef}>
                <p>
                  Your message didn't send. Your note is still in the form, so you can try again,
                  or email me at <a href={`mailto:${profile.email}`}>{profile.email}</a>.
                </p>
                <button type="button" className="notice__dismiss" onClick={dismissNotice} aria-label="Dismiss message">
                  Dismiss
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="form-actions">
          <button
            className="submit-btn"
            type="submit"
            ref={sendRef}
            disabled={!canSend}
            aria-disabled={sending}
            aria-busy={sending}
            aria-describedby={canSend ? undefined : "contact-send-hint"}
          >
            {sending ? "Sending…" : "Send message"}
          </button>
          {!canSend && !sending && (
            <span className="form-hint" id="contact-send-hint">
              {sendHint}
            </span>
          )}
          <span className="form-hint form-hint--wait" role="status">
            {slowSend && "The server is waking up, so this can take up to a minute. Please keep this page open."}
          </span>
        </div>
      </form>
      <Mailbox />
      </div>
    </section>
  );
}

export default Contact;
