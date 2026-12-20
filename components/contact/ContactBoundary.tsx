"use client";

import { Component, type ReactNode } from "react";
import { CopyEmail } from "@/components/chrome/CopyEmail";

/**
 * If the Server Action throws (a new deploy while the page was open, the
 * network, the host's rate limit with JS on), the visitor still gets a way to
 * reach me: the address, Copy, and "Try again", which opens the form again
 * with what was typed (ContactCard keeps it).
 */
export class ContactBoundary extends Component<
  { email: string; onReset: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.error("[contact] the form failed:", e);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const { email, onReset } = this.props;
    return (
      <div className="contact-card" data-state="error">
        <div className="contact-paper contact-paper--note" role="alert">
          <p className="contact-note__title">That didn’t go through.</p>
          <p className="contact-note__text">
            Email me directly: <a href={`mailto:${email}`}>{email}</a>
          </p>
          <div className="contact-note__actions">
            <CopyEmail email={email} className="contact-copy" addressClassName="sr-only" copyLabel="Copy email" />
            <button type="button" className="pill" onClick={onReset}>
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }
}
