import Image from "next/image";
import peek from "@/assets/mero/peek.png";
import { ContactCard } from "@/components/contact/ContactCard";
import { ContactLinks } from "@/components/contact/ContactLinks";
import { PLAIN_COPY } from "@/components/contact/copy";
import type { Site } from "@/lib/content/schemas";
import { SectionHead } from "./SectionHead";

/** 05: how to reach me, and the letter with the form (it also works without JavaScript). */
export function ContactLetter({ site }: { site: Site }) {
  return (
    <section id="q-contact" tabIndex={-1} aria-labelledby="q-contact-title" className="home-panel">
      <div className="frame home-contact">
        <div className="home-contact__text">
          <SectionHead
            n={5}
            kicker="Contact"
            id="q-contact-title"
            title="Let’s work together."
            sub="Tell me what you’re making."
          >
            A project, a role or just a question. It comes straight to my inbox.
          </SectionHead>
          <ContactLinks site={site} />
        </div>
        <div className="home-contact__letter no-print">
          <div className="home-letter">
            <Image src={peek} alt="" sizes="132px" className="home-letter__cat" />
            <p className="home-letter__greeting" aria-hidden="true">
              {PLAIN_COPY.greeting}
            </p>
            <ContactCard copy={PLAIN_COPY} email={site.email} permalink="/#q-contact" />
          </div>
        </div>
      </div>
    </section>
  );
}
