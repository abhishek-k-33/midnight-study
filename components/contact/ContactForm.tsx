"use client";

import { useActionState, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CopyEmail } from "@/components/chrome/CopyEmail";
import { ArrowRight, ChevronDown, Mail } from "@/components/icons";
import { useMotion } from "@/components/motion/MotionProvider";
import { sendContact } from "@/lib/contact/action";
import { HONEYPOT } from "@/lib/contact/spam";
import {
  FIELDS,
  INITIAL_STATE,
  LIMITS,
  readValues,
  type ContactValues,
  type Field,
  type FieldErrors,
} from "@/lib/contact/fields";
import { settle } from "@/lib/room/world";
import type { ContactCopy } from "./copy";

/** the fixed header (74px) + 24px: where the card's top goes when it is brought into view */
const CARD_TOP = 98;

/**
 * The zod check (lib/contact/schema.ts) is fetched on demand, when the form is
 * open (opened, or open from the start), so zod is not in the page's
 * first-load JavaScript. Until it has arrived, a submit simply goes to the
 * server, which runs the same check and sends any errors back.
 */
let parseContact: typeof import("@/lib/contact/schema").parseContact | null = null;
let loadingCheck: Promise<void> | null = null;
const loadCheck = () => {
  loadingCheck ??= import("@/lib/contact/schema").then(
    (m) => {
      parseContact = m.parseContact;
    },
    () => {
      loadingCheck = null; // try again on the next open or input
    },
  );
};

/**
 * The contact form (DESIGN.md §5.11, design/m8/ARCHITECTURE.md): a native
 * <details> whose <summary> is the amber pill, so it opens in place with or
 * without JS, and a <form> posting to the `sendContact` Server Action through
 * useActionState with a permalink:
 *   no JS  a plain POST; the page comes back with the result (the details
 *          open, the typed values kept) and lands on the permalink's #hash
 *   JS     checks before sending (no request when a field is wrong),
 *          "Sending…", then the note (sent) or the messages, with focus moved
 *          to them. `data-state` on the card ("form" | "sent") is the
 *          styling hook (contact.css: the flip to the note).
 * Ids come from useId: a hidden route stays in the DOM (Activity).
 */
export function ContactForm({
  copy,
  email,
  permalink,
  startOpen = false,
  initialValues,
  onAnother,
  onSend,
}: {
  copy: ContactCopy;
  email: string;
  permalink: string;
  startOpen?: boolean;
  /** what was typed before the send broke (ContactCard keeps it for "Try again") */
  initialValues?: ContactValues;
  onAnother: () => void;
  /** a checked submission is about to go: its values (kept in case the send throws) */
  onSend?: (v: ContactValues) => void;
}) {
  const [state, formAction, pending] = useActionState(sendContact, INITIAL_STATE, permalink);
  const { lenis } = useMotion();
  const card = useRef<HTMLDetailsElement>(null);
  const uid = useId();
  const fid = (f: Field) => `${uid}-${f}`;
  const form = useRef<HTMLFormElement>(null);
  const note = useRef<HTMLHeadingElement>(null);
  const alertBox = useRef<HTMLDivElement>(null);
  const elapsed = useRef<HTMLInputElement>(null);
  const openedAt = useRef<number | null>(null);
  /** errors found in the browser, for the state they were found in */
  const [local, setLocal] = useState<{ errors: FieldErrors; n: number } | null>(null);

  const errors: FieldErrors =
    local && local.n === state.n ? local.errors : state.status === "invalid" ? state.errors : {};
  const values = state.status === "invalid" || state.status === "error" ? state.values : initialValues;
  const sent = state.status === "sent";

  // JS runs: the browser's own bubbles give way to ours (they stay without JS)
  useEffect(() => {
    if (form.current) form.current.noValidate = true;
    if (card.current?.open) loadCheck();
  });

  const focusField = (f: Field) => form.current?.querySelector<HTMLElement>(`#${CSS.escape(fid(f))}`)?.focus();

  /**
   * Focus without the browser's own scroll, then bring the card's top to just
   * under the header if it is above it, or if `el` is below the fold. (The
   * browser would scroll `el` to the edge: the heading above it, or the note
   * itself after the flip, ended up under the frosted header.)
   */
  const reveal = (el: HTMLElement | null | undefined) => {
    if (!el || !card.current) return;
    el.focus({ preventScroll: true });
    const top = card.current.getBoundingClientRect().top;
    const r = el.getBoundingClientRect();
    if (top >= CARD_TOP && r.bottom <= window.innerHeight - 16) return;
    const y = window.scrollY + top - CARD_TOP;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis && !still) lenis.scrollTo(y, { duration: 0.6, easing: settle });
    else window.scrollTo({ top: y, behavior: "instant" });
  };
  const nameField = () => form.current?.querySelector<HTMLElement>(`#${CSS.escape(fid("name"))}`);

  // after each answer from the server: focus where the news is
  const seen = useRef(state.n);
  useEffect(() => {
    if (state.n === seen.current) return;
    seen.current = state.n;
    if (state.status === "invalid") {
      const first = FIELDS.find((f) => state.errors[f]);
      if (first) focusField(first);
    } else if (state.status === "sent") reveal(note.current);
    else if (state.status === "error") alertBox.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per answer (state.n)
  }, [state]);

  const onToggle = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    if (!e.currentTarget.open) return;
    loadCheck();
    openedAt.current ??= Date.now();
    if (state.status === "idle") reveal(nameField());
  };

  // time from opening the form to sending it (spam check; no JS → none). Set
  // on every input and, last, in onSubmit, which runs before React reads the
  // form data for the action (an autofilled form read for a while is not "fast").
  const stamp = () => {
    openedAt.current ??= Date.now();
    if (elapsed.current) elapsed.current.value = String(Date.now() - openedAt.current);
  };

  // a field shown as wrong clears as soon as it is right (new errors still wait for Send)
  const recheck = (e: FormEvent<HTMLFormElement>) => {
    stamp();
    const f = (e.target as HTMLInputElement).name as Field;
    if (!errors[f]) return;
    if (!parseContact) return loadCheck();
    const r = parseContact(new FormData(e.currentTarget));
    if (!r.ok && r.errors[f]) return;
    const rest = { ...errors };
    delete rest[f];
    setLocal({ errors: rest, n: state.n });
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (pending) {
      e.preventDefault();
      return;
    }
    stamp();
    const fd = new FormData(e.currentTarget);
    const r = parseContact?.(fd) ?? { ok: true as const };
    if (r.ok) {
      setLocal(null);
      onSend?.(readValues(fd));
      return;
    }
    e.preventDefault();
    setLocal({ errors: r.errors, n: state.n });
    const first = FIELDS.find((f) => r.errors[f]);
    if (first) focusField(first);
  };

  const field = (f: Field) => {
    const err = errors[f];
    // the message hint is inside the label (part of the name already): not described again
    const describedBy = err ? `${fid(f)}-err` : "";
    const common = {
      id: fid(f),
      name: f,
      required: true,
      readOnly: pending,
      defaultValue: values?.[f] ?? "",
      "aria-invalid": err ? (true as const) : undefined,
      "aria-describedby": describedBy || undefined,
      className: "contact-field__input",
    };
    return (
      <div className={`contact-field contact-field--${f}`} data-error={err ? "" : undefined}>
        <label htmlFor={fid(f)} className="contact-field__label">
          {f === "name" ? "Name" : f === "email" ? "Email" : "Message"}
          {f === "message" && (
            <span id={`${fid(f)}-hint`} className="contact-field__hint">
              {" "}
              (at least {LIMITS.message[0]} characters)
            </span>
          )}
        </label>
        {f === "message" ? (
          <textarea {...common} rows={6} minLength={LIMITS.message[0]} maxLength={LIMITS.message[1]} data-lenis-prevent="" />
        ) : f === "email" ? (
          <input {...common} type="email" autoComplete="email" inputMode="email" spellCheck={false} maxLength={LIMITS.email} />
        ) : (
          <input {...common} type="text" autoComplete="name" maxLength={LIMITS.name[1]} />
        )}
        {err && (
          <p id={`${fid(f)}-err`} className="contact-field__err">
            <span className="contact-field__err-icon" aria-hidden="true">
              !
            </span>
            {err}
          </p>
        )}
      </div>
    );
  };

  return (
    <details
      ref={card}
      className="contact-card"
      data-state={sent ? "sent" : "form"}
      open={startOpen || state.status !== "idle"}
      onToggle={onToggle}
    >
      <summary className="pill pill--amber contact-card__pill">
        <Mail aria-hidden="true" className="size-5" strokeWidth={2} />
        {copy.open}
        <ChevronDown aria-hidden="true" className="contact-card__chev" strokeWidth={2.25} />
      </summary>

      {sent ? (
        <div className="contact-paper contact-paper--note contact-flip">
          <h3 ref={note} tabIndex={-1} className="contact-note__title">
            {sentLines(copy.sent)}
          </h3>
          <p className="contact-note__text">{copy.sentMore}</p>
          {state.dev && (
            <p className="contact-note__dev">
              Dev mode: nothing was emailed (no RESEND_API_KEY). It’s in the server log.
            </p>
          )}
          <div className="contact-note__actions">
            <a
              href={permalink.replace("#", "?write#")}
              className="pill"
              onClick={(e) => {
                e.preventDefault();
                onAnother();
              }}
            >
              Write another
              <ArrowRight aria-hidden="true" className="nudge size-5" strokeWidth={2.25} />
            </a>
          </div>
        </div>
      ) : (
        <form
          ref={form}
          action={formAction}
          onSubmit={onSubmit}
          onInput={recheck}
          className="contact-paper contact-form"
          aria-label="Contact form"
        >
          <p className="contact-form__greeting" aria-hidden="true">
            {copy.greeting}
          </p>
          <p className="contact-form__required">All fields are needed.</p>
          <div className="contact-form__row">
            {field("name")}
            {field("email")}
          </div>
          {field("message")}

          {/* spam trap: never seen, never focused, never named; a name no
              autofill recognises, so only a bot fills it */}
          <div className="hp" aria-hidden="true">
            <input name={HONEYPOT} type="text" tabIndex={-1} autoComplete="one-time-code" defaultValue="" />
          </div>
          <input ref={elapsed} type="hidden" name="elapsed" defaultValue="" />

          {state.status === "error" && (
            <div ref={alertBox} role="alert" tabIndex={-1} className="contact-alert">
              <p>
                {state.reason === "limited" ? copy.limited : "That didn’t go through. Email me directly:"}{" "}
                <a href={`mailto:${email}`}>{email}</a>
              </p>
              <CopyEmail email={email} className="contact-copy" addressClassName="sr-only" copyLabel="Copy email" />
            </div>
          )}

          <div className="contact-form__foot">
            <button
              type="submit"
              className="pill pill--amber contact-form__send"
              aria-disabled={pending || undefined}
              data-pending={pending ? "" : undefined}
            >
              {pending ? (
                <>
                  Sending
                  <span className="contact-dots" aria-hidden="true">
                    <span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                </>
              ) : (
                <>
                  {copy.send}
                  <ArrowRight aria-hidden="true" className="nudge size-5" strokeWidth={2.25} />
                </>
              )}
            </button>
          </div>
          <p className="sr-only" role="status">
            {pending ? "Sending…" : ""}
          </p>
        </form>
      )}
    </details>
  );
}

/** "Sent. It's on its way…": a deliberate break after the first sentence (not mid-phrase). */
function sentLines(text: string) {
  const i = text.indexOf(". ");
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i + 1)}{" "}
      <span className="contact-note__line">{text.slice(i + 2)}</span>
    </>
  );
}
