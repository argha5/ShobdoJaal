"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, BookOpen, CheckCircle2, ClipboardCheck, Repeat, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { FlashcardPractice } from "@/components/FlashcardPractice";
import { getActiveTopicForUser, isDueForRevision, shuffle } from "@/lib/srs";
import { formatNumber, t } from "@/lib/i18n";

function LearnContent() {
  const searchParams = useSearchParams();
  const topicIdParam = searchParams.get("topic");
  const modeParam = searchParams.get("mode"); // "daily" | "revision" | "weak"

  const { state, topics, allItems, planDay, todayISO, setGoal } = useApp();
  const lang = state.language;

  const [tab, setTab] = useState<"daily" | "revision" | "weak">(
    modeParam === "revision" ? "revision" : modeParam === "weak" ? "weak" : "daily"
  );
  const [extraBatchUnlocked, setExtraBatchUnlocked] = useState(false);

  const activeTopic = useMemo(() => {
    if (topicIdParam) {
      return topics.find((tp) => tp.id === topicIdParam) || null;
    }
    return getActiveTopicForUser(topics, allItems, state.progress, state.goal.activeTopicId);
  }, [topicIdParam, topics, allItems, state.progress, state.goal.activeTopicId]);

  const todayLog = state.dailyLogs[todayISO] || {
    newLearned: 0,
    reviewed: 0,
    studiedItemIds: [],
  };
  const studiedTodayCount = todayLog.studiedItemIds?.length || todayLog.newLearned;
  const remainingDailyNew = Math.max(0, state.goal.dailyTarget - todayLog.newLearned);

  // All items for the current active topic ONLY (topic-by-topic flow)
  const topicStats = useMemo(() => {
    if (!activeTopic) return { total: 0, learned: 0, unlearned: [] as typeof allItems };
    const items = allItems.filter((it) => it.topicId === activeTopic.id);
    const unlearned = items.filter((it) => {
      const p = state.progress[it.id];
      return !p || p.status === "new";
    });
    return {
      total: items.length,
      learned: items.length - unlearned.length,
      unlearned,
    };
  }, [activeTopic, allItems, state.progress]);

  // Today's batch comes exclusively from activeTopic up to dailyTarget
  const dailyNewItems = useMemo(() => {
    if (!activeTopic) return [];
    if (remainingDailyNew === 0 && !extraBatchUnlocked && !topicIdParam) {
      return [];
    }
    const limit = remainingDailyNew > 0 ? remainingDailyNew : state.goal.dailyTarget;
    return topicStats.unlearned.slice(0, limit);
  }, [activeTopic, topicStats.unlearned, remainingDailyNew, state.goal.dailyTarget, extraBatchUnlocked, topicIdParam]);

  // Overdue / scheduled revision items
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

  // Weak items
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
              `একটি টপিক থেকে ${formatNumber(state.goal.dailyTarget, lang)}টি আইটেম পড়ুন এবং আজই পরীক্ষা দিন`,
              `Study ${state.goal.dailyTarget} items from one topic, then take today's exam`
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
            {t(lang, `আজকের সেট (${formatNumber(dailyNewItems.length, lang)})`, `Today's Set (${dailyNewItems.length})`)}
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

      {/* Active Topic Bar (for Daily Tab) */}
      {tab === "daily" && activeTopic && (
        <div className="flex flex-col justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full"
              style={{ backgroundColor: activeTopic.color }}
            />
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t(lang, "বর্তমান টপিক", "Current Topic")} •{" "}
                {formatNumber(topicStats.learned, lang)} / {formatNumber(topicStats.total, lang)}{" "}
                {t(lang, "সম্পন্ন", "completed")}
              </div>
              <div className="bengali-text text-base font-bold text-slate-900 dark:text-white">
                {t(lang, activeTopic.nameBn, activeTopic.nameEn)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!topicIdParam && (
              <select
                value={activeTopic.id}
                onChange={(e) => {
                  setGoal({ activeTopicId: e.target.value });
                  setExtraBatchUnlocked(false);
                }}
                aria-label={t(lang, "টপিক পরিবর্তন করুন", "Switch Topic")}
                className="bengali-text rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {topics.map((tp) => {
                  const totalInTp = allItems.filter((i) => i.topicId === tp.id).length;
                  const doneInTp = allItems.filter(
                    (i) => i.topicId === tp.id && state.progress[i.id] && state.progress[i.id].status !== "new"
                  ).length;
                  return (
                    <option key={tp.id} value={tp.id}>
                      {t(lang, tp.nameBn, tp.nameEn)} ({doneInTp}/{totalInTp})
                    </option>
                  );
                })}
              </select>
            )}
            {studiedTodayCount > 0 && (
              <Link
                href="/exams?mode=today"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-300"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                {t(lang, `আজকের পরীক্ষা (${formatNumber(studiedTodayCount, lang)})`, `Today's Exam (${studiedTodayCount})`)}
              </Link>
            )}
          </div>
        </div>
      )}

      {activeItems.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          {tab === "daily" && remainingDailyNew === 0 ? (
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <BookOpen className="mx-auto mb-3 h-10 w-10 text-teal-600 dark:text-teal-400" />
          )}
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {tab === "revision"
              ? t(lang, "কোনো বকেয়া রিভিশন নেই!", "No overdue revisions!")
              : tab === "weak"
              ? t(lang, "কোনো দুর্বল আইটেম নেই!", "No weak items yet!")
              : remainingDailyNew === 0
              ? t(
                  lang,
                  `আজকের ${formatNumber(state.goal.dailyTarget, lang)}টি পড়া সম্পন্ন হয়েছে!`,
                  `Today's ${state.goal.dailyTarget} items are complete!`
                )
              : t(lang, "এই টপিকের সব আইটেম শেষ!", "All items in this topic are completed!")}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {tab === "daily" && studiedTodayCount > 0
              ? t(
                  lang,
                  "এবার আজকের পড়া আইটেমগুলোর ওপর পরীক্ষা দিয়ে নিজের প্রস্তুতি যাচাই করুন।",
                  "Now take today's exam on the exact items you studied today."
                )
              : t(
                  lang,
                  "অন্য টপিক বেছে নিন অথবা পরীক্ষা দিন।",
                  "Choose another topic or take an exam."
                )}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/exams?mode=today"
              className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
            >
              <ClipboardCheck className="h-4 w-4" />
              {t(lang, "আজকের পরীক্ষা দিন", "Take Today's Exam")}
            </Link>
            {tab === "daily" && topicStats.unlearned.length > 0 && (
              <button
                type="button"
                onClick={() => setExtraBatchUnlocked(true)}
                className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t(lang, "আরও পড়ুন", "Study More")}
              </button>
            )}
            <Link
              href="/topics"
              className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t(lang, "সব টপিক দেখুন", "Browse Topics")}
            </Link>
          </div>
        </div>
      ) : (
        <FlashcardPractice
          initialItems={tab === "revision" ? shuffle(activeItems) : activeItems}
          isNewSession={tab === "daily"}
          title={
            tab === "daily" && activeTopic
              ? t(lang, activeTopic.nameBn, activeTopic.nameEn)
              : tab === "revision"
              ? t(lang, "নির্ধারিত রিভিশন সেশন", "Scheduled Revision Session")
              : t(lang, "দুর্বল ও কঠিন আইটেম অনুশীলন", "Weak Items Intensive Practice")
          }
          subtitle={
            tab === "daily"
              ? t(
                  lang,
                  `এই টপিক থেকে ${formatNumber(activeItems.length, lang)}টি আইটেম • পড়া শেষে আজই পরীক্ষা দিন`,
                  `${activeItems.length} items from this topic • Take today's exam after finishing`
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
