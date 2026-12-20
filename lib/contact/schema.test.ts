import { describe, expect, it } from "vitest";
import { LIMITS, MESSAGES, parseContact } from "./schema";

const ok = { name: "Ada Lovelace", email: "ada@example.com", message: "Hello there, let's build something." };
const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe("contact schema", () => {
  it("accepts a good message and trims it", () => {
    const r = parseContact({ name: "  Ada  ", email: " ada@example.com ", message: "  Hello there, friend.  " });
    expect(r).toEqual({ ok: true, data: { name: "Ada", email: "ada@example.com", message: "Hello there, friend." } });
  });

  it("gives the same result from FormData and a plain object", () => {
    expect(parseContact(fd(ok))).toEqual(parseContact(ok));
    expect(parseContact(fd({ ...ok, email: "x" }))).toEqual(parseContact({ ...ok, email: "x" }));
  });

  it("strips CR/LF and control characters from the name (it goes in the subject)", () => {
    const r = parseContact({ ...ok, name: "Ada\r\nBcc: evil@x.com\u0007" });
    expect(r.ok && r.data.name).toBe("Ada Bcc: evil@x.com");
  });

  it("strips invisible format characters (RLO, zero-width) from the name", () => {
    const r = parseContact({ ...ok, name: "Ada\u202Egnp.exe\u200B Love\u200Dlace\uFEFF" });
    expect(r.ok && r.data.name).toBe("Adagnp.exe Lovelace");
    // a name made only of invisible characters is empty, so it is an error
    expect(parseContact({ ...ok, name: "\u200B\u202E\u2066" }).ok).toBe(false);
  });

  it("keeps line breaks in the message", () => {
    const r = parseContact({ ...ok, message: "Line one\r\nLine two\u0000" });
    expect(r.ok && r.data.message).toBe("Line one\nLine two");
  });

  it("plain-language errors per field", () => {
    const r = parseContact({ name: "   ", email: "not-an-email", message: "short" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toEqual({ name: MESSAGES.name, email: MESSAGES.email, message: MESSAGES.message });
    expect(MESSAGES.message).toBe("A few more words, please (at least 10 characters).");
  });

  it("missing fields are errors, not crashes", () => {
    const r = parseContact({});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["email", "message", "name"]);
  });

  it("min / max limits", () => {
    expect(parseContact({ ...ok, message: "x".repeat(9) }).ok).toBe(false);
    expect(parseContact({ ...ok, message: "x".repeat(10) }).ok).toBe(true);
    expect(parseContact({ ...ok, message: "x".repeat(4000) }).ok).toBe(true);
    const long = parseContact({ ...ok, message: "x".repeat(4001) });
    expect(!long.ok && long.errors.message).toBe(MESSAGES.messageLong);
    const name = parseContact({ ...ok, name: "n".repeat(81) });
    expect(!name.ok && name.errors.name).toBe(MESSAGES.nameLong);
    const email = parseContact({ ...ok, email: "a".repeat(250) + "@x.com" });
    expect(!email.ok && email.errors.email).toBe(MESSAGES.email);
  });

  it.each(["a@b", "a b@c.com", "@c.com", "a@", "a@@b.com"])("rejects the email %s", (email) => {
    const r = parseContact({ ...ok, email });
    expect(!r.ok && r.errors.email).toBe(MESSAGES.email);
  });

  it("echoes values cut to the limits", () => {
    const r = parseContact({ name: "n".repeat(100), email: "x", message: "m".repeat(5000) });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.values.name).toHaveLength(LIMITS.name[1]);
    expect(r.values.message).toHaveLength(LIMITS.message[1]);
    expect(r.values.email).toBe("x");
  });
});
