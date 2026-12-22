"use client";

import { useRef, useState } from "react";
import type { ContactValues } from "@/lib/contact/fields";
import { ContactBoundary } from "./ContactBoundary";
import { ContactForm } from "./ContactForm";
import type { ContactCopy } from "./copy";

/**
 * The contact card (DESIGN.md §5.11): the pill, the letter-paper form and the
 * fallback if sending breaks. "Write another" starts a new round: a fresh,
 * empty form, already open. "Try again" (after the action threw) starts one
 * with what was typed, so nothing has to be written twice.
 * `permalink`: where a POST without JS lands ("/study#contact", "/#q-contact").
 */
export function ContactCard({ copy, email, permalink }: { copy: ContactCopy; email: string; permalink: string }) {
  const [round, setRound] = useState<{ n: number; values?: ContactValues }>({ n: 0 });
  /** the last checked submission's values (a ref: they only matter if the send throws) */
  const last = useRef<ContactValues | undefined>(undefined);
  return (
    <ContactBoundary
      key={round.n}
      email={email}
      onReset={() => setRound((r) => ({ n: r.n + 1, values: last.current }))}
    >
      <ContactForm
        copy={copy}
        email={email}
        permalink={permalink}
        startOpen={round.n > 0}
        initialValues={round.values}
        onAnother={() => {
          last.current = undefined;
          setRound((r) => ({ n: r.n + 1 }));
        }}
        onSend={(v) => {
          last.current = v;
        }}
      />
    </ContactBoundary>
  );
}
