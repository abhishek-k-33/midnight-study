"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { saveReadingAction } from "@/lib/admin/actions";
import { READING_FIELDS, READING_LIMITS, type ReadingField, type ReadingValues } from "@/lib/admin/reading-form";
import { READING_IDLE } from "@/lib/admin/states";

const LABELS: Record<ReadingField, string> = {
  title: "Title",
  author: "Author",
  page: "Page reached",
  pages: "Pages in the book",
  note: "Note (what I think so far)",
};

/**
 * The "Currently reading" form (design/m7/ADMIN.md §9, §10): useActionState
 * with a permalink, like the contact form. Without JS the page is POSTed and
 * rendered again with the result; with JS it also gets a live note counter, a
 * busy button and focus moved to the news. The server validates either way
 * (parseReadingForm); the browser's own min/max/required help without JS.
 */
export function ReadingForm({ initial, source }: { initial: ReadingValues; source: "db" | "fallback" }) {
  const [state, formAction, pending] = useActionState(saveReadingAction, READING_IDLE, "/admin#reading");
  const uid = useId();
  const fid = (f: ReadingField) => `${uid}-${f}`;
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "invalid" ? state.errors : {};
  const [noteLen, setNoteLen] = useState(values.note.length);
  const summary = useRef<HTMLDivElement>(null);

  // after each answer: the counter follows the saved values; focus the news
  const seen = useRef(state.n);
  useEffect(() => {
    if (state.n === seen.current) return;
    seen.current = state.n;
    setNoteLen(values.note.length);
    if (state.status === "invalid" || state.status === "error") summary.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per answer (state.n)
  }, [state]);

  const errorList = READING_FIELDS.filter((f) => errors[f]);

  return (
    <form
      action={formAction}
      // saving: the button stays focusable (aria-disabled, not disabled, so focus is
      // not dropped to <body>); a second submit is blocked here, like the contact form
      onSubmit={(e) => {
        if (pending) e.preventDefault();
      }}
      className="admin-paper admin-form"
    >
      {source === "fallback" && state.status === "idle" && (
        <p className="admin-form__hint">
          No book saved in the database yet: these are the site&rsquo;s built-in values. Save to put them live.
        </p>
      )}

      {(errorList.length > 0 || state.status === "error") && (
        <div ref={summary} tabIndex={-1} role="alert" className="admin-form__summary">
          {state.status === "error" ? (
            <p>Not saved: the database refused it. Your text is still here.</p>
          ) : (
            <>
              <p>Not saved. Please fix:</p>
              <ul>
                {errorList.map((f) => (
                  <li key={f}>
                    <a href={`#${fid(f)}`}>{errors[f]}</a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {READING_FIELDS.map((f) => {
        const err = errors[f];
        const hintId = f === "note" ? `${fid(f)}-hint` : undefined;
        const errId = err ? `${fid(f)}-err` : undefined;
        const describedBy = [hintId, errId].filter(Boolean).join(" ") || undefined;
        const common = {
          id: fid(f),
          name: f,
          required: true,
          readOnly: pending,
          defaultValue: values[f],
          "aria-invalid": err ? (true as const) : undefined,
          "aria-describedby": describedBy,
          className: "admin-field__input",
        };
        return (
          <div key={`${f}-${state.n}`} className={`admin-field admin-field--${f}`}>
            <label htmlFor={fid(f)} className="admin-field__label">
              {LABELS[f]}
            </label>
            {f === "note" ? (
              <textarea
                {...common}
                rows={3}
                maxLength={READING_LIMITS.note}
                onChange={(e) => setNoteLen(e.currentTarget.value.length)}
              />
            ) : f === "page" || f === "pages" ? (
              <input
                {...common}
                type="number"
                inputMode="numeric"
                step={1}
                min={f === "page" ? 0 : 1}
                max={f === "pages" ? READING_LIMITS.pages : undefined}
              />
            ) : (
              <input {...common} type="text" maxLength={READING_LIMITS[f]} autoComplete="off" />
            )}
            {f === "note" && (
              <p id={hintId} className="admin-field__hint">
                At most {READING_LIMITS.note} characters.{" "}
                <span className="admin-mono" aria-live="polite" aria-atomic="true">
                  {noteLen}/{READING_LIMITS.note}
                </span>
              </p>
            )}
            {err && (
              <p id={errId} className="admin-field__err">
                <span aria-hidden="true">! </span>
                {err}
              </p>
            )}
          </div>
        );
      })}

      <div className="admin-form__foot">
        <button type="submit" className="pill pill--amber" aria-disabled={pending || undefined}>
          {pending ? "Saving…" : "Save the book"}
        </button>
        <p aria-live="polite" className="admin-form__done">
          {state.status === "saved" ? "Saved. The site shows it now." : ""}
        </p>
      </div>
    </form>
  );
}
