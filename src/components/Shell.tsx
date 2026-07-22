"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./LogoutButton";

const NAV = [
  { href: "/", label: "Dashboard", icon: <rect x="3" y="3" width="7" height="7" /> },
  { href: "/calendar", label: "Calendar", icon: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></> },
  { href: "/calls", label: "Calls", icon: <path d="M13.8 16.6a1 1 0 0 0 1.2-.3l.4-.5a2 2 0 0 1 1.6-.8h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.5.4a1 1 0 0 0-.3 1.2 14 14 0 0 0 6.4 6.4z" /> },
  { href: "/team", label: "Team", icon: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></> },
  { href: "/analytics", label: "Analytics", icon: <><path d="M3 3v18h18" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></> },
];

const NO_SHELL_PATHS = ["/login", "/set-password"];

function breadcrumbFor(pathname: string) {
  if (pathname === "/") return "Dashboard";
  const top = NAV.find((n) => n.href !== "/" && pathname.startsWith(n.href));
  return top?.label ?? "Dashboard";
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  if (NO_SHELL_PATHS.some((p) => pathname.startsWith(p))) return <>{children}</>;

  return (
    <div className="app-shell">
      <aside className={`sidebar${collapsed ? " collapsed" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-mark">V</div>
          <div className="sidebar-label" style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 17, whiteSpace: "nowrap", overflow: "hidden" }}>Client Portal</div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Collapse sidebar"
            style={{ marginLeft: "auto", background: "transparent", border: "none", cursor: "pointer", color: "var(--color-text)", opacity: 0.6, padding: 4, flex: "none" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: collapsed ? "rotate(180deg)" : "none", transition: "transform .18s ease" }}>
              <path d="m11 17-5-5 5-5" /><path d="m18 17-5-5 5-5" />
            </svg>
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={`sidebar-link${active ? " active" : ""}`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{item.icon}</svg>
                <span className="sidebar-label" style={{ whiteSpace: "nowrap" }}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <LogoutButton />
        </div>
      </aside>

      <div className="main-scroll">
        <header className="topbar">
          <div className="topbar-crumb">{breadcrumbFor(pathname)}</div>
          <div style={{ flex: 1 }} />
        </header>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
