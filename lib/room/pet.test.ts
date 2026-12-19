import { describe, expect, it } from "vitest";
import { createPetter, PET_MS, purrLines, type PetTarget } from "./pet";

/** A fake clock: timers run when `tick` passes their time. */
function fakeClock() {
  let now = 0;
  let id = 0;
  const due = new Map<number, { at: number; fn: () => void }>();
  return {
    set: (fn: () => void, ms: number) => {
      due.set(++id, { at: now + ms, fn });
      return id;
    },
    clear: (t: number) => void due.delete(t),
    tick(ms: number) {
      const end = now + ms;
      for (;;) {
        const next = [...due.entries()].filter(([, d]) => d.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        due.delete(next[0]);
        now = next[1].at;
        next[1].fn();
      }
      now = end;
    },
    get pending() {
      return due.size;
    },
  };
}

function fakeCat(): PetTarget & { attrs: Set<string> } {
  const attrs = new Set<string>();
  return { attrs, setAttribute: (n) => void attrs.add(n), removeAttribute: (n) => void attrs.delete(n) };
}

function setup(settle = 0) {
  const clock = fakeClock();
  const said: string[] = [];
  const petter = createPetter({ settle, clock, say: (l) => said.push(l), line: purrLines() });
  return { clock, said, petter, cat: fakeCat() };
}

describe("petting Mero", () => {
  it("a pet sets the pose and the note, says a line, and both go after PET_MS", () => {
    const { clock, said, petter, cat } = setup();
    expect(petter.pet(cat)).toBe(true);
    expect([...cat.attrs].sort()).toEqual(["data-petted", "data-purr"]);
    expect(said).toEqual(["Mero purrs."]);
    clock.tick(PET_MS - 1);
    expect(cat.attrs.has("data-purr")).toBe(true);
    clock.tick(1);
    expect(cat.attrs.size).toBe(0);
    expect(petter.busy).toBe(false);
  });

  it("pets during the cool-down are ignored", () => {
    const { clock, said, petter, cat } = setup();
    petter.pet(cat);
    clock.tick(700);
    expect(petter.pet(cat)).toBe(false);
    clock.tick(PET_MS - 701);
    expect(petter.pet(cat)).toBe(false);
    expect(said).toHaveLength(1);
    clock.tick(1);
    expect(petter.pet(cat)).toBe(true);
    expect(said).toHaveLength(2);
  });

  it("consecutive pets alternate the line, so it is read out again", () => {
    const { clock, said, petter, cat } = setup();
    for (let i = 0; i < 3; i++) {
      petter.pet(cat);
      clock.tick(PET_MS);
    }
    expect(said).toEqual(["Mero purrs.", "Mero purrs again.", "Mero purrs."]);
  });

  it("settle: the pose goes back earlier, the note and the cool-down still last PET_MS", () => {
    const { clock, petter, cat } = setup(400);
    petter.pet(cat);
    clock.tick(PET_MS - 400);
    expect(cat.attrs.has("data-petted")).toBe(false);
    expect(cat.attrs.has("data-purr")).toBe(true);
    expect(petter.busy).toBe(true);
    clock.tick(400);
    expect(petter.busy).toBe(false);
  });

  it("unmount clears the running pet's timers and puts her back", () => {
    const { clock, petter, cat } = setup();
    petter.pet(cat);
    clock.tick(PET_MS);
    petter.pet(cat); // a second pet: new timers
    clock.tick(300);
    expect(clock.pending).toBe(2);
    petter.dispose();
    expect(clock.pending).toBe(0);
    expect(cat.attrs.size).toBe(0);
    expect(petter.busy).toBe(false);
  });
});
