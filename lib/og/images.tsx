import { ImageResponse } from "next/og";
import { PIECE_SHAPES } from "@/components/chess/PieceIcon";
import { PIECE_INFO, type PieceType } from "@/lib/chess";
import { site } from "@/content/site";
import { SITE_URL } from "@/lib/site-url";
import { OG_FONTS } from "./fonts";
import { Backdrop, C, FONT, Frame, Label, Mero, OG_SIZE } from "./scene";

const fonts = [...OG_FONTS];

/** Domain in the corner of every card: from lib/site-url.ts, so a new domain shows up by itself. */
function Footer({ right }: { right?: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        bottom: 40,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Label color={C.cream300} size={17}>
        {SITE_URL.host}
      </Label>
      {right ? (
        <Label color={C.cream300} size={17}>
          {right}
        </Label>
      ) : null}
    </div>
  );
}

/** Share image for / and /study: the name, the role, the lamp and Mero. */
export function siteImage(): ImageResponse {
  const [first, ...rest] = site.name.split(" ");
  return new ImageResponse(
    <Frame>
      <Backdrop lampX={958} />
      <Mero x={688} y={524} scale={1.02} />

      <div
        style={{
          position: "absolute",
          left: 80,
          top: 70,
          width: 620,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Label>The Midnight Study</Label>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 26,
            fontFamily: FONT.display,
            fontWeight: 600,
            fontSize: 104,
            lineHeight: 0.98,
            letterSpacing: -2,
            color: C.cream50,
          }}
        >
          <span>{first}</span>
          <span>{rest.join(" ")}</span>
        </div>
        <div style={{ display: "flex", marginTop: 30, fontSize: 32, color: C.amber300 }}>{site.role}</div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 18,
            fontFamily: FONT.display,
            fontStyle: "italic",
            fontSize: 30,
            lineHeight: 1.3,
            color: C.cream100,
            maxWidth: 560,
          }}
        >
          <span>{site.headline.statement}</span>
          <span style={{ color: C.mist400 }}>{site.headline.followUp}</span>
        </div>
      </div>

      <Footer right="Mero keeps the lamp on" />
    </Frame>,
    { ...OG_SIZE, fonts },
  );
}

/** A figurine from the site's own piece set (PieceIcon), as a cream "white" piece. */
function Piece({ type, size, stroke = 1.2 }: { type: PieceType; size: number; stroke?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={C.cream50}
      stroke={C.ink900}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PIECE_SHAPES[type]}
      {type === "queen" ? <circle cx="12" cy="5" r="1.25" fill={C.amber400} /> : null}
      {type === "knight" ? <circle cx="11.2" cy="7.8" r=".55" fill={C.ink900} /> : null}
    </svg>
  );
}

export interface GameCard {
  title: string;
  /** project number: the page number in the corner, as on the case-study page */
  gameNo: number;
  /** one short plain sentence (see ogSummary) */
  summary: string;
  piece: PieceType;
  /** "Shipped" / "In progress" / "Archived" */
  status: string;
  year: number;
}

/**
 * The share image's line under the title: the summary's first sentence, cut at a
 * word to at most `max` characters (two lines of the page at 28px).
 */
export function ogSummary(summary: string, max = 100): string {
  const first = summary.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? summary;
  if (first.length <= max) return first;
  const cut = first.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[,;:\s]+$/, "")}…`;
}

/** Long titles step down so they stay on two lines of the page. */
const titleSize = (title: string) => (title.length <= 12 ? 96 : title.length <= 18 ? 80 : 62);

/** Share image for a case study: a page of the book under the lamp. Plain words only. */
export function gameImage(g: GameCard): ImageResponse {
  const tag = PIECE_INFO[g.piece].tag;
  return new ImageResponse(
    <Frame>
      <Backdrop lampX={1000} />

      {/* the piece, standing in the lamp light, with its shadow on the desk */}
      <div
        style={{
          position: "absolute",
          left: 850,
          top: 512,
          width: 160,
          height: 18,
          borderRadius: 100,
          backgroundColor: "rgba(5,7,14,0.4)",
          display: "flex",
        }}
      />
      <div style={{ position: "absolute", left: 806, top: 290, display: "flex" }}>
        <Piece type={g.piece} size={250} stroke={0.75} />
      </div>

      {/* the book page */}
      <div
        style={{
          position: "absolute",
          left: 72,
          top: 66,
          width: 690,
          height: 420,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "38px 46px 36px",
          backgroundColor: C.cream50,
          borderRadius: 4,
          boxShadow: "0 24px 60px rgba(3,5,12,0.6), 8px 8px 0 rgba(30,24,19,0.35)",
          transform: "rotate(-1.4deg)",
          color: C.ink900,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderBottom: `1.5px solid ${C.ink900}`,
              paddingBottom: 12,
            }}
          >
            <Label color={C.ink500} size={17}>
              Case study
            </Label>
            <Label color={C.ink500} size={17}>{`p. ${10 + g.gameNo * 12}`}</Label>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 26,
              fontFamily: FONT.display,
              fontWeight: 600,
              fontSize: titleSize(g.title),
              lineHeight: 1.02,
              letterSpacing: -1.5,
            }}
          >
            {g.title}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 14,
              fontFamily: FONT.display,
              fontStyle: "italic",
              fontSize: 28,
              lineHeight: 1.25,
              color: C.ink500,
            }}
          >
            {g.summary}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexGrow: 1 }}>
            <Piece type={g.piece} size={46} />
            <div style={{ display: "flex", fontSize: 30, color: C.ink900 }}>{tag}</div>
            <div style={{ display: "flex", fontSize: 30, color: C.ink500 }}>·</div>
            <div
              style={{
                display: "flex",
                fontFamily: FONT.mono,
                fontSize: 24,
                padding: "6px 14px",
                borderRadius: 999,
                backgroundColor: C.ink900,
                color: C.amber300,
              }}
            >
              {g.status}
            </div>
          </div>
          <Label color={C.ink500} size={17}>
            {String(g.year)}
          </Label>
        </div>
      </div>

      <Footer right={`${site.name} · The Midnight Study`} />
    </Frame>,
    { ...OG_SIZE, fonts },
  );
}
