/**
 * Element ids on one case-study page. With Cache Components, Next keeps up to
 * three visited routes mounted (hidden with <Activity>, docs: "Preserving UI
 * state"), so the room and one or two games can share the document after Back
 * or "Next game". Every id on a game page therefore carries its slug. The
 * "game-" prefix clashes with nothing in the room (the bookshelf uses
 * `book-<slug>`). Server Components cannot use useId here: two routes are two
 * separate RSC renders, and their ids would collide.
 */
export function gameIds(slug: string) {
  const g = `game-${slug}`;
  return {
    /** the page's <main>, the skip link's target */
    content: g,
    title: `${g}-title`,
    summary: `${g}-summary`,
    final: `${g}-final`,
    differently: `${g}-differently`,
    move: (n: number) => `${g}-move-${n}`,
    /** Prefix for a move diagram's SVG ids; the pinned rail's copy gets its own. */
    diagram: (n: number, rail = false) => `${g}-${rail ? "rail" : "diagram"}-${n}`,
  };
}
export type GameIds = ReturnType<typeof gameIds>;
