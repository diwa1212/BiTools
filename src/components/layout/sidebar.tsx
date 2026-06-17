"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BadgeIndianRupee,
  Boxes,
  Compass,
  Factory,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Table2,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import { usePersona } from "@/app/providers";
import { personaCanSee } from "@/lib/personas";
import type { ModuleId } from "@/semantics/types";

const NAV: { href: string; label: string; icon: typeof Factory; module?: ModuleId }[] = [
  { href: "/", label: "Plant Pulse", icon: LayoutDashboard },
  { href: "/sales", label: "Sales", icon: TrendingUp, module: "sales" },
  { href: "/finance", label: "Finance", icon: BadgeIndianRupee, module: "finance" },
  { href: "/scm", label: "SCM", icon: Boxes, module: "scm" },
  { href: "/production", label: "Production", icon: Factory, module: "production" },
  { href: "/quality", label: "Quality", icon: ShieldCheck, module: "quality" },
  { href: "/hr", label: "HR", icon: Users, module: "hr" },
  { href: "/tickets", label: "Ticketing", icon: Ticket, module: "tickets" },
];

/** Each module page is the shared Overview / Explorer / Records template (iron rule 3). */
const SUBTABS: { id: string; label: string; icon: typeof Compass }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "explorer", label: "Explorer", icon: Compass },
  { id: "records", label: "Records", icon: Table2 },
];

const STORAGE_KEY = "elitia-sidebar-collapsed";

export function Sidebar() {
  const pathname = usePathname();
  const sp = useSearchParams();
  const persona = usePersona();
  const items = NAV.filter((i) => !i.module || personaCanSee(persona, i.module));

  const [collapsed, setCollapsed] = useState(false);
  // Restore the user's last choice without causing a hydration mismatch.
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      /* storage blocked — default expanded */
    }
  }, []);
  const toggle = () => {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const activeTab = SUBTABS.some((t) => t.id === sp.get("tab")) ? sp.get("tab") : "overview";

  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)] transition-[width] duration-200 ${
        collapsed ? "w-[64px]" : "w-[240px]"
      }`}
    >
      <div className="flex items-center gap-2.5 border-b border-[var(--sidebar-border)] px-3 py-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Elitia" className="h-8 w-8 shrink-0 rounded-[6px]" />
        {!collapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-body font-semibold text-[var(--sidebar-fg-strong)]">Elitia BI</p>
            <p className="truncate text-caption text-[var(--sidebar-muted)]">Integrated Steel Plant</p>
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="shrink-0 rounded-[6px] p-1.5 text-[var(--sidebar-muted)] transition-colors duration-100 hover:bg-[var(--sidebar-bg-2)] hover:text-[var(--sidebar-fg-strong)]"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" /> : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      {!collapsed && (
        <p className="px-4 pb-1 pt-3.5 text-caption font-bold uppercase tracking-[0.1em] text-[var(--sidebar-muted)]">
          Modules
        </p>
      )}
      <nav className={`flex-1 space-y-px px-1.5 ${collapsed ? "overflow-visible pt-3" : "overflow-y-auto"}`} aria-label="Modules">
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          const hasTabs = Boolean(item.module);
          return (
            <div key={item.href} className="group/nav relative">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-2.5 rounded-[6px] px-3 py-[7px] text-body transition-colors duration-100 ${
                  collapsed ? "justify-center" : ""
                } ${
                  active
                    ? "bg-[var(--sidebar-active-bg)] font-semibold text-[var(--sidebar-active-fg)]"
                    : "text-[var(--sidebar-fg)] hover:bg-[var(--sidebar-bg-2)] hover:text-[var(--sidebar-fg-strong)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>

              {/* Sub-divisions for the active module's tabs */}
              {!collapsed && active && hasTabs && (
                <div className="mb-1 ml-[22px] mt-px space-y-px border-l border-[var(--sidebar-border)] pl-2" role="group" aria-label={`${item.label} sections`}>
                  {SUBTABS.map((t) => {
                    const subActive = activeTab === t.id;
                    return (
                      <Link
                        key={t.id}
                        href={`${item.href}?tab=${t.id}`}
                        aria-current={subActive ? "page" : undefined}
                        className={`flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-ui transition-colors duration-100 ${
                          subActive
                            ? "font-medium text-[var(--sidebar-active-fg)]"
                            : "text-[var(--sidebar-muted)] hover:text-[var(--sidebar-fg-strong)]"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${subActive ? "bg-[var(--sidebar-active-fg)]" : "bg-[var(--sidebar-border)]"}`} aria-hidden="true" />
                        {t.label}
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Collapsed-rail hover flyout: a floating preview of the module and
                  its sections — gives the collapsed bar depth and keeps nav usable. */}
              {collapsed && (
                <div className="absolute left-full top-0 z-50 hidden pl-2 group-hover/nav:block">
                  <div className="min-w-[180px] rounded-[10px] border border-[var(--sidebar-border)] bg-[var(--sidebar-bg-2)] p-1.5 shadow-[var(--shadow-modal)]">
                    <Link
                      href={item.href}
                      className="block rounded-[6px] px-2.5 py-1.5 text-ui font-semibold text-[var(--sidebar-fg-strong)] hover:bg-[var(--sidebar-active-bg)] hover:text-[var(--sidebar-active-fg)]"
                    >
                      {item.label}
                    </Link>
                    {hasTabs && (
                      <div className="mt-0.5 space-y-px border-t border-[var(--sidebar-border)] pt-1">
                        {SUBTABS.map((t) => (
                          <Link
                            key={t.id}
                            href={`${item.href}?tab=${t.id}`}
                            className="flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-ui text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-active-bg)] hover:text-[var(--sidebar-active-fg)]"
                          >
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sidebar-border)]" aria-hidden="true" />
                            {t.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="border-t border-[var(--sidebar-border)] px-4 py-3">
          <p className="text-caption leading-relaxed text-[var(--sidebar-muted)]">Data current to 10 Jun &rsquo;26</p>
        </div>
      )}
    </aside>
  );
}
