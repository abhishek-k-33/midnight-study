"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { forgetStudy } from "@/lib/view-choice";

/**
 * A link to the simple page that also makes it the visitor's view again. The cookie
 * goes before the navigation starts. A middle click (new tab) is a choice too, but
 * fires `auxclick`, not `click`. "Open in new tab" from the right-click menu fires
 * nothing: the new tab still shows the simple page, but the cookie stays.
 */
export function SimpleViewLink({ onClick, ...rest }: Omit<ComponentProps<typeof Link>, "onAuxClick">) {
  return (
    <Link
      {...rest}
      onClick={(e) => {
        forgetStudy();
        onClick?.(e);
      }}
      onAuxClick={(e) => {
        if (e.button === 1) forgetStudy();
      }}
    />
  );
}
