/**
 * Which view a visitor prefers: the Midnight Study (/study) or the simple page
 * ("/", the default). One cookie, `ms_view=study`; no cookie means the simple page.
 * Written and cleared in the browser, read by proxy.ts (design/plain/PLAN.md).
 */
export const VIEW_COOKIE = "ms_view";
export const STUDY_VIEW = "study";
const MAX_AGE = 180 * 24 * 60 * 60;

/** The string for `document.cookie`: remember the Study, or (`study` false) forget it. */
export function viewCookie(study: boolean, secure: boolean): string {
  const value = study ? `${STUDY_VIEW}; Max-Age=${MAX_AGE}` : "; Max-Age=0";
  // no Secure on http://localhost, where some browsers would refuse the cookie
  return `${VIEW_COOKIE}=${value}; Path=/; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/** Does this cookie string ("a=1; ms_view=study") ask for the Study? */
export const hasStudyCookie = (cookies: string) =>
  cookies.split(";").some((c) => c.trim() === `${VIEW_COOKIE}=${STUDY_VIEW}`);

const listeners = new Set<() => void>();

function write(study: boolean) {
  try {
    document.cookie = viewCookie(study, location.protocol === "https:");
  } catch {
    /* cookies blocked: the site works, the choice is just not remembered */
  }
  listeners.forEach((l) => l());
}

export const rememberStudy = () => write(true);
export const forgetStudy = () => write(false);

/** Browser only: is the Study the remembered view? */
export function prefersStudy(): boolean {
  try {
    return hasStudyCookie(document.cookie);
  } catch {
    return false;
  }
}

/** For useSyncExternalStore: runs `onChange` when this tab changes the choice. */
export function subscribeView(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/**
 * Run `fn` once the visitor really sees the page: now, or, on a page the browser
 * prerendered in the background, when it is activated. Returns the cleanup.
 */
export function whenActivated(fn: () => void, doc: EventTarget & { prerendering?: boolean } = document) {
  if (!doc.prerendering) {
    fn();
    return () => {};
  }
  doc.addEventListener("prerenderingchange", fn, { once: true });
  return () => doc.removeEventListener("prerenderingchange", fn);
}

/** The projects section of the remembered view. */
export const projectsHref = (study: boolean) => (study ? "/study#work" : "/#q-work");

const ROOM_IDS = new Set(["work", "how-i-work", "about", "skills", "contact"]);

/**
 * The room's section for a hash of the simple page ("#q-work" → "#work"), or null.
 * Needed when "/#q-work" is opened by a returning visitor: the server never sees
 * the hash, and the browser carries it over the redirect to /study.
 */
export function roomHash(hash: string): string | null {
  if (!hash.startsWith("#q-")) return null;
  const id = hash.slice(3);
  if (ROOM_IDS.has(id)) return `#${id}`;
  if (id.startsWith("project-")) return "#work";
  return id === "reading" ? "#about" : null;
}
