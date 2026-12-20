import type { Metadata } from "next";
import "./admin.css";

/**
 * /admin shell (design/m7/ADMIN.md §2, §10): never indexed or cached by
 * search engines (proxy.ts also sends X-Robots-Tag and frame-ancestors).
 * Sits directly under the minimal root layout (fonts + globals only).
 */
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="admin">{children}</div>;
}
