"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Layers,
  Repeat,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import {
  getScheduleForDay,
  getStatusCounts,
  getStreakDays,
  isDueForRevision,
} from "@/lib/srs";
import { formatNumber, STATUS_LABELS, t } from "@/lib/i18n";

export default function DashboardPage() {
  const { state, topics, datasetMetadata, allItems, planDay, todayISO } = useApp();
  const lang = state.language;

  const statusCounts = useMemo(
    () => getStatusCounts(allItems, state.progress),
    [allItems, state.progress]
  );

  const totalItems = allItems.length;
  const completedItems = totalItems - statusCounts.new;
  const overallPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const dueRevisions = useMemo(
    () => allItems.filter((it) => isDueForRevision(state.progress[it.id])).length,
    [allItems, state.progress]
  );

  const todayLog = state.dailyLogs[todayISO] || {
    date: todayISO,
    newLearned: 0,
    reviewed: 0,
    correct: 0,
    incorrect: 0,
    examsCompleted: 0,
  };

  const streak = useMemo(() => getStreakDays(state.dailyLogs), [state.dailyLogs]);
  const remainingDays = Math.max(0, state.goal.totalDays - planDay + 1);
  const scheduleToday = useMemo(() => getScheduleForDay(planDay), [planDay]);

  const dailyPct =
    state.goal.dailyTarget > 0
      ? Math.min(100, Math.round((todayLog.newLearned / state.goal.dailyTarget) * 100))
      : 0;

  // Build last 10 days chart data
  const chartData = useMemo(() => {
    const data: { day: string; newLearned: number; reviewed: number }[] = [];
    const today = new Date();
    for (let i = 9; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const log = state.dailyLogs[key];
      data.push({
        day: `${d.getMonth() + 1}/${d.getDate()}`,
        newLearned: log?.newLearned || 0,
        reviewed: log?.reviewed || 0,
      });
    }
    return data;
  }, [state.dailyLogs]);

  const topicSummaries = useMemo(() => {
    return topics.map((tp) => {
      const items = allItems.filter((i) => i.topicId === tp.id);
      const learned = items.filter((i) => state.progress[i.id] && state.progress[i.id].status !== "new").length;
      const mastered = items.filter((i) => state.progress[i.id]?.status === "mastered").length;
      const pct = items.length > 0 ? Math.round((learned / items.length) * 100) : 0;
      return { topic: tp, total: items.length, learned, mastered, pct };
    });
  }, [topics, allItems, state.progress]);

  const statCards = [
    {
      label: t(lang, "মোট আইটেম", "Total Items"),
      value: formatNumber(totalItems, lang),
      sub: t(lang, `${formatNumber(datasetMetadata.processedImages, lang)}টি ছবি থেকে সংগৃহীত`, `From ${datasetMetadata.processedImages} source images`),
      icon: Layers,
      accent: "text-slate-700 bg-slate-100 dark:text-slate-200 dark:bg-slate-800",
    },
    {
      label: t(lang, "শেখা সম্পন্ন", "Completed"),
      value: formatNumber(completedItems, lang),
      sub: t(lang, `${formatNumber(overallPct, lang)}% সম্পূর্ণ`, `${overallPct}% overall`),
      icon: CheckCircle2,
      accent: "text-blue-700 bg-blue-50 dark:text-blue-300 dark:bg-blue-950/60",
    },
    {
      label: t(lang, "আয়ত্ত হয়েছে", "Mastered"),
      value: formatNumber(statusCounts.mastered, lang),
      sub: t(lang, `প্রায় আয়ত্তে: ${formatNumber(statusCounts.almost_mastered, lang)}`, `Almost: ${statusCounts.almost_mastered}`),
      icon: Award,
      accent: "text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/60",
    },
    {
      label: t(lang, "রিভিশন দরকার", "Needs Revision"),
      value: formatNumber(dueRevisions, lang),
      sub: t(lang, `কঠিন: ${formatNumber(statusCounts.needs_revision, lang)}`, `Hard: ${statusCounts.needs_revision}`),
      icon: AlertTriangle,
      accent: "text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/60",
    },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Greeting & Plan Summary */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-teal-700 dark:text-teal-400">
              {t(lang, `বিসিএস স্মার্ট মেমোরি ট্রেইনার • দিন ${formatNumber(planDay, lang)}`, `Smart BCS Memory Trainer • Day ${planDay}`)}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t(lang, "আজকের প্রস্তুতির সারসংক্ষেপ", "Your Study Dashboard")}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
              <Flame className="h-4 w-4 text-orange-500" />
              <span>
                {formatNumber(streak, lang)} {t(lang, "দিন স্ট্রিক", "day streak")}
              </span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
              <CalendarDays className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>
                {formatNumber(remainingDays, lang)} {t(lang, "দিন বাকি", "days left")}
              </span>
            </div>
          </div>
        </div>

        {/* Today's Action Banner */}
        <div className="rounded-3xl border border-teal-200/80 bg-white p-6 shadow-xs dark:border-teal-900/60 dark:bg-slate-900 sm:p-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                <Target className="h-3.5 w-3.5" />
                {scheduleToday.activity === "weekly_test"
                  ? t(lang, "সাপ্তাহিক রিভিশন পরীক্ষা দিবস", "Weekly Revision Exam Day")
                  : scheduleToday.activity === "two_day_test"
                  ? t(lang, "২ দিনের সম্মিলিত পরীক্ষা দিবস", "Two-Day Cumulative Test Day")
                  : t(lang, `দৈনিক শেখার সেট #${formatNumber(scheduleToday.setNumber || 1, lang)}`, `Daily Learning Set #${scheduleToday.setNumber || 1}`)}
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {scheduleToday.activity === "learn"
                  ? t(
                      lang,
                      `আজ ${formatNumber(state.goal.dailyTarget, lang)}টি নতুন আইটেম ও নির্ধারিত রিভিশন সম্পন্ন করুন`,
                      `Complete ${state.goal.dailyTarget} new items & scheduled revisions today`
                    )
                  : scheduleToday.activity === "two_day_test"
                  ? t(
                      lang,
                      "আগের ২ দিনের পড়া একসাথে যাচাই করে নিন",
                      "Test your combined recall from the previous 2 study days"
                    )
                  : t(
                      lang,
                      "এই সপ্তাহের সব পড়া ও কঠিন শব্দগুলোর রিভিশন পরীক্ষা দিন",
                      "Take your weekly cumulative revision test"
                    )}
              </h2>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {t(lang, "আজ নতুন শেখা:", "Today new:")}{" "}
                  <strong className="text-slate-800 dark:text-slate-100">
                    {formatNumber(todayLog.newLearned, lang)} / {formatNumber(state.goal.dailyTarget, lang)}
                  </strong>
                </span>
                <span>
                  {t(lang, "আজ রিভিশন:", "Today reviewed:")}{" "}
                  <strong className="text-slate-800 dark:text-slate-100">
                    {formatNumber(todayLog.reviewed, lang)}
                  </strong>
                </span>
                <span>
                  {t(lang, "জমে থাকা রিভিশন:", "Due revisions:")}{" "}
                  <strong className="text-amber-600 dark:text-amber-400">
                    {formatNumber(dueRevisions, lang)}
                  </strong>
                </span>
              </div>
              <div className="pt-1">
                <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-500 dark:bg-teal-400"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/learn"
                className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <Repeat className="h-4 w-4" />
                {t(lang, "শেখা শুরু করুন", "Start Learning")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/exams"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <ClipboardCheck className="h-4 w-4" />
                {t(lang, "সম্মিলিত পরীক্ষা", "Cumulative Exam")}
              </Link>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {statCards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {c.label}
                  </span>
                  <div className={`rounded-xl p-2 ${c.accent}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                  {c.value}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {c.sub}
                </div>
              </div>
            );
          })}
        </div>

        {/* Daily Progress Chart & Status Breakdown */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4.5 w-4.5 text-teal-600 dark:text-teal-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t(lang, "দৈনিক অগ্রগতির গ্রাফ (শেষ ১০ দিন)", "Daily Learning Progress (Last 10 Days)")}
                </h3>
              </div>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="newGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-15" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="newLearned"
                    name={t(lang, "নতুন শেখা", "New Learned")}
                    stroke="#0f766e"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#newGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="reviewed"
                    name={t(lang, "রিভিশন", "Reviewed")}
                    stroke="#2563eb"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#revGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
              {t(lang, "শেখার অবস্থার বিভাজন", "Memory Status Breakdown")}
            </h3>
            <div className="space-y-3.5">
              {(["new", "learning", "needs_revision", "almost_mastered", "mastered"] as const).map(
                (st) => {
                  const count = statusCounts[st];
                  const pct = totalItems > 0 ? Math.round((count / totalItems) * 100) : 0;
                  const meta = STATUS_LABELS[st];
                  return (
                    <div key={st} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-medium ${meta.colorClass}`}>
                          {t(lang, meta.bn, meta.en)}
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {formatNumber(count, lang)} ({formatNumber(pct, lang)}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            st === "mastered"
                              ? "bg-emerald-500"
                              : st === "almost_mastered"
                              ? "bg-indigo-500"
                              : st === "needs_revision"
                              ? "bg-amber-500"
                              : st === "learning"
                              ? "bg-blue-500"
                              : "bg-slate-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
            {datasetMetadata.unclearCount > 0 && (
              <Link
                href="/library?filter=unclear"
                className="mt-5 flex items-center justify-between rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <span>
                  {t(
                    lang,
                    `${formatNumber(datasetMetadata.unclearCount, lang)}টি অস্পষ্ট এন্ট্রি যাচাই করুন`,
                    `${datasetMetadata.unclearCount} unclear items need review`
                  )}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Discovered Topics Overview */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5 text-teal-600 dark:text-teal-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t(lang, "আবিষ্কৃত টপিকসমূহ", "Discovered Study Topics")}
              </h3>
            </div>
            <Link
              href="/topics"
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              {t(lang, "সব টপিক দেখুন →", "View all topics →")}
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topicSummaries.map(({ topic, total, learned, mastered, pct }) => (
              <Link
                key={topic.id}
                href={`/learn?topic=${topic.id}`}
                className="group rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 transition hover:border-teal-300 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-teal-700 dark:hover:bg-slate-800/80"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {topic.subject === "english" ? "English" : "বাংলা"}
                    </span>
                    <div className="mt-0.5 text-sm font-bold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                      {t(lang, topic.nameBn, topic.nameEn)}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {formatNumber(pct, lang)}%
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: topic.color }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    {formatNumber(learned, lang)} / {formatNumber(total, lang)}{" "}
                    {t(lang, "শেখা হয়েছে", "learned")}
                  </span>
                  <span>
                    {t(lang, "আয়ত্ত:", "Mastered:")} {formatNumber(mastered, lang)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
