import { PassageLink } from "@/components/chrome/PassageLink";
import { SimpleViewLink } from "@/components/chrome/SimpleViewLink";
import { List } from "@/components/icons";

/**
 * "Simple view" | "Midnight Study" (design/plain/switch.html): two links that look
 * like one control. Ink fill = the page you are on; the amber lamp dot always marks
 * the Study. Visiting /study remembers the choice; "Simple view" forgets it, also on "/" itself
 * (the visitor may have come back here with the browser's Back button).
 */
export function ViewSwitch() {
  return (
    <nav aria-label="Site version" className="view-switch">
      <SimpleViewLink href="/" aria-current="page" className="view-switch__link">
        <List aria-hidden="true" className="view-switch__icon" />
        Simple<span className="view-switch__long">&nbsp;view</span>
      </SimpleViewLink>
      <PassageLink way="door" href="/study" className="view-switch__link">
        <span className="view-switch__dot" aria-hidden="true" />
        <span className="view-switch__long">Midnight&nbsp;</span>Study
      </PassageLink>
    </nav>
  );
}
