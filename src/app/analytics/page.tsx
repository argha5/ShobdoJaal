"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BarChart3, CheckCircle2, Target, XCircle } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatNumber, t } from "@/lib/i18n";

export default function AnalyticsPage() {
  const { state, topics, allItems, todayISO } = useApp();
  const lang = state.language;

  const totals = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    for (const p of Object.values(state.progress)) {
      correct += p.correctCount || 0;
      incorrect += p.incorrectCount || 0;
    }
    const total = correct + incorrect;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correct, incorrect, total, accuracy };
  }, [state.progress]);

  const todayLog = state.dailyLogs[todayISO] || { correct: 0, incorrect: 0 };
  const todayTotal = todayLog.correct + todayLog.incorrect;
  const todayAccuracy = todayTotal > 0 ? Math.round((todayLog.correct / todayTotal) * 100) : 0;

  const weakItems = useMemo(() => {
    return allItems
      .map((item) => ({ item, progress: state.progress[item.id] }))
      .filter(({ progress }) => progress && (progress.incorrectCount > 0 || progress.lapseCount > 0))
      .sort((a, b) => (b.progress?.incorrectCount || 0) - (a.progress?.incorrectCount || 0))
      .slice(0, 25);
  }, [allItems, state.progress]);

  const topicPerfData = useMemo(() => {
    return topics.map((tp) => {
      const items = allItems.filter((i) => i.topicId === tp.id);
      let c = 0;
      let inc = 0;
      let mastered = 0;
      for (const it of items) {
        const p = state.progress[it.id];
        if (p) {
          c += p.correctCount;
          inc += p.incorrectCount;
          if (p.status === "mastered") mastered++;
        }
      }
      const acc = c + inc > 0 ? Math.round((c / (c + inc)) * 100) : 0;
      return {
        name: tp.nameEn.split(" ")[0],
        accuracy: acc,
        mastered,
      };
    });
  }, [topics, allItems, state.progress]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t(lang, "পারফরম্যান্স ও বিশ্লেষণ", "Performance & Analytics")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t(
              lang,
              "দৈনিক নির্ভুলতা, কঠিন শব্দ এবং টপিকভিত্তিক অগ্রগতি বিশ্লেষণ",
              "Track accuracy, difficult words, and topic-wise mastery over time"
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{t(lang, "সামগ্রিক নির্ভুলতা", "Overall Accuracy")}</span>
              <Target className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {formatNumber(totals.accuracy, lang)}%
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{t(lang, "আজকের নির্ভুলতা", "Daily Accuracy")}</span>
              <BarChart3 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {formatNumber(todayAccuracy, lang)}%
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{t(lang, "মোট সঠিক উত্তর", "Correct Answers")}</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-2 text-3xl font-bold text-emerald-700 dark:text-emerald-400">
              {formatNumber(totals.correct, lang)}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{t(lang, "মোট ভুল উত্তর", "Incorrect Answers")}</span>
              <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="mt-2 text-3xl font-bold text-rose-700 dark:text-rose-400">
              {formatNumber(totals.incorrect, lang)}
            </div>
          </div>
        </div>

        {/* Topic-wise Accuracy Chart */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
            {t(lang, "টপিকভিত্তিক নির্ভুলতা (%)", "Topic-wise Accuracy (%)")}
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicPerfData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-15" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                />
                <Bar dataKey="accuracy" name={t(lang, "নির্ভুলতা %", "Accuracy %")} fill="#0f766e" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dedicated Weak Items Section */}
        <div className="rounded-3xl border border-amber-200 bg-white p-6 shadow-xs dark:border-amber-900/50 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {t(lang, "দুর্বল ও বারবার ভুলে যাওয়া আইটেম", "Weak & Frequently Forgotten Items")}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t(
                    lang,
                    "যেগুলো আপনি বারবার ভুল করছেন সেগুলো স্বয়ংক্রিয়ভাবে এখানে জমা হয়",
                    "Automatically collected for priority revision"
                  )}
                </p>
              </div>
            </div>
            {weakItems.length > 0 && (
              <Link
                href="/learn?mode=weak"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                {t(lang, "দুর্বল আইটেম অনুশীলন", "Practice Weak Items")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {weakItems.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(lang, "এখনো কোনো দুর্বল আইটেম শনাক্ত হয়নি। অনুশীলন শুরু করুন!", "No weak items detected yet. Start practicing!")}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {weakItems.map(({ item, progress }) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <div className="bengali-text font-semibold text-slate-900 dark:text-white">
                      {item.term}
                    </div>
                    <div className="bengali-text text-xs text-slate-500 dark:text-slate-400">
                      {item.bengaliMeaning || item.englishMeaning}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                      {t(lang, `ভুল: ${formatNumber(progress?.incorrectCount || 0, lang)}`, `Wrong: ${progress?.incorrectCount || 0}`)}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {t(lang, `সঠিক: ${formatNumber(progress?.correctCount || 0, lang)}`, `Right: ${progress?.correctCount || 0}`)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
