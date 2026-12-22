"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, BookOpen, Repeat, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { FlashcardPractice } from "@/components/FlashcardPractice";
import { isDueForRevision, shuffle } from "@/lib/srs";
import { formatNumber, t } from "@/lib/i18n";

function LearnContent() {
  const searchParams = useSearchParams();
  const topicIdParam = searchParams.get("topic");
  const modeParam = searchParams.get("mode"); // "daily" | "revision" | "weak" | "topic"

  const { state, topics, allItems, planDay, todayISO } = useApp();
  const lang = state.language;

  const [tab, setTab] = useState<"daily" | "revision" | "weak">(
    modeParam === "revision" ? "revision" : modeParam === "weak" ? "weak" : "daily"
  );

  const selectedTopic = useMemo(
    () => (topicIdParam ? topics.find((tp) => tp.id === topicIdParam) || null : null),
    [topicIdParam, topics]
  );

  const todayLog = state.dailyLogs[todayISO] || { newLearned: 0, reviewed: 0 };
  const remainingDailyNew = Math.max(0, state.goal.dailyTarget - todayLog.newLearned);

  // Daily new items: prioritize unlearned items balanced across topics (never repeat mastered)
  const dailyNewItems = useMemo(() => {
    const newOnes = allItems.filter((it) => {
      const p = state.progress[it.id];
      return !p || p.status === "new";
    });
    const limit = remainingDailyNew > 0 ? remainingDailyNew : state.goal.dailyTarget;
    return newOnes.slice(0, limit);
  }, [allItems, state.progress, remainingDailyNew, state.goal.dailyTarget]);

  // Overdue / scheduled revision items sorted by priority & lapse count
  const revisionItems = useMemo(() => {
    return allItems
      .filter((it) => isDueForRevision(state.progress[it.id]))
      .sort((a, b) => {
        const pa = state.progress[a.id];
        const pb = state.progress[b.id];
        const prioDiff = (pb?.priority || 0) - (pa?.priority || 0);
        if (prioDiff !== 0) return prioDiff;
        return (pb?.lapseCount || 0) - (pa?.lapseCount || 0);
      })
      .slice(0, 40);
  }, [allItems, state.progress]);

  // Weak items (repeatedly answered incorrectly)
  const weakItems = useMemo(() => {
    return allItems
      .filter((it) => {
        const p = state.progress[it.id];
        return p && (p.incorrectCount > 0 || p.status === "needs_revision");
      })
      .sort((a, b) => {
        const pa = state.progress[a.id];
        const pb = state.progress[b.id];
        return (pb?.incorrectCount || 0) - (pa?.incorrectCount || 0);
      })
      .slice(0, 40);
  }, [allItems, state.progress]);

  // Topic-specific practice items (unmastered first)
  const topicItems = useMemo(() => {
    if (!selectedTopic) return [];
    const items = allItems.filter((it) => it.topicId === selectedTopic.id);
    const unmastered = items.filter((it) => state.progress[it.id]?.status !== "mastered");
    const chosen = unmastered.length > 0 ? unmastered : items;
    return chosen.slice(0, Math.max(20, state.goal.dailyTarget));
  }, [selectedTopic, allItems, state.progress, state.goal.dailyTarget]);

  // Determine session items
  if (selectedTopic) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/topics"
            className="text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
          >
            ← {t(lang, "সব টপিকে ফিরে যান", "Back to all topics")}
          </Link>
        </div>
        <FlashcardPractice
          initialItems={topicItems}
          title={t(lang, selectedTopic.nameBn, selectedTopic.nameEn)}
          subtitle={t(
            lang,
            `${formatNumber(topicItems.length, lang)}টি আইটেম • স্বাধীন টপিক অনুশীলন`,
            `${topicItems.length} items • Independent topic practice`
          )}
        />
      </div>
    );
  }

  const activeItems =
    tab === "daily" ? dailyNewItems : tab === "revision" ? revisionItems : weakItems;

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t(lang, `আজকের পড়া • দিন ${formatNumber(planDay, lang)}`, `Daily Learning • Day ${planDay}`)}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t(
              lang,
              "সক্রিয় স্মরণ ও SM-2 স্পেসড রিপিটিশন পদ্ধতিতে অনুশীলন করুন",
              "Active recall powered by SM-2 spaced repetition"
            )}
          </p>
        </div>

        <div className="flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab("daily")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === "daily"
                ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t(lang, `নতুন (${formatNumber(dailyNewItems.length, lang)})`, `New (${dailyNewItems.length})`)}
          </button>
          <button
            type="button"
            onClick={() => setTab("revision")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === "revision"
                ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            {t(lang, `রিভিশন (${formatNumber(revisionItems.length, lang)})`, `Revision (${revisionItems.length})`)}
          </button>
          <button
            type="button"
            onClick={() => setTab("weak")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === "weak"
                ? "bg-amber-600 text-white dark:bg-amber-500 dark:text-slate-950"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {t(lang, `দুর্বল (${formatNumber(weakItems.length, lang)})`, `Weak (${weakItems.length})`)}
          </button>
        </div>
      </div>

      {activeItems.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <BookOpen className="mx-auto mb-3 h-10 w-10 text-teal-600 dark:text-teal-400" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {tab === "revision"
              ? t(lang, "কোনো বকেয়া রিভিশন নেই!", "No overdue revisions!")
              : tab === "weak"
              ? t(lang, "কোনো দুর্বল আইটেম নেই!", "No weak items yet!")
              : t(lang, "আজকের সব নতুন আইটেম শেষ!", "All new items completed!")}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t(lang, "এবার সম্মিলিত পরীক্ষা দিয়ে নিজেকে যাচাই করুন অথবা অন্য টপিক অনুশীলন করুন।", "Try a cumulative exam or practice a specific topic.")}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/exams"
              className="rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
            >
              {t(lang, "পরীক্ষা দিন", "Take an Exam")}
            </Link>
            <Link
              href="/topics"
              className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t(lang, "টপিক বেছে নিন", "Browse Topics")}
            </Link>
          </div>
        </div>
      ) : (
        <FlashcardPractice
          initialItems={tab === "revision" ? shuffle(activeItems) : activeItems}
          isNewSession={tab === "daily"}
          title={
            tab === "daily"
              ? t(lang, "আজকের নতুন আইটেম সেশন", "Today's New Learning Set")
              : tab === "revision"
              ? t(lang, "নির্ধারিত রিভিশন সেশন", "Scheduled Revision Session")
              : t(lang, "দুর্বল ও কঠিন আইটেম অনুশীলন", "Weak Items Intensive Practice")
          }
          subtitle={
            tab === "daily"
              ? t(
                  lang,
                  `দৈনিক লক্ষ্য: ${formatNumber(state.goal.dailyTarget, lang)}টি • ভুল উত্তরগুলো পুনরায় কিউতে ফিরে আসবে`,
                  `Daily target: ${state.goal.dailyTarget} • Missed items automatically re-enter the queue`
                )
              : t(
                  lang,
                  "উচ্চ অগ্রাধিকারের আইটেমগুলো আগে দেখানো হচ্ছে",
                  "Prioritizing high-priority and frequently missed items"
                )
          }
        />
      )}
    </div>
  );
}

export default function LearnPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading...</div>}>
        <LearnContent />
      </Suspense>
    </AppShell>
  );
}
