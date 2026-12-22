"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useMotion } from "@/components/motion/MotionProvider";
import { askTrip, NAV_EVENT } from "@/lib/room/trip";
import { settle } from "@/lib/room/world";
import { afterPush } from "./HashLink";

/**
 * The logo's link to the top of the Study. In the camera room it goes there like
 * a header link (HashLink): a trip from far away, else the 1.2s glide, and only
 * once the router has pushed the entry, so Back returns to the exact old scroll.
 * The focus stays on the logo, as it does with the plain link.
 *
 * On phones and with reduced motion it jumps to the top. From another page, and
 * for modified clicks, it is a normal link.
 */
export function StudyLogoLink({ onClick, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "scroll">) {
  const { mode, lenis } = useMotion();
  const camera = mode === "camera";

  function handle(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (location.pathname !== "/study") return;
    if (!camera) {
      // already on this very address: no navigation, so the router does not scroll
      if (!location.hash && !location.search) window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    window.dispatchEvent(new Event(NAV_EVENT));
    afterPush(
      () => location.pathname === "/study" && !location.hash && !location.search,
      () => {
        if (askTrip({ id: "top", y: 0, focus: false })) return;
        if (lenis) lenis.scrollTo(0, { duration: 1.2, easing: settle });
        else window.scrollTo({ top: 0 });
      },
    );
  }
  return <Link href="/study" scroll={camera ? false : undefined} onClick={handle} {...rest} />;
}
