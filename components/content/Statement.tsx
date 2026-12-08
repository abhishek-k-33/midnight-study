import { CodeXml, Ear, PencilLine, Share } from "@/components/icons";
import type { Site } from "@/lib/content/schemas";

const ICONS = { listen: Ear, design: PencilLine, build: CodeXml, ship: Share } as const;
const TILTS = [-3, 2, -1];

/**
 * The statement sentence, fully shown (the /quick and reduced-motion version of
 * §5.16): key words in amber pills, tech names as tilted paper labels.
 */
export function Statement({ parts }: { parts: Site["statement"] }) {
  let tech = 0;
  return (
    <p className="statement font-display text-display-m font-medium text-cream-100">
      {parts.map((part, i) => {
        if (part.kind === "text") return <span key={i}>{part.text}</span>;
        if (part.kind === "key") {
          const Icon = ICONS[part.icon];
          return (
            <span key={i} className="statement__key">
              <Icon aria-hidden="true" className="statement__icon" strokeWidth={2.25} />
              {part.text}
            </span>
          );
        }
        const tilt = TILTS[tech++ % TILTS.length];
        return (
          <span key={i} className="statement__tech" style={{ rotate: `${tilt}deg` }}>
            {part.text}
          </span>
        );
      })}
    </p>
  );
}
