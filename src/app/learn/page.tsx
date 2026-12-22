"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Repeat,
  Sparkles,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { FlashcardPractice } from "@/components/FlashcardPractice";
import { getActiveTopicForUser, isDueForRevision, shuffle } from "@/lib/srs";
import { formatNumber, t } from "@/lib/i18n";

function LearnContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topicIdParam = searchParams.get("topic");
  const modeParam = searchParams.get("mode"); // "daily" | "revision" | "weak"

  const { state, topics, allItems, planDay, todayISO, setGoal, markBatchStudied, recordReview } = useApp();
  const lang = state.language;

  const [tab, setTab] = useState<"daily" | "revision" | "weak">(
    modeParam === "revision" ? "revision" : modeParam === "weak" ? "weak" : "daily"
  );
  const [hideMeanings, setHideMeanings] = useState(false);
  const [loadNextBatch, setLoadNextBatch] = useState(false);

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

  // All items for the current active topic ONLY
  const topicStats = useMemo(() => {
    if (!activeTopic) return { total: 0, learned: 0, items: [] as typeof allItems, unlearned: [] as typeof allItems };
    const items = allItems.filter((it) => it.topicId === activeTopic.id);
    const unlearned = items.filter((it) => {
      const p = state.progress[it.id];
      return !p || p.status === "new";
    });
    return {
      total: items.length,
      learned: items.length - unlearned.length,
      items,
      unlearned,
    };
  }, [activeTopic, allItems, state.progress]);

  // Today's 40 (or dailyTarget) items from activeTopic shown together on ONE page.
  // If the user already studied today's batch from this topic, keep showing those items so they can re-read or retake the exam anytime,
  // unless they explicitly click "Load next batch".
  const dailyNewItems = useMemo(() => {
    if (!activeTopic) return [];
    const target = state.goal.dailyTarget || 40;

    if (!loadNextBatch && !topicIdParam) {
      const studiedIds = todayLog.studiedItemIds || [];
      if (studiedIds.length > 0 && todayLog.studiedTopicId === activeTopic.id) {
        const studiedSet = new Set(studiedIds);
        const todayBatchFromTopic = topicStats.items.filter((it) => studiedSet.has(it.id));
        if (todayBatchFromTopic.length >= target || topicStats.unlearned.length === 0) {
          return todayBatchFromTopic.slice(0, target);
        }
        // Combine already studied today + remaining needed to reach target
        const needed = Math.max(0, target - todayBatchFromTopic.length);
        return [...todayBatchFromTopic, ...topicStats.unlearned.slice(0, needed)];
      }
    }

    if (topicStats.unlearned.length > 0) {
      return topicStats.unlearned.slice(0, target);
    }
    // If all items in this topic are already learned, still show the first `target` items for review/re-exam
    return topicStats.items.slice(0, target);
  }, [activeTopic, state.goal.dailyTarget, loadNextBatch, topicIdParam, todayLog.studiedItemIds, todayLog.studiedTopicId, topicStats.items, topicStats.unlearned]);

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

  const handleSpeak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  };

  const handleFinishAndStartExam = () => {
    if (dailyNewItems.length === 0) return;
    markBatchStudied(dailyNewItems);
    router.push("/exams?mode=today");
  };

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
              `এই টপিকের ${formatNumber(dailyNewItems.length, lang)}টি আইটেম একসাথে পড়ুন, তারপর পরীক্ষা দিন (যতবার ইচ্ছা)।`,
              `Read all ${dailyNewItems.length} items from this topic on one page, then take the exam anytime.`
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
            {t(lang, `আজকের পড়া (${formatNumber(dailyNewItems.length, lang)})`, `Today's Study (${dailyNewItems.length})`)}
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

      {tab === "daily" ? (
        <>
          {/* Active Topic Bar */}
          {activeTopic && (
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
                    {t(lang, "পড়া হয়েছে", "studied")}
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
                      setLoadNextBatch(false);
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

                <button
                  type="button"
                  onClick={() => setHideMeanings((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {hideMeanings ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {hideMeanings ? t(lang, "অর্থ দেখান", "Show Meanings") : t(lang, "অর্থ লুকান", "Hide Meanings")}
                </button>

                <button
                  type="button"
                  onClick={handleFinishAndStartExam}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  {t(lang, "পরীক্ষা দিন", "Take Exam")}
                </button>
              </div>
            </div>
          )}

          {/* All 40 items on ONE page */}
          {dailyNewItems.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <BookOpen className="mx-auto mb-3 h-10 w-10 text-teal-600 dark:text-teal-400" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {t(lang, "কোনো আইটেম পাওয়া যায়নি", "No items available")}
              </h3>
              <Link
                href="/topics"
                className="mt-4 inline-block rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white"
              >
                {t(lang, "টপিক দেখুন", "Browse Topics")}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {dailyNewItems.map((item, idx) => {
                const prog = state.progress[item.id];
                const isWeak = prog?.status === "needs_revision";
                const isStudied = prog && prog.status !== "new";
                const cleanTerm = item.term.replace(/\s*\(continued\)\s*/gi, "").trim();

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                          {formatNumber(idx + 1, lang)}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="bengali-text text-lg font-bold text-slate-900 dark:text-white">
                              {cleanTerm}
                            </h3>
                            {item.subject === "english" && (
                              <button
                                type="button"
                                onClick={() => handleSpeak(cleanTerm)}
                                title={t(lang, "উচ্চারণ শুনুন", "Pronounce")}
                                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                            )}
                            {item.examTag && (
                              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                                {item.examTag}
                              </span>
                            )}
                            {isStudied && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => recordReview(item.id, isWeak ? 3 : 0, true)}
                        className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition ${
                          isWeak
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-700 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {isWeak ? t(lang, "কঠিন চিহ্নিত", "Marked Hard") : t(lang, "কঠিন?", "Mark Hard")}
                      </button>
                    </div>

                    {!hideMeanings && (
                      <div className="mt-3 space-y-1.5 pl-10">
                        {item.bengaliMeaning && (
                          <p className="bengali-text text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-200">
                            {item.bengaliMeaning}
                          </p>
                        )}
                        {item.englishMeaning && (
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            {item.englishMeaning}
                          </p>
                        )}
                        {item.example && (
                          <p className="bengali-text rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                            <strong className="text-slate-700 dark:text-slate-200">
                              {t(lang, "উদাহরণ:", "Example:")}
                            </strong>{" "}
                            {item.example}
                          </p>
                        )}
                        {item.explanation && (
                          <p className="bengali-text rounded-xl bg-teal-50/60 px-3 py-2 text-xs text-teal-900 dark:bg-teal-950/30 dark:text-teal-200">
                            {item.explanation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Bottom Action Bar: Finish Reading -> Take Exam */}
              <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-teal-200 bg-white/95 p-4 shadow-lg backdrop-blur-md dark:border-teal-900/60 dark:bg-slate-900/95 lg:bottom-4">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {t(
                    lang,
                    `মোট ${formatNumber(dailyNewItems.length, lang)}টি আইটেম • পড়া শেষ হলেই পরীক্ষা দিন`,
                    `${dailyNewItems.length} items • Take the exam as many times as you want`
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {topicStats.unlearned.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        markBatchStudied(dailyNewItems);
                        setLoadNextBatch(true);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-2xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {t(lang, `পরবর্তী ${formatNumber(state.goal.dailyTarget, lang)}টি পড়ুন`, `Next ${state.goal.dailyTarget} Items`)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleFinishAndStartExam}
                    className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    {t(lang, "পড়া শেষ — আজকের পরীক্ষা দিন", "Finished — Take Today's Exam")}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <FlashcardPractice
          initialItems={tab === "revision" ? shuffle(revisionItems) : weakItems}
          isNewSession={false}
          title={
            tab === "revision"
              ? t(lang, "নির্ধারিত রিভিশন সেশন", "Scheduled Revision Session")
              : t(lang, "দুর্বল ও কঠিন আইটেম অনুশীলন", "Weak Items Intensive Practice")
          }
          subtitle={t(
            lang,
            "উচ্চ অগ্রাধিকারের আইটেমগুলো আগে দেখানো হচ্ছে",
            "Prioritizing high-priority and frequently missed items"
          )}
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
