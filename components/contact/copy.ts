/**
 * The contact form's words (design/m8/ARCHITECTURE.md, DESIGN.md §5.11).
 * Room (/study): a touch of chess and Mero. The plain page (/): plain words only (no chess words,
 * DESIGN.md §5.13). Plain data: server components pass it to the client form.
 */
export interface ContactCopy {
  /** the pill that opens the form */
  open: string;
  /** the note after a send */
  sent: string;
  sentMore: string;
  send: string;
  /** handwritten greeting at the top of the letter */
  greeting: string;
  /** too many sends from one place (before the address) */
  limited: string;
}

export const ROOM_COPY: ContactCopy = {
  open: "Offer a draw (let’s collaborate)",
  sent: "Sent. It’s on its way to my inbox.",
  sentMore: "I read every message and reply within a few days.",
  send: "Send it",
  greeting: "Dear Abhishek,",
  limited: "That’s a lot of letters at once. Try again in a few minutes, or email me directly:",
};

export const PLAIN_COPY: ContactCopy = {
  open: "Write me a message",
  sent: "Sent. Thanks, I’ll reply soon.",
  sentMore: "I read every message and reply within a few days.",
  send: "Send message",
  greeting: "Dear Abhishek,",
  limited: "That’s a lot of messages at once. Try again in a few minutes, or email me directly:",
};
