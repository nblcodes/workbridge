"use client";

import { usePathname } from "next/navigation";

export function SiteChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hideChrome =
    pathname === "/" ||
    pathname === "/about" ||
    pathname === "/trust-safety" ||
    pathname === "/how" ||
    pathname === "/partner-grade" ||
    pathname === "/pricing" ||
    pathname === "/login" ||
    pathname === "/signup";
  const pageClass = pathname === "/projects" ? "wk-root project-search" : "wk-root app-page";

  return (
    <>
      {hideChrome ? null : header}
      {hideChrome ? children : <div className={pageClass}>{children}</div>}
      {hideChrome ? null : footer}
    </>
  );
}
