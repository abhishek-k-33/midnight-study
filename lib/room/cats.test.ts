import { describe, expect, it } from "vitest";
import {
  boxOut,
  catBox,
  catShown,
  catWindows,
  HERO_CAT_BOX,
  idlePose,
  PLACES,
  POSE_SRC,
  poseBox,
  sourceBox,
  visibleBox,
  type Box,
} from "./cats";
import { buildLegs, defaultFree, GAP, SCENES, sceneDef, sceneUnit, sceneView, type SceneId } from "./world";

const timeline = (vw: number, vh: number) => {
  const heights = SCENES.map((s, i) => s.len * (i === 0 ? vh : sceneUnit(vw, vh)));
  const tops = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0));
  return { tops, legs: buildLegs(tops, heights[0], vw, vh) };
};
const idx = (id: SceneId) => SCENES.findIndex((s) => s.id === id);
const inside = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

describe("cat places (SPEC §2)", () => {
  it("every place lists its idle, petting, curious and blink poses as layers", () => {
    for (const p of Object.values(PLACES)) {
      const poses = p.poses.map((s) => s.pose);
      expect(new Set(poses).size).toBe(poses.length);
      expect(poses).toContain(p.pet);
      if (p.curious) expect(poses).toContain(p.curious);
      if (p.blink) {
        expect(idlePose(p).pose).toBe("sit");
        expect(poses).toContain(p.blink.pose);
        expect(p.blink.period).toBeGreaterThanOrEqual(6);
        expect(p.blink.period).toBeLessThanOrEqual(9);
      }
      for (const s of p.poses) expect(POSE_SRC[s.pose]).toBeDefined();
    }
  });

  it("blink periods differ, so two cats never blink in step", () => {
    const periods = Object.values(PLACES).flatMap((p) => (p.blink ? [p.blink.period] : []));
    expect(new Set(periods).size).toBe(periods.length);
  });

  it("Projects: sit behind the table's right end, 65 units of her above the tabletop", () => {
    const p = PLACES.work;
    const sit = sourceBox(idlePose(p));
    expect(sit.x).toBe(2716);
    expect(sit.w).toBe(100);
    expect(sit.h).toBeCloseTo(119.1, 1);
    expect(sit.y).toBeCloseTo(1070.5, 0);
    expect(p.clip! - sit.y).toBeGreaterThan(60);
    expect(p.clip! - sit.y).toBeLessThan(70);
    // the blink frame shares her top-left
    const blink = sourceBox(p.poses.find((s) => s.pose === "sit-happy")!);
    expect(blink.x).toBe(sit.x);
    expect(blink.y).toBeCloseTo(sit.y, 5);
    // every pose is clipped by the tabletop; the bust poses are centred on her
    for (const s of p.poses) expect(s.clip).toBe(true);
    const curious = sourceBox(p.poses.find((s) => s.pose === "curious-left")!);
    expect(curious.x + curious.w / 2).toBeCloseTo(2766, 5);
  });

  it("About: peek on the crown (base 628); petting pops up behind it, clipped at 627", () => {
    const p = PLACES.about;
    expect(idlePose(p).base).toBe(628);
    expect(idlePose(p).clip).toBeFalsy();
    const happy = p.poses.find((s) => s.pose === "happy")!;
    expect(happy.clip).toBe(true);
    expect(p.clip).toBe(627);
    expect(sourceBox(happy).y + sourceBox(happy).h).toBeGreaterThan(p.clip!);
  });

  it("only grounded places: Projects and About; no Skills cat, no Contact cat (dropped in step 8)", () => {
    expect(Object.keys(PLACES).sort()).toEqual(["about", "work"]);
  });

  it("the pet area is inside the cat's box, on her visible body", () => {
    for (const p of Object.values(PLACES)) {
      expect(inside(p.hit, catBox(p))).toBe(true);
      const v = visibleBox(p);
      expect(p.hit.y + p.hit.h).toBeLessThanOrEqual(v.y + v.h + 0.01);
      if (p.clip !== undefined && p.poses.every((s) => s.clip)) expect(p.hit.y + p.hit.h).toBeLessThanOrEqual(p.clip);
    }
  });

  it("the pet area is ≥ 44 px in every stack size (the idle width sets the scale)", () => {
    for (const p of Object.values(PLACES)) {
      for (const w of p.stack.w) {
        const k = w / idlePose(p).w;
        expect(p.hit.w * k).toBeGreaterThanOrEqual(44);
        expect(p.hit.h * k).toBeGreaterThanOrEqual(44);
      }
    }
  });

  it("baked boxes add the 16 px padding round the source box", () => {
    const s = idlePose(PLACES.work);
    const k = s.w / POSE_SRC.sit.w;
    const b = poseBox(s);
    expect(b.w).toBeCloseTo((393 + 32) * k, 6);
    expect(b.x).toBeCloseTo(2716 - 16 * k, 6);
  });
});

describe("hand-off between places (SPEC §3.3)", () => {
  const SIZES = [
    [1024, 640],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ] as const;
  // as RoomMotion: a place's own cat in Projects and About, else the hero cat
  // at the keyboard (the hero, Statement, How I work, Skills, Contact)
  const cats = () =>
    SCENES.map((s) => {
      const p = Object.values(PLACES).find((q) => q.scene === s.id);
      return p ? { key: p.id, box: visibleBox(p) } : { key: "hero", box: HERO_CAT_BOX };
    });

  for (const [vw, vh] of SIZES)
    it(`${vw}×${vh}: one cat at a time, each shown while her scene is home`, () => {
      const { tops, legs } = timeline(vw, vh);
      const list = cats();
      const win = catWindows(list, legs, vw, vh);
      // never two cats at once
      const end = tops[tops.length - 1] + 3 * vh;
      for (let y = 0; y < end; y += 7) {
        const on = new Set(win.filter((w) => y > w.y0 && y < w.y1).map((w) => w.key));
        expect(on.size).toBeLessThanOrEqual(1);
      }
      // every scene with a cat shows her once the camera has arrived
      list.forEach((c, i) => {
        if (i === 0) return;
        expect(catShown(win, c.key, legs[i].y1 + 1)).toBe(true);
      });
      // the hero cat is gone at Projects, back at the keyboard for How I work
      expect(catShown(win, "hero", legs[idx("work")].y1 + 1)).toBe(false);
      expect(catShown(win, "hero", legs[idx("how-i-work")].y1 + 1)).toBe(true);
      expect(win.filter((w) => w.key === "hero")).toHaveLength(3);
      // Skills has no place-cat: the hero cat's window, as before step 9
      expect(catShown(win, "about", legs[idx("skills")].y1 + 1)).toBe(false);
      expect(catShown(win, "hero", legs[idx("skills")].y1 + 1)).toBe(true);
      // Contact has no place-cat either: the hero cat's window (out of shot there)
      expect(catShown(win, "hero", legs[idx("contact")].y1 + 1)).toBe(true);
    });
});

describe("Contact shot: the sill and the envelope (step 8, design/m8/ARCHITECTURE.md)", () => {
  // every camera size checked when the shot was chosen (camera needs ≥ 1024 × 640)
  const SIZES = [
    [1024, 640],
    [1024, 768],
    [1280, 720],
    [1280, 800],
    [1280, 1024],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1680, 1050],
    [1920, 1080],
    [1920, 1200],
    [2560, 1440],
  ] as const;
  /** the envelope on the sill (WorldArt Envelope, rotated and scaled): left / right edge, sill line */
  const ENVELOPE = { l: 2060, r: 2130 };
  const SILL = 694;

  for (const [vw, vh] of SIZES)
    it(`${vw}×${vh}: sill ≥ 200px down, the hero cat wholly out of shot, the envelope clear of the panel`, () => {
      const f = defaultFree("right", vw, vh);
      const v = sceneView(sceneDef("contact"), vw, vh, f);
      const y = (wy: number) => wy * v.S + v.ty;
      const x = (wx: number) => wx * v.S + v.tx;
      expect(y(SILL)).toBeGreaterThanOrEqual(200);
      expect(y(SILL)).toBeLessThanOrEqual(vh);
      // no hero cat peeking in at an edge (a margin of 40px, boxOut's default)
      expect(boxOut(HERO_CAT_BOX, v, vw, vh)).toBe(true);
      // the envelope stays on screen, left of the panel's gap
      expect(x(ENVELOPE.l)).toBeGreaterThanOrEqual(0);
      expect(x(ENVELOPE.r)).toBeLessThanOrEqual(f.r - GAP);
    });

  it("stack: the vignette crop is the sill corner", () => {
    const crop = sceneDef("contact").crop!;
    expect(crop).toEqual([1830, 600, 400, 360]);
    expect(SILL).toBeGreaterThan(crop[1]);
    expect(SILL).toBeLessThan(crop[1] + crop[3]);
  });
});
