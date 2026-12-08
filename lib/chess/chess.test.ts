import { describe, expect, it } from "vitest";
import {
  Board,
  InvalidBoardError,
  assertValidBoard,
  isSquare,
  legalMoves,
  pieceLabel,
  squareColour,
  toCoord,
  toSquare,
  validateBoard,
  type PlacedPiece,
  type Square,
} from "./index";

const p = (id: string, type: PlacedPiece["type"], square: string): PlacedPiece => ({
  id,
  type,
  square: square as Square,
});

const sorted = (sq: string[]) => [...sq].sort();

describe("squares", () => {
  it("recognises valid and invalid squares", () => {
    expect(isSquare("a1")).toBe(true);
    expect(isSquare("h8")).toBe(true);
    for (const bad of ["i1", "a0", "a9", "A1", "d10", "", "1a"]) expect(isSquare(bad)).toBe(false);
  });

  it("round-trips coordinates", () => {
    expect(toCoord("a1")).toEqual({ file: 0, rank: 0 });
    expect(toCoord("h8")).toEqual({ file: 7, rank: 7 });
    expect(toSquare({ file: 3, rank: 0 })).toBe("d1");
    expect(() => toSquare({ file: 8, rank: 0 })).toThrow(RangeError);
  });

  it("colours a1 dark and h1 light, like a real board", () => {
    expect(squareColour("a1")).toBe("dark");
    expect(squareColour("h1")).toBe("light");
    expect(squareColour("d1")).toBe("light");
  });
});

describe("Board.from", () => {
  it("throws on two pieces on one square", () => {
    expect(() => Board.from([p("a", "rook", "a1"), p("b", "pawn", "a1")])).toThrow(/both on a1/);
  });
  it("throws on an invalid square", () => {
    expect(() => Board.from([p("a", "rook", "z9")])).toThrow(/invalid square/);
  });
});

describe("legal moves on an empty board", () => {
  const alone = (type: PlacedPiece["type"], sq: string) =>
    legalMoves(Board.from([p("x", type, sq)]), sq as Square);

  it("rook: 14 moves from any square", () => {
    expect(alone("rook", "d4")).toHaveLength(14);
    expect(alone("rook", "a1")).toHaveLength(14);
  });
  it("bishop: 13 from the centre, 7 from a corner", () => {
    expect(alone("bishop", "d4")).toHaveLength(13);
    expect(alone("bishop", "a1")).toHaveLength(7);
  });
  it("queen: 27 from the centre, 21 from a corner", () => {
    expect(alone("queen", "d4")).toHaveLength(27);
    expect(alone("queen", "a1")).toHaveLength(21);
  });
  it("knight: 8 from the centre, 2 from a corner", () => {
    expect(sorted(alone("knight", "d4"))).toEqual(sorted(["b3", "b5", "c2", "c6", "e2", "e6", "f3", "f5"]));
    expect(sorted(alone("knight", "a1"))).toEqual(["b3", "c2"]);
  });
  it("king: 8 from the centre, 3 from a corner (no castling)", () => {
    expect(alone("king", "d4")).toHaveLength(8);
    expect(sorted(alone("king", "a1"))).toEqual(["a2", "b1", "b2"]);
  });
  it("pawn: one or two steps from rank 2, one step later, never sideways", () => {
    expect(sorted(alone("pawn", "e2"))).toEqual(["e3", "e4"]);
    expect(alone("pawn", "e4")).toEqual(["e5"]);
    expect(alone("pawn", "e7")).toEqual(["e8"]);
  });
  it("returns [] for an empty square", () => {
    expect(legalMoves(Board.from([p("x", "rook", "a1")]), "h8")).toEqual([]);
  });
  it("returns moves sorted a1 → h8", () => {
    expect(alone("rook", "h8").slice(0, 2)).toEqual(["h1", "h2"]);
  });
});

describe("blocking by other pieces", () => {
  it("rook stops before a piece and cannot land on it", () => {
    const b = Board.from([p("r", "rook", "a1"), p("q", "queen", "d1")]);
    const moves = legalMoves(b, "a1");
    expect(moves).toContain("c1");
    expect(moves).not.toContain("d1");
    expect(moves).not.toContain("e1");
    expect(moves).toHaveLength(2 + 7); // b1, c1 + a2..a8
  });

  it("bishop is blocked on a diagonal", () => {
    const b = Board.from([p("b", "bishop", "c1"), p("x", "pawn", "e3")]);
    const moves = legalMoves(b, "c1");
    expect(moves).toContain("d2");
    expect(moves).not.toContain("e3");
    expect(moves).not.toContain("f4");
  });

  it("knight jumps over pieces but cannot land on one", () => {
    const b = Board.from([
      p("n", "knight", "b1"),
      p("x", "pawn", "b2"),
      p("y", "pawn", "c2"),
      p("z", "pawn", "a3"),
    ]);
    expect(legalMoves(b, "b1")).toEqual(["d2", "c3"]);
  });

  it("pawn cannot step into a piece, and the double step needs both squares free", () => {
    expect(legalMoves(Board.from([p("a", "pawn", "e2"), p("b", "pawn", "e3")]), "e2")).toEqual([]);
    expect(legalMoves(Board.from([p("a", "pawn", "e2"), p("b", "pawn", "e4")]), "e2")).toEqual(["e3"]);
  });

  it("matches the placeholder board: queen d1 blocked by rook a1 and knight f3", () => {
    const b = Board.from([
      p("queen", "queen", "d1"),
      p("rook", "rook", "a1"),
      p("knight", "knight", "f3"),
      p("e", "pawn", "e4"),
      p("c", "pawn", "c4"),
    ]);
    const q = legalMoves(b, "d1");
    expect(q).toContain("b1");
    expect(q).not.toContain("a1");
    expect(q).toContain("e2");
    expect(q).not.toContain("f3");
    expect(q).not.toContain("g4");
    expect(q).toContain("a4"); // c2, b3, a4 diagonal is open
  });
});

describe("validateBoard", () => {
  const good = [p("q", "queen", "d1"), p("r", "rook", "a1"), p("n", "knight", "g1"), p("e", "pawn", "e2")];

  it("accepts a well-formed board", () => {
    expect(validateBoard(good)).toEqual([]);
    expect(assertValidBoard(good)).toBeInstanceOf(Board);
  });

  it("fails with no queen", () => {
    expect(validateBoard([p("r", "rook", "a1")])).toContainEqual(
      expect.stringMatching(/exactly 1 queen \(found 0\)/),
    );
  });

  it("fails with two queens", () => {
    const errs = validateBoard([...good, p("q2", "queen", "h5")]);
    expect(errs).toContainEqual(expect.stringMatching(/exactly 1 queen \(found 2\)/));
  });

  it("fails on duplicate squares", () => {
    expect(validateBoard([...good, p("x", "pawn", "e2")])).toContainEqual(
      expect.stringMatching(/both on e2/),
    );
  });

  it("fails on duplicate ids", () => {
    expect(validateBoard([...good, p("q", "pawn", "h3")])).toContainEqual(
      expect.stringMatching(/Duplicate piece id "q"/),
    );
  });

  it("fails on an invalid square", () => {
    expect(validateBoard([...good, p("x", "pawn", "i9")])).toContainEqual(
      expect.stringMatching(/not a square/),
    );
  });

  it("fails when piece limits are exceeded", () => {
    const errs = validateBoard([...good, p("r2", "rook", "h1"), p("r3", "rook", "h4")]);
    expect(errs).toContainEqual(expect.stringMatching(/at most 2 rooks \(found 3\)/));
    expect(validateBoard([...good, p("k1", "king", "e5"), p("k2", "king", "e7")])).toContainEqual(
      expect.stringMatching(/at most 1 king /),
    );
  });

  it("fails when a pawn stands on rank 1 or 8", () => {
    expect(validateBoard([...good, p("x", "pawn", "b8")])).toContainEqual(
      expect.stringMatching(/ranks 1 and 8/),
    );
    expect(validateBoard([...good, p("y", "pawn", "b1")])).toContainEqual(
      expect.stringMatching(/ranks 1 and 8/),
    );
  });

  it("fails when a piece is boxed in with no legal move", () => {
    // Rook in the a1 corner, walled in by the queen on b1 and a pawn on a2.
    const boxed = [p("q", "queen", "b1"), p("r", "rook", "a1"), p("x", "pawn", "a2"), p("y", "pawn", "a3")];
    const errs = validateBoard(boxed);
    expect(errs).toContainEqual(expect.stringMatching(/"r" \(rook on a1\) has no legal move/));
    // The a2 pawn is blocked by a3 too.
    expect(errs).toContainEqual(expect.stringMatching(/"x" \(pawn on a2\) has no legal move/));
  });

  it("reports every problem at once and throws a typed error", () => {
    const bad = [p("q", "queen", "d1"), p("q2", "queen", "d1"), p("x", "pawn", "z0")];
    const errs = validateBoard(bad);
    expect(errs.length).toBeGreaterThanOrEqual(3);
    expect(() => assertValidBoard(bad)).toThrow(InvalidBoardError);
  });
});

describe("pieceLabel", () => {
  it("builds the screen-reader label from the brief", () => {
    expect(pieceLabel("queen", "Pixel Sentinel", "d1")).toBe(
      "Queen: Pixel Sentinel, flagship full-stack project. Square d1.",
    );
  });
});
