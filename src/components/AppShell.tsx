"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Database,
  Globe,
  LayoutDashboard,
  Moon,
  PauseCircle,
  PlayCircle,
  Repeat,
  Settings,
  Sun,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { GoalSetupModal } from "./GoalSetupModal";
import { formatNumber, t } from "@/lib/i18n";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { hydrated, state, planDay, setLanguage, setTheme, togglePausePlan } = useApp();
  const [goalOpen, setGoalOpen] = useState(false);

  const lang = state.language;

  const navItems = [
    { href: "/", icon: LayoutDashboard, labelBn: "ড্যাশবোর্ড", labelEn: "Dashboard" },
    { href: "/learn", icon: Repeat, labelBn: "আজকের পড়া", labelEn: "Learn" },
    { href: "/exams", icon: ClipboardCheck, labelBn: "পরীক্ষা", labelEn: "Exams" },
    { href: "/topics", icon: BookOpen, labelBn: "টপিক", labelEn: "Topics" },
    { href: "/analytics", icon: BarChart3, labelBn: "বিশ্লেষণ", labelEn: "Analytics" },
    { href: "/library", icon: Database, labelBn: "ডাটাবেস", labelEn: "Library" },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--ink)]">
      {/* First-visit Goal Setup Modal */}
      {hydrated && !state.goal.isConfigured && (
        <GoalSetupModal open isFirstVisit />
      )}
      {goalOpen && (
        <GoalSetupModal open onClose={() => setGoalOpen(false)} />
      )}

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5 dark:border-slate-800/80">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-700 text-lg font-bold text-white shadow-sm dark:bg-teal-500 dark:text-slate-950">
            শ
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              ShobdoJaal
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t(lang, "শব্দজাল • বিসিএস প্রস্তুতি", "BCS Memory Trainer")}
            </div>
          </div>
        </div>

        {/* Plan Day Pill */}
        <div className="px-4 pt-4">
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/70">
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-100">
                {t(lang, `দিন ${formatNumber(planDay, lang)}`, `Day ${planDay}`)} /{" "}
                {formatNumber(state.goal.totalDays, lang)}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                {state.goal.isPaused
                  ? t(lang, "বিরতিতে আছে", "Paused")
                  : t(
                      lang,
                      `লক্ষ্য: ${formatNumber(state.goal.dailyTarget, lang)}/দিন`,
                      `Target: ${state.goal.dailyTarget}/day`
                    )}
              </div>
            </div>
            <button
              onClick={togglePausePlan}
              title={state.goal.isPaused ? "Resume" : "Pause"}
              className="rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              {state.goal.isPaused ? (
                <PlayCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <PauseCircle className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{t(lang, item.labelBn, item.labelEn)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-100 p-4 dark:border-slate-800/80">
          <button
            onClick={() => setGoalOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <Settings className="h-4 w-4" />
            <span>{t(lang, "লক্ষ্য ও সময়সূচি", "Goal & Schedule")}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLanguage(lang === "bn" ? "en" : "bn")}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang === "bn" ? "EN" : "বাংলা"}</span>
            </button>
            <button
              onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
              aria-label="Toggle theme"
              className="flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {state.theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-sm font-bold text-white dark:bg-teal-500 dark:text-slate-950">
            শ
          </div>
          <div>
            <div className="text-sm font-bold leading-tight text-slate-900 dark:text-white">
              ShobdoJaal
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {t(lang, `দিন ${formatNumber(planDay, lang)}`, `Day ${planDay}`)}
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setGoalOpen(true)}
            className="rounded-xl border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300"
            aria-label="Goal settings"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            onClick={() => setLanguage(lang === "bn" ? "en" : "bn")}
            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            {lang === "bn" ? "EN" : "বাং"}
          </button>
          <button
            onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
            className="rounded-xl border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300"
            aria-label="Toggle theme"
          >
            {state.theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-h-screen pb-24 lg:pl-64 lg:pb-10">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {hydrated ? (
            children
          ) : (
            <div className="flex h-[60vh] items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
            </div>
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        <div className="grid grid-cols-6 px-1 pt-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition ${
                  active
                    ? "text-teal-700 dark:text-teal-300"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.3]" : ""}`} />
                <span className="truncate">{t(lang, item.labelBn, item.labelEn)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
