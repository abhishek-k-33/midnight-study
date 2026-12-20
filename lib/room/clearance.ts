/**
 * How far below the viewport top a scroll should leave an element, so the fixed
 * header does not cover it: its own `scroll-margin-top` plus the page's
 * `scroll-padding-top`. Outside camera mode the page's padding holds the
 * header's clearance and the elements' own margins are 0 (globals.css); in
 * camera mode it is the other way round. Code that scrolls to an element by
 * hand (window.scrollTo with a computed top) uses this, like the browser does.
 */
export function clearance(scrollMarginTop: string, scrollPaddingTop: string): number {
  // "auto" (no padding set) parses to NaN: none
  return (parseFloat(scrollMarginTop) || 0) + (parseFloat(scrollPaddingTop) || 0);
}

/** `clearance` for an element on the live page. */
export function headerClearance(el: Element): number {
  return clearance(
    getComputedStyle(el).scrollMarginTop,
    getComputedStyle(document.documentElement).scrollPaddingTop,
  );
}
