"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { forgetStudy, rememberStudy } from "@/lib/view-choice";
import { PassageLink } from "./PassageLink";

/**
 * A link to the simple page that also makes it the visitor's view again. The cookie
 * goes before the navigation starts. A middle click (new tab) is a choice too, but
 * fires `auxclick`, not `click`. "Open in new tab" from the right-click menu fires
 * nothing: the new tab still shows the simple page, but the cookie stays.
 * `fade`: leave the Study through the night (desktop, design/transitions/SPEC.md §5).
 */
export function SimpleViewLink({
  onClick,
  fade = false,
  ...rest
}: Pick<ComponentProps<typeof Link>, "className" | "children" | "onClick" | "aria-current"> & {
  href: string;
  fade?: boolean;
}) {
  const props: ComponentProps<typeof PassageLink> = {
    ...rest,
    onClick: (e) => {
      forgetStudy();
      onClick?.(e);
    },
    onAuxClick: (e) => {
      if (e.button === 1) forgetStudy();
    },
  };
  // cancelled: still in the Study, so it stays the remembered view
  return fade ? <PassageLink {...props} onCancel={rememberStudy} /> : <Link {...props} />;
}
