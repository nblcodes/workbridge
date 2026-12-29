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
    pathname === "/enterprise" ||
    pathname === "/solution" ||
    pathname === "/store" ||
    pathname.startsWith("/store/") ||
    pathname === "/customer-support" ||
    pathname.startsWith("/customer-support/") ||
    pathname === "/login" ||
    pathname === "/signup";
  const pageClass =
    pathname === "/projects"
      ? "wk-root project-search"
      : pathname === "/partners"
        ? "wk-root partners-list"
        : "wk-root app-page";

  return (
    <>
      {hideChrome ? null : header}
      {hideChrome ? children : <div className={pageClass}>{children}</div>}
      {hideChrome ? null : footer}
    </>
  );
}
