"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatNumber, t } from "@/lib/i18n";

export default function TopicsPage() {
  const { state, topics, allItems, restartTopicProgress } = useApp();
  const lang = state.language;

  const [subjectFilter, setSubjectFilter] = useState<"all" | "english" | "bengali">("all");
  const [confirmRestartId, setConfirmRestartId] = useState<string | null>(null);

  const cards = useMemo(() => {
    return topics
      .filter((tp) => subjectFilter === "all" || tp.subject === subjectFilter)
      .map((tp) => {
        const items = allItems.filter((i) => i.topicId === tp.id);
        const total = items.length;
        const learned = items.filter((i) => state.progress[i.id] && state.progress[i.id].status !== "new").length;
        const mastered = items.filter((i) => state.progress[i.id]?.status === "mastered").length;
        const needsRev = items.filter((i) => state.progress[i.id]?.status === "needs_revision").length;
        const remaining = total - learned;
        const pct = total > 0 ? Math.round((learned / total) * 100) : 0;
        return { topic: tp, total, learned, mastered, needsRev, remaining, pct };
      });
  }, [topics, allItems, state.progress, subjectFilter]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t(lang, "টপিক ব্যবস্থাপনা", "Topic Management")}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t(
                lang,
                "আপনার ৫৮টি স্টাডি ইমেজ থেকে স্বয়ংক্রিয়ভাবে আবিষ্কৃত সব বাংলা ও ইংরেজি টপিক",
                "All Bengali & English topics automatically discovered from your 58 study images"
              )}
            </p>
          </div>

          <div className="flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            {(["all", "english", "bengali"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setSubjectFilter(f)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  subjectFilter === f
                    ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {f === "all"
                  ? t(lang, "সব", "All")
                  : f === "english"
                  ? "English"
                  : "বাংলা"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ topic, total, learned, mastered, needsRev, remaining, pct }) => (
            <div
              key={topic.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: topic.color }}
                    />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {topic.subject === "english" ? "English" : "বাংলা"}
                    </span>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {formatNumber(pct, lang)}%
                  </span>
                </div>

                <h3 className="bengali-text mt-3 text-lg font-bold text-slate-900 dark:text-white">
                  {t(lang, topic.nameBn, topic.nameEn)}
                </h3>
                <p className="bengali-text mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t(lang, topic.descriptionBn, topic.descriptionEn)}
                </p>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: topic.color }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400">{t(lang, "মোট", "Total")}</span>
                    <div className="font-bold text-slate-900 dark:text-white">{formatNumber(total, lang)}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400">{t(lang, "শেখা হয়েছে", "Learned")}</span>
                    <div className="font-bold text-blue-700 dark:text-blue-400">{formatNumber(learned, lang)}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400">{t(lang, "আয়ত্ত", "Mastered")}</span>
                    <div className="font-bold text-emerald-700 dark:text-emerald-400">{formatNumber(mastered, lang)}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400">{t(lang, "বাকি", "Remaining")}</span>
                    <div className="font-bold text-slate-700 dark:text-slate-200">{formatNumber(remaining, lang)}</div>
                  </div>
                </div>
                {needsRev > 0 && (
                  <p className="mt-2 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    {t(lang, `${formatNumber(needsRev, lang)}টি রিভিশন দরকার`, `${needsRev} items need revision`)}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center gap-2">
                <Link
                  href={`/learn?topic=${topic.id}`}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {t(lang, "অনুশীলন করুন", "Practice")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmRestartId(topic.id)}
                  title={t(lang, "এই টপিক রিসেট করুন", "Restart topic")}
                  className="rounded-2xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Restart Topic Confirmation Modal */}
        {confirmRestartId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {t(lang, "টপিক রিসেট করবেন?", "Restart this topic?")}
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {t(
                  lang,
                  "শুধু এই টপিকের অগ্রগতি রিসেট হবে। বাকি সব টপিকের অগ্রগতি নিরাপদ থাকবে।",
                  "Only this topic's progress will be reset. All other topics remain untouched."
                )}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => setConfirmRestartId(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  {t(lang, "বাতিল", "Cancel")}
                </button>
                <button
                  onClick={() => {
                    restartTopicProgress(confirmRestartId);
                    setConfirmRestartId(null);
                  }}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  {t(lang, "রিসেট করুন", "Restart")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
