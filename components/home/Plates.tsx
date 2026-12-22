import localFont from "next/font/local";
import type { Plate } from "@/lib/content/schemas";

/*
 * Only the letters on the plate (2 to 5 KB each, assets/fonts/README.txt), loaded
 * when the plate is on a page and never preloaded. Without them the words fall back
 * to the system's own Devanagari / Gujarati font.
 */
const devanagari = localFont({
  src: "../../assets/fonts/NotoSerifDevanagari-plate.woff2",
  weight: "500",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});
const gujarati = localFont({
  src: "../../assets/fonts/NotoSerifGujarati-plate.woff2",
  weight: "500",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});
const SCRIPT: Record<string, string> = {
  hi: devanagari.className,
  mr: devanagari.className,
  gu: gujarati.className,
};

type Languages = Extract<Plate, { kind: "languages" }>;
type Figure = Extract<Plate, { kind: "number" }>;

/** The languages an app speaks, each in its own script. Screen readers get one sentence. */
function LanguagePlate({ plate }: { plate: Languages }) {
  const names = new Intl.ListFormat("en-GB").format(plate.items.map((l) => l.english));
  return (
    <div className="home-plate home-plate--langs" role="img" aria-label={`${plate.caption}: ${names}`}>
      <span className="label">{plate.caption}</span>
      <span className="home-langs">
        {plate.items.map((l) => (
          <span key={l.lang} className="home-langs__item">
            <span lang={l.lang} className={`home-langs__name ${SCRIPT[l.lang] ?? ""}`}>
              {l.name}
            </span>
            <span className="home-langs__english">{l.english}</span>
          </span>
        ))}
      </span>
    </div>
  );
}

/** One big measured number and up to two small facts. */
function NumberPlate({ plate }: { plate: Figure }) {
  return (
    <div className="home-plate home-plate--number">
      <p className="label">{plate.caption}</p>
      <div>
        <p>
          <span className="home-figure">
            {plate.value} <span className="home-figure__unit">{plate.unit}</span>
          </span>{" "}
          <span className="home-figure__text">{plate.text}</span>
        </p>
        <ul className="home-facts">
          {plate.facts.map((f) => (
            <li key={f.label}>
              <strong>{f.value}</strong> <span>{f.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** What a project card shows when it has no screenshot (SPEC §4.4). */
export function ProjectPlate({ plate }: { plate: Plate }) {
  return plate.kind === "languages" ? <LanguagePlate plate={plate} /> : <NumberPlate plate={plate} />;
}
