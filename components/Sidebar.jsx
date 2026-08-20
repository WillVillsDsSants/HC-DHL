"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", roles: ["admin", "user", "viewer"] },
  { href: "/presenca", label: "Presença", roles: ["admin", "user", "viewer"] },
  { href: "/colaboradores", label: "Colaboradores", roles: ["admin", "user", "viewer"] },
  { href: "/usuarios", label: "Usuários", roles: ["admin"] },
  { href: "/logs", label: "Logs", roles: ["admin"] }
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = session?.user?.role || "viewer";

  return (
    <aside
      style={{
        width: 232,
        minHeight: "100vh",
        background: "var(--bg-surface-1)",
        borderRight: "1px solid var(--border-subtle)",
        display: "flex",
        flexDirection: "column",
        padding: "20px 14px",
        position: "sticky",
        top: 0
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 8px", marginBottom: 28 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: "var(--accent-400)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 800,
            fontSize: "0.8rem"
          }}
        >
          DP
        </div>
        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>Dinâmica Presença</div>
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
        {NAV_ITEMS.filter((i) => i.roles.includes(role)).map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                fontSize: "0.85rem",
                fontWeight: 500,
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                background: active ? "var(--bg-surface-3)" : "transparent"
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 14, marginTop: 14 }}>
        <div style={{ fontSize: "0.8rem", fontWeight: 500 }}>{session?.user?.name || session?.user?.email}</div>
        <div style={{ fontSize: "0.72rem", color: "var(--text-tertiary)", marginBottom: 10, textTransform: "capitalize" }}>
          {role}
        </div>
        <button className="btn" style={{ width: "100%" }} onClick={() => signOut({ callbackUrl: "/login" })}>
          Sair
        </button>
      </div>
    </aside>
  );
}
