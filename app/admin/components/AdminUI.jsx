"use client";

export function PageHeader({ icon: Icon, badge, title, description, actions }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-sky-200/70 bg-gradient-to-br from-sky-950 via-sky-900 to-cyan-800 p-5 text-white shadow-sm sm:p-6">
      <div className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-cyan-400/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 left-1/3 size-36 rounded-full bg-sky-400/10 blur-2xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {badge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-100 backdrop-blur-xs">
              {Icon && <Icon className="size-3.5 text-cyan-300" />}
              {badge}
            </span>
          )}
          <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
            {title}
          </h1>
          {description && (
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-sky-100/90 sm:text-sm">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

const TONE_MAP = {
  blue: {
    card: "border-sky-100 bg-white hover:border-sky-200 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-sky-700",
    iconWrap: "bg-sky-50 text-sky-700 ring-1 ring-sky-100 dark:bg-sky-950 dark:text-cyan-300 dark:ring-sky-800",
    value: "text-slate-900 dark:text-white",
  },
  emerald: {
    card: "border-emerald-100 bg-white hover:border-emerald-200 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-emerald-700",
    iconWrap: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800",
    value: "text-emerald-700 dark:text-emerald-400",
  },
  rose: {
    card: "border-rose-200/80 bg-white hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-rose-700",
    iconWrap: "bg-rose-50 text-rose-600 ring-1 ring-rose-100 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800",
    value: "text-rose-700 dark:text-rose-400",
  },
  amber: {
    card: "border-amber-200/80 bg-white hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-amber-700",
    iconWrap: "bg-amber-50 text-amber-700 ring-1 ring-amber-100 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800",
    value: "text-amber-700 dark:text-amber-400",
  },
  slate: {
    card: "border-slate-200/90 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-slate-700",
    iconWrap: "bg-slate-100 text-slate-700 ring-1 ring-slate-200/60 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    value: "text-slate-900 dark:text-white",
  },
};

export function AdminSkeletonLoader() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading dashboard">
      <div className="h-28 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl border border-slate-200/60 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/90">
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-4 h-7 w-32 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-3 h-2.5 w-20 rounded bg-slate-100 dark:bg-slate-800/60" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 rounded-2xl bg-white dark:bg-slate-900/90" />
        <div className="h-64 rounded-2xl bg-white dark:bg-slate-900/90" />
      </div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = "blue", alert = false }) {
  const styles = TONE_MAP[tone] || TONE_MAP.blue;
  return (
    <article
      className={`group rounded-2xl border p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        alert ? "border-rose-300 bg-rose-50/40" : styles.card
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className={`mt-2 text-2xl font-black tracking-tight tabular-nums sm:text-3xl ${alert ? "text-rose-700" : styles.value}`}>
            {value}
          </p>
        </div>
        {Icon && (
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${styles.iconWrap}`}>
            <Icon className="size-5" />
          </span>
        )}
      </div>
      {hint && <p className="mt-2.5 text-xs font-medium text-slate-500">{hint}</p>}
    </article>
  );
}

export function SectionCard({ title, subtitle, icon: Icon, action, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-slate-900/90 ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            {Icon && (
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-cyan-300">
                <Icon className="size-4" />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="truncate text-base font-extrabold text-slate-900 dark:text-white">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}
