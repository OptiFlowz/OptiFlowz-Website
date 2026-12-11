"use client";

import { useState, useCallback, useEffect, useId, useRef } from "react";
import { createPortal, flushSync } from "react-dom";
import Image from "next/image";
import { ArrowSVG } from "../constants";
import {
  GoogleReCaptchaProvider,
  useGoogleReCaptcha,
} from "react-google-recaptcha-v3";
import { SITE_EMAIL } from "@/lib/seo";
import { trackConversion } from "@/lib/analytics";
import "../styles/contact-card.css";

type FieldName = "fullName" | "email" | "message";

const FIELD_ERROR_MESSAGES: Record<FieldName, string> = {
  fullName: "Please enter your full name.",
  email: "Please enter a valid email address.",
  message: "Please enter a short message about your project.",
};

function ContactFormInner() {
  const { executeRecaptcha } = useGoogleReCaptcha();
  const baseId = useId();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"sent" | "unavailable" | "failed" | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [windowMode, setWindowMode] = useState<"normal" | "fullscreen" | "collapsed">("normal");
  const [isPortaled, setIsPortaled] = useState(false);
  const [isBackdropExiting, setIsBackdropExiting] = useState(false);
  const [isExpandingFromCollapsed, setIsExpandingFromCollapsed] = useState(false);
  const [placeholderHeight, setPlaceholderHeight] = useState<number>(380);
  const [formValues, setFormValues] = useState({
    fullName: "",
    email: "",
    message: "",
  });
  const [invalidFields, setInvalidFields] = useState<Record<FieldName, boolean>>({
    fullName: false,
    email: false,
    message: false,
  });

  const formRef = useRef<HTMLFormElement>(null);
  const contactCardRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const shakeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const announceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modeTransitionCleanupRef = useRef<(() => void) | null>(null);
  const windowModeRef = useRef<"normal" | "fullscreen" | "collapsed">("normal");
  const normalHeightRef = useRef<number>(380);

  useEffect(() => {
    windowModeRef.current = windowMode;
    if (windowMode === "normal" && !isPortaled && contactCardRef.current) {
      const h = contactCardRef.current.getBoundingClientRect().height;
      if (h > 100) normalHeightRef.current = h;
    }
  }, [windowMode, isPortaled]);

  const isFullscreen = windowMode === "fullscreen";
  const isCollapsed = windowMode === "collapsed";

  const fullNameId = `${baseId}-fullName`;
  const emailId = `${baseId}-email`;
  const messageId = `${baseId}-message`;
  const fullNameErrorId = `${baseId}-fullName-error`;
  const emailErrorId = `${baseId}-email-error`;
  const messageErrorId = `${baseId}-message-error`;

  const announceFieldError = useCallback((label: string, message: string) => {
    if (announceTimeoutRef.current) clearTimeout(announceTimeoutRef.current);
    setAnnouncement("");
    // Slight delay lets screen readers announce the newly focused control first.
    announceTimeoutRef.current = setTimeout(() => {
      setAnnouncement(`${label}: ${message}`);
    }, 350);
  }, []);

  const syncFieldValidity = useCallback(
    (
      field: FieldName,
      el: HTMLInputElement | HTMLTextAreaElement,
      options: { announce?: boolean; forceCheck?: boolean } = {}
    ) => {
      const supportsUserInvalid =
        typeof CSS !== "undefined" && CSS.supports("selector(:user-invalid)");
      const isInvalid = options.forceCheck
        ? !el.validity.valid
        : supportsUserInvalid
          ? el.matches(":user-invalid")
          : !el.validity.valid;

      setInvalidFields((prev) => {
        if (prev[field] === isInvalid) return prev;
        return { ...prev, [field]: isInvalid };
      });

      if (isInvalid && options.announce) {
        const labelMap: Record<FieldName, string> = {
          fullName: "Full Name",
          email: "Email",
          message: "Message",
        };
        announceFieldError(labelMap[field], FIELD_ERROR_MESSAGES[field]);
      }
    },
    [announceFieldError]
  );

  const changeWindowMode = useCallback(
    (nextMode: "normal" | "fullscreen" | "collapsed") => {
      const prevMode = windowModeRef.current;
      if (prevMode === nextMode) return;

      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const sourceWindow = contactCardRef.current;

      // Cancel any in-flight window geometry animation cleanly before reading rect.
      modeTransitionCleanupRef.current?.();

      if (prefersReducedMotion || !sourceWindow) {
        if (nextMode === "fullscreen" && sourceWindow) {
          setPlaceholderHeight(sourceWindow.getBoundingClientRect().height);
        }
        setIsBackdropExiting(false);
        setIsPortaled(nextMode === "fullscreen");
        setWindowMode(nextMode);
        return;
      }

      const sourceRect = sourceWindow.getBoundingClientRect();
      const sourceRadius = getComputedStyle(sourceWindow).borderRadius;
      const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
      const duration = "0.4s";

      const styleProps = [
        "transition",
        "position",
        "inset",
        "top",
        "left",
        "right",
        "bottom",
        "width",
        "maxWidth",
        "height",
        "minHeight",
        "margin",
        "zIndex",
        "borderRadius",
      ] as const;

      // Case 1: Exiting fullscreen -> switch to the target mode's real styles
      // right away while keeping the card portaled in document.body during the
      // shrink animation, so when it lands in its inline slot there is zero
      // layout, flex, background, or opacity shift at the final frame.
      if (prevMode === "fullscreen") {
        const hostEl = hostRef.current;
        if (!hostEl) {
          setIsBackdropExiting(false);
          setIsPortaled(false);
          setWindowMode(nextMode);
          return;
        }

        const hostRect = hostEl.getBoundingClientRect();
        const destWidth =
          nextMode === "collapsed" ? Math.min(hostRect.width, 440) : hostRect.width;
        const destHeight =
          nextMode === "collapsed"
            ? 64
            : Math.max(normalHeightRef.current, hostRect.height);
        const destRadius = nextMode === "collapsed" ? "18px" : "15px";

        flushSync(() => {
          setPlaceholderHeight(destHeight);
          setIsBackdropExiting(true);
          setIsExpandingFromCollapsed(false);
          setWindowMode(nextMode);
        });

        const targetWindow = contactCardRef.current;
        if (!targetWindow) {
          setIsBackdropExiting(false);
          setIsPortaled(false);
          return;
        }

        const previousInline: Partial<Record<(typeof styleProps)[number], string>> = {};
        for (const prop of styleProps) {
          previousInline[prop] = targetWindow.style[prop];
        }

        targetWindow.style.transition = "none";
        targetWindow.style.position = "fixed";
        targetWindow.style.inset = "auto";
        targetWindow.style.right = "auto";
        targetWindow.style.bottom = "auto";
        targetWindow.style.margin = "0";
        targetWindow.style.zIndex = "2147483647";
        targetWindow.style.maxWidth = "none";
        targetWindow.style.minHeight = "0px";
        targetWindow.style.left = `${sourceRect.left}px`;
        targetWindow.style.top = `${sourceRect.top}px`;
        targetWindow.style.width = `${sourceRect.width}px`;
        targetWindow.style.height = `${sourceRect.height}px`;
        targetWindow.style.borderRadius = sourceRadius;
        void targetWindow.offsetWidth;

        let frame1 = 0;
        let frame2 = 0;
        let cleanupTimeout: ReturnType<typeof setTimeout> | null = null;
        let finished = false;

        const finishExit = () => {
          if (finished) return;
          finished = true;
          if (frame1) cancelAnimationFrame(frame1);
          if (frame2) cancelAnimationFrame(frame2);
          if (cleanupTimeout) clearTimeout(cleanupTimeout);
          targetWindow.removeEventListener("transitionend", onTransitionEnd);
          for (const prop of styleProps) {
            targetWindow.style[prop] = previousInline[prop] ?? "";
          }
          if (modeTransitionCleanupRef.current === finishExit) {
            modeTransitionCleanupRef.current = null;
          }
          flushSync(() => {
            setIsBackdropExiting(false);
            setIsPortaled(false);
          });
        };

        const onTransitionEnd = (event: TransitionEvent) => {
          if (event.target !== targetWindow) return;
          if (event.propertyName === "height" || event.propertyName === "width") {
            finishExit();
          }
        };

        modeTransitionCleanupRef.current = finishExit;
        targetWindow.addEventListener("transitionend", onTransitionEnd);

        frame1 = requestAnimationFrame(() => {
          frame2 = requestAnimationFrame(() => {
            targetWindow.style.transition = [
              `left ${duration} ${ease}`,
              `top ${duration} ${ease}`,
              `width ${duration} ${ease}`,
              `height ${duration} ${ease}`,
              `border-radius ${duration} ${ease}`,
              `box-shadow ${duration} ease`,
            ].join(", ");
            targetWindow.style.left = `${hostRect.left}px`;
            targetWindow.style.top = `${hostRect.top}px`;
            targetWindow.style.width = `${destWidth}px`;
            targetWindow.style.height = `${destHeight}px`;
            targetWindow.style.borderRadius = destRadius;
          });
        });

        cleanupTimeout = setTimeout(finishExit, 500);
        return;
      }

      // Case 2: Entering fullscreen OR toggling normal <-> collapsed.
      const enteringFullscreen = nextMode === "fullscreen";
      const expandingFromCollapsed = prevMode === "collapsed" && nextMode === "normal";

      if (prevMode === "normal" && sourceRect.height > 100) {
        normalHeightRef.current = sourceRect.height;
      }

      flushSync(() => {
        if (enteringFullscreen) {
          setPlaceholderHeight(sourceRect.height);
          setIsBackdropExiting(false);
          setIsPortaled(true);
        }
        setIsExpandingFromCollapsed(expandingFromCollapsed);
        setWindowMode(nextMode);
      });

      const targetWindow = contactCardRef.current;
      if (!targetWindow) return;

      const previousInline: Partial<Record<(typeof styleProps)[number], string>> = {};
      for (const prop of styleProps) {
        previousInline[prop] = targetWindow.style[prop];
      }

      targetWindow.style.transition = "none";
      void targetWindow.offsetWidth;
      const targetRect = targetWindow.getBoundingClientRect();
      const targetRadius = getComputedStyle(targetWindow).borderRadius;

      if (enteringFullscreen) {
        targetWindow.style.position = "fixed";
        targetWindow.style.inset = "auto";
        targetWindow.style.right = "auto";
        targetWindow.style.bottom = "auto";
        targetWindow.style.margin = "0";
        targetWindow.style.zIndex = "2147483647";
        targetWindow.style.maxWidth = "none";
        targetWindow.style.minHeight = "0px";
        targetWindow.style.left = `${sourceRect.left}px`;
        targetWindow.style.top = `${sourceRect.top}px`;
        targetWindow.style.width = `${sourceRect.width}px`;
        targetWindow.style.height = `${sourceRect.height}px`;
        targetWindow.style.borderRadius = sourceRadius;
      } else {
        targetWindow.style.width = `${sourceRect.width}px`;
        targetWindow.style.maxWidth = `${sourceRect.width}px`;
        targetWindow.style.height = `${sourceRect.height}px`;
        targetWindow.style.minHeight = "0px";
        targetWindow.style.borderRadius = sourceRadius;
      }

      void targetWindow.offsetWidth;

      let frame1 = 0;
      let frame2 = 0;
      let cleanupTimeout: ReturnType<typeof setTimeout> | null = null;

      const cleanup = () => {
        if (frame1) cancelAnimationFrame(frame1);
        if (frame2) cancelAnimationFrame(frame2);
        if (cleanupTimeout) clearTimeout(cleanupTimeout);
        targetWindow.removeEventListener("transitionend", onTransitionEnd);
        for (const prop of styleProps) {
          targetWindow.style[prop] = previousInline[prop] ?? "";
        }
        setIsExpandingFromCollapsed(false);
        if (modeTransitionCleanupRef.current === cleanup) {
          modeTransitionCleanupRef.current = null;
        }
      };

      const onTransitionEnd = (event: TransitionEvent) => {
        if (event.target !== targetWindow) return;
        if (event.propertyName === "height" || event.propertyName === "width") {
          cleanup();
        }
      };

      modeTransitionCleanupRef.current = cleanup;
      targetWindow.addEventListener("transitionend", onTransitionEnd);

      frame1 = requestAnimationFrame(() => {
        frame2 = requestAnimationFrame(() => {
          if (enteringFullscreen) {
            targetWindow.style.transition = [
              `left ${duration} ${ease}`,
              `top ${duration} ${ease}`,
              `width ${duration} ${ease}`,
              `height ${duration} ${ease}`,
              `border-radius ${duration} ${ease}`,
              `box-shadow ${duration} ease`,
            ].join(", ");
            targetWindow.style.left = `${targetRect.left}px`;
            targetWindow.style.top = `${targetRect.top}px`;
            targetWindow.style.width = `${targetRect.width}px`;
            targetWindow.style.height = `${targetRect.height}px`;
            targetWindow.style.borderRadius = targetRadius;
          } else {
            targetWindow.style.transition = [
              `width ${duration} ${ease}`,
              `max-width ${duration} ${ease}`,
              `height ${duration} ${ease}`,
              `border-radius ${duration} ${ease}`,
              `background-color 0.36s ease`,
              `box-shadow 0.36s ease`,
            ].join(", ");
            targetWindow.style.width = `${targetRect.width}px`;
            targetWindow.style.maxWidth = `${targetRect.width}px`;
            targetWindow.style.height = `${targetRect.height}px`;
            targetWindow.style.borderRadius = targetRadius;
          }
        });
      });

      cleanupTimeout = setTimeout(cleanup, 500);
    },
    []
  );

  useEffect(() => {
    if (!isPortaled) return;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") changeWindowMode("normal");
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [isPortaled, changeWindowMode]);

  useEffect(() => {
    return () => {
      if (shakeTimeoutRef.current) clearTimeout(shakeTimeoutRef.current);
      if (announceTimeoutRef.current) clearTimeout(announceTimeoutRef.current);
      modeTransitionCleanupRef.current?.();
    };
  }, []);

  const playCloseAnimation = () => {
    const card = contactCardRef.current;
    if (!card) return;

    if (shakeTimeoutRef.current) clearTimeout(shakeTimeoutRef.current);
    card.classList.remove("is-shaking");
    void card.offsetWidth;
    card.classList.add("is-shaking");

    shakeTimeoutRef.current = setTimeout(() => {
      card.classList.remove("is-shaking");
    }, 520);
  };

  const handleSubmit = useCallback(
    async (e: React.SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = formRef.current;
      if (!form) return;

      const fields: FieldName[] = ["fullName", "email", "message"];
      let firstInvalidControl: HTMLInputElement | HTMLTextAreaElement | null = null;
      const nextInvalid: Record<FieldName, boolean> = {
        fullName: false,
        email: false,
        message: false,
      };

      for (const field of fields) {
        const control = form.elements.namedItem(field) as
          | HTMLInputElement
          | HTMLTextAreaElement
          | null;
        if (control && !control.validity.valid) {
          nextInvalid[field] = true;
          if (!firstInvalidControl) firstInvalidControl = control;
        }
      }

      if (firstInvalidControl) {
        setInvalidFields(nextInvalid);
        firstInvalidControl.focus();
        return;
      }

      setLoading(true);
      setStatus(null);

      if (!executeRecaptcha) {
        setStatus("unavailable");
        setLoading(false);
        return;
      }

      try {
        const formData = new FormData(form);
        const captchaToken = await executeRecaptcha("contact_form");
        const res = await fetch(
          "https://n8n.srv785100.hstgr.cloud/webhook/ec3f8117-75a0-453a-8e99-4d01b61a8333",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fullName: formData.get("fullName"),
              email: formData.get("email"),
              message: formData.get("message"),
              captchaToken,
            }),
          }
        );

        if (!res.ok) throw new Error("Contact request failed");
        trackConversion("contact_form_submit", { page: window.location.pathname });
        setStatus("sent");
        setFormValues({ fullName: "", email: "", message: "" });
        setInvalidFields({ fullName: false, email: false, message: false });
      } catch {
        setStatus("failed");
      } finally {
        setLoading(false);
      }
    },
    [executeRecaptcha]
  );

  const contactWindow = (
    <div
      ref={contactCardRef}
      className={`contact-card contact-window is-${windowMode}${isExpandingFromCollapsed ? " is-expanding-from-collapsed" : ""}`}
      role={isFullscreen ? "dialog" : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? "Contact form" : undefined}
    >
      <div className="contact-left">
        <h3>{isCollapsed ? "Contact us" : "What would you like to build?"}</h3>
        <p>
          Tell us who it’s for, what you want to change, and when you’d like
          to launch. A rough idea is enough to start.
        </p>
        <p>
          Prefer email? <a className="contact-email" href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a>
        </p>
        <div className="contact-logo">
          <Image
            src="/logo.webp"
            alt=""
            className="contact-logo-img"
            width={40}
            height={40}
            sizes="40px"
          />
        </div>
      </div>

      <div className="contact-right">
        <div className="contact-form-header">
          <div className="form-dots" role="group" aria-label="Contact form window controls">
            <button
              type="button"
              className="form-dot window-control window-control-red"
              aria-label="Play close animation"
              title="Close"
              onClick={playCloseAnimation}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M3 3l6 6M9 3L3 9" />
              </svg>
            </button>
            <button
              type="button"
              className="form-dot window-control window-control-yellow"
              aria-label={isCollapsed ? "Expand contact form" : "Collapse contact form"}
              title={isCollapsed ? "Expand" : "Collapse"}
              onClick={() => changeWindowMode(isCollapsed ? "normal" : "collapsed")}
            >
              {isCollapsed ? (
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2.5 6h7M6 2.5v7" />
                </svg>
              ) : (
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2.5 6h7" />
                </svg>
              )}
            </button>
            <button
              type="button"
              className="form-dot window-control window-control-green"
              aria-label={isFullscreen ? "Exit fullscreen contact form" : "Open fullscreen contact form"}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              onClick={() => changeWindowMode(isFullscreen ? "normal" : "fullscreen")}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2.5 5V2.5H5M7 2.5h2.5V5M9.5 7v2.5H7M5 9.5H2.5V7" />
              </svg>
            </button>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} ref={formRef} noValidate>
          <div className="form-group">
            <label htmlFor={fullNameId}>
              Full name <span aria-hidden="true">*</span>
            </label>
            <input
              type="text"
              id={fullNameId}
              name="fullName"
              autoComplete="name"
              enterKeyHint="next"
              placeholder="Your name"
              className={invalidFields.fullName ? "user-invalid-fallback" : undefined}
              aria-invalid={invalidFields.fullName ? "true" : "false"}
              aria-describedby={invalidFields.fullName ? fullNameErrorId : undefined}
              value={formValues.fullName}
              onChange={(event) => {
                setFormValues((values) => ({ ...values, fullName: event.target.value }));
                if (invalidFields.fullName) {
                  syncFieldValidity("fullName", event.currentTarget, { forceCheck: true });
                }
              }}
              onBlur={(event) => {
                if (event.currentTarget.value.length > 0 || invalidFields.fullName) {
                  syncFieldValidity("fullName", event.currentTarget, { announce: true });
                }
              }}
              required
            />
            <span id={fullNameErrorId} className="field-error">
              {FIELD_ERROR_MESSAGES.fullName}
            </span>
          </div>

          <div className="form-group">
            <label htmlFor={emailId}>
              Email <span aria-hidden="true">*</span>
            </label>
            <input
              type="email"
              id={emailId}
              name="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="you@company.com"
              className={invalidFields.email ? "user-invalid-fallback" : undefined}
              aria-invalid={invalidFields.email ? "true" : "false"}
              aria-describedby={invalidFields.email ? emailErrorId : undefined}
              value={formValues.email}
              onChange={(event) => {
                setFormValues((values) => ({ ...values, email: event.target.value }));
                if (invalidFields.email) {
                  syncFieldValidity("email", event.currentTarget, { forceCheck: true });
                }
              }}
              onBlur={(event) => {
                if (event.currentTarget.value.length > 0 || invalidFields.email) {
                  syncFieldValidity("email", event.currentTarget, { announce: true });
                }
              }}
              required
            />
            <span id={emailErrorId} className="field-error">
              {FIELD_ERROR_MESSAGES.email}
            </span>
          </div>

          <div className="form-group">
            <label htmlFor={messageId}>
              Message <span aria-hidden="true">*</span>
            </label>
            <textarea
              id={messageId}
              name="message"
              enterKeyHint="send"
              placeholder="A few words about your project"
              rows={4}
              className={invalidFields.message ? "user-invalid-fallback" : undefined}
              aria-invalid={invalidFields.message ? "true" : "false"}
              aria-describedby={invalidFields.message ? messageErrorId : undefined}
              value={formValues.message}
              onChange={(event) => {
                setFormValues((values) => ({ ...values, message: event.target.value }));
                if (invalidFields.message) {
                  syncFieldValidity("message", event.currentTarget, { forceCheck: true });
                }
              }}
              onBlur={(event) => {
                if (event.currentTarget.value.length > 0 || invalidFields.message) {
                  syncFieldValidity("message", event.currentTarget, { announce: true });
                }
              }}
              required
            />
            <span id={messageErrorId} className="field-error">
              {FIELD_ERROR_MESSAGES.message}
            </span>
          </div>

          <div className="text-[0.7rem]">
            This site is protected by reCAPTCHA and the Google{" "}
            <a className="link" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
              Privacy Policy
            </a>{" "}
            and{" "}
            <a className="link" href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">
              Terms of Service
            </a>{" "}
            apply.
          </div>

          <div className="visually-hidden" aria-live="polite">
            {announcement}
          </div>

          {status && (
            <p className="form-status" role="status" aria-live="polite">
              {status === "sent" ? (
                "Thanks for getting in touch. We’ve received your message."
              ) : (
                <>
                  {status === "unavailable"
                    ? "Verification hasn’t loaded."
                    : "We couldn’t send your message."}{" "}
                  Try again or{" "}
                  <a
                    className="contact-email"
                    href={`mailto:${SITE_EMAIL}?subject=Project%20inquiry&body=${encodeURIComponent(
                      `${formValues.message}\n\n${formValues.fullName}\n${formValues.email}`
                    )}`}
                  >
                    open your message in email
                  </a>.
                </>
              )}
            </p>
          )}

          <button
            type="submit"
            className="button self-end"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send message"}
            {ArrowSVG}
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div ref={hostRef} className="contact-window-host">
      {isPortaled ? (
        <>
          <div
            className="contact-window-placeholder"
            style={{ height: `${placeholderHeight}px` }}
            aria-hidden="true"
          />
          {createPortal(
            <>
              <div
                className={`contact-fullscreen-backdrop${isBackdropExiting ? " is-exiting" : ""}`}
                onClick={() => changeWindowMode("normal")}
                aria-hidden="true"
              />
              {contactWindow}
            </>,
            document.body
          )}
        </>
      ) : (
        contactWindow
      )}
    </div>
  );
}

export default function ContactForm() {
  return (
    <GoogleReCaptchaProvider
      reCaptchaKey={process.env.NEXT_PUBLIC_CAPTCHA_SITE_KEY!}
    >
      <ContactFormInner />
    </GoogleReCaptchaProvider>
  );
}
