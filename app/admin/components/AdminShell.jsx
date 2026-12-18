"use client";

import { useEffect, useState } from "react";
import {
  Droplets,
  ExternalLink,
  Lock,
  Menu,
  Moon,
  Phone,
  Sun,
  Waves,
  X,
} from "lucide-react";

export default function AdminShell({
  navItems = [],
  activeTab,
  onSelectTab,
  siteSettings = {},
  firebaseStatus = "connecting",
  tdsValue = 78,
  onLock,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    try {
      setDarkMode(localStorage.getItem("pure_aqua_admin_dark_v1") === "1");
    } catch {
      // Ignore storage error
    }
  }, []);

  function toggleDarkMode() {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("pure_aqua_admin_dark_v1", next ? "1" : "0");
      } catch {
        // Ignore
      }
      return next;
    });
  }

  const activeItem = navItems.find((item) => item.key === activeTab) || navItems[0];
  const phoneDisplay = siteSettings.phone || "9798093596";

  const statusPill =
    firebaseStatus === "connected"
      ? { dot: "bg-emerald-500", text: "Firebase Connected", cls: "border-emerald-200 bg-emerald-50 text-emerald-800" }
      : firebaseStatus === "connecting"
      ? { dot: "bg-sky-500 animate-pulse", text: "Connecting...", cls: "border-sky-200 bg-sky-50 text-sky-800" }
      : { dot: "bg-amber-500", text: "Local Cache", cls: "border-amber-200 bg-amber-50 text-amber-800" };

  function handleNavClick(key) {
    onSelectTab(key);
    setMobileOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-900">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-1 pb-5 dark:border-slate-800">
          <a href="/" className="flex items-center gap-3 min-w-0">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-600 to-cyan-500 text-white shadow-sm shadow-sky-600/25">
              <Droplets className="size-5" />
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-sm font-black tracking-tight text-slate-900 dark:text-white">
                {siteSettings.brandTitle || "Pure Aqua"}
              </strong>
              <small className="block truncate text-[11px] font-semibold text-sky-700 dark:text-cyan-400">
                Admin Console
              </small>
            </span>
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Navigation */}
        <p className="mt-5 px-2.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
          Workspace
        </p>
        <nav className="mt-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === activeTab;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition-all duration-150 ${
                  isActive
                    ? "bg-gradient-to-r from-sky-950 to-sky-800 text-white shadow-sm shadow-sky-950/15"
                    : "text-slate-600 hover:bg-sky-50/80 hover:text-sky-950"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {Icon && (
                    <Icon
                      className={`size-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                        isActive ? "text-cyan-300" : "text-slate-400 group-hover:text-sky-700"
                      }`}
                    />
                  )}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      item.badgeTone === "alert"
                        ? isActive
                          ? "bg-rose-500 text-white"
                          : "bg-rose-100 text-rose-700"
                        : isActive
                        ? "bg-white/20 text-white"
                        : "bg-sky-100 text-sky-800"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Plant Status Card */}
      <div className="mt-6 space-y-3">
        <div className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-cyan-50/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-800">
              <Waves className="size-3.5 text-cyan-600" />
              Plant TDS
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-black text-sky-950 ring-1 ring-sky-200/70 tabular-nums">
              {tdsValue || 78} ppm
            </span>
          </div>
          <div className="mt-3 border-t border-sky-100 pt-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Service Line</p>
            <a
              href={`tel:+91${phoneDisplay}`}
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 hover:text-sky-700"
            >
              <Phone className="size-3.5 text-sky-600" />
              +91 {phoneDisplay}
            </a>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={darkMode ? "dark" : ""}>
    <div className="min-h-screen bg-slate-50/80 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Desktop Fixed Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
          {sidebarContent}
        </aside>

        {/* Main Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open menu"
                  className="grid size-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden"
                >
                  <Menu className="size-4" />
                </button>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-cyan-400">
                    {siteSettings.brandTitle || "Pure Aqua"} · {siteSettings.ownerName || "Jeeshan Ali"}
                  </p>
                  <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                    {activeItem?.label || "Overview"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  aria-label={darkMode ? "Switch to Light Mode" : "Switch to Night Hisab Mode"}
                  title={darkMode ? "Light Mode" : "Night Hisab Mode"}
                  className="grid size-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
                >
                  {darkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </button>

                <span
                  className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold sm:inline-flex ${statusPill.cls}`}
                >
                  <span className={`size-2 rounded-full ${statusPill.dot}`} />
                  {statusPill.text}
                </span>

                <a
                  href="/"
                  target="_blank"
                  rel="noreferrer"
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50/50 hover:text-sky-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:inline-flex"
                >
                  <ExternalLink className="size-3.5" />
                  Live Site
                </a>

                <button
                  type="button"
                  onClick={onLock}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-950 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-900 dark:bg-cyan-600 dark:hover:bg-cyan-500"
                >
                  <Lock className="size-3.5" />
                  <span className="hidden sm:inline">Lock Panel</span>
                </button>
              </div>
            </div>
          </header>

          {/* Content Container */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </div>
    </div>
  );
}
