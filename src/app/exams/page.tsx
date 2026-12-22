"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  Layers,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { buildExamQuestions, ExamQuestion, getActiveTopicForUser, isDueForRevision, shuffle } from "@/lib/srs";
import { ExamAttempt, ExamType, StudyItem } from "@/lib/types";
import { formatNumber, t } from "@/lib/i18n";

interface ActiveExam {
  examType: ExamType;
  title: string;
  topicId?: string;
  sourceItems: StudyItem[];
  questions: ExamQuestion[];
}

function ExamsContent() {
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");

  const { state, topics, allItems, planDay, todayISO, submitExam } = useApp();
  const lang = state.language;

  const activeTopic = useMemo(
    () => getActiveTopicForUser(topics, allItems, state.progress, state.goal.activeTopicId),
    [topics, allItems, state.progress, state.goal.activeTopicId]
  );

  const [activeExam, setActiveExam] = useState<ActiveExam | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [submittedResult, setSubmittedResult] = useState<ExamAttempt | null>(null);
  const [selectedTopicForExam, setSelectedTopicForExam] = useState(
    activeTopic?.id || topics[0]?.id || ""
  );
  const autoLaunchedRef = useRef(false);

  const todayLog = state.dailyLogs[todayISO];
  const todayStudiedItems = useMemo(() => {
    const ids = todayLog?.studiedItemIds || [];
    if (ids.length === 0) return [];
    const idSet = new Set(ids);
    return allItems.filter((it) => idSet.has(it.id));
  }, [todayLog, allItems]);

  const dueOrWeakItems = useMemo(
    () =>
      allItems.filter((it) => {
        const p = state.progress[it.id];
        return isDueForRevision(p) || (p && p.incorrectCount > 0);
      }),
    [allItems, state.progress]
  );

  const startExam = useCallback(
    (
      examType: ExamType,
      title: string,
      sourceItems: StudyItem[],
      topicId?: string
    ) => {
      const questions = buildExamQuestions(shuffle(sourceItems), allItems);
      setActiveExam({ examType, title, topicId, sourceItems, questions });
      setSelectedAnswers({});
      setSubmittedResult(null);
    },
    [allItems]
  );

  // Auto-launch today's exam when navigated with ?mode=today
  useEffect(() => {
    if (modeParam === "today" && !autoLaunchedRef.current && todayStudiedItems.length > 0 && !activeExam) {
      autoLaunchedRef.current = true;
      startExam(
        "daily",
        t(
          lang,
          `আজকের পরীক্ষা (দিন ${formatNumber(planDay, lang)})`,
          `Today's Exam (Day ${planDay})`
        ),
        todayStudiedItems,
        todayLog?.studiedTopicId || activeTopic?.id
      );
    }
  }, [modeParam, todayStudiedItems, activeExam, startExam, lang, planDay, todayLog?.studiedTopicId, activeTopic?.id]);

  const handleSubmitExam = () => {
    if (!activeExam) return;
    const answers: ExamAttempt["answers"] = {};
    let correct = 0;
    for (const q of activeExam.questions) {
      const selected = selectedAnswers[q.questionId] || "";
      const isCorrect = selected === q.answer;
      if (isCorrect) correct++;
      answers[q.questionId] = {
        selected,
        correct: q.answer,
        isCorrect,
      };
    }
    const total = activeExam.questions.length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

    const saved = submitExam({
      examType: activeExam.examType,
      title: activeExam.title,
      topicId: activeExam.topicId,
      dayNumber: planDay,
      totalQuestions: total,
      correctAnswers: correct,
      accuracy,
      itemIds: Array.from(new Set(activeExam.questions.map((q) => q.item.id))),
      answers,
    });
    setSubmittedResult(saved);
  };

  if (activeExam) {
    const answeredCount = Object.keys(selectedAnswers).length;
    const total = activeExam.questions.length;
    const canSubmit = answeredCount > 0 && !submittedResult;

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => {
              setActiveExam(null);
              setSubmittedResult(null);
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
          >
            <ArrowLeft className="h-4 w-4" />
            {t(lang, "পরীক্ষার তালিকায় ফিরে যান", "Back to Exams")}
          </button>
          {!submittedResult && (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              {t(
                lang,
                `উত্তর দেওয়া হয়েছে: ${formatNumber(answeredCount, lang)} / ${formatNumber(total, lang)}`,
                `Answered: ${answeredCount} / ${total}`
              )}
            </span>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {activeExam.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t(
              lang,
              `মোট ${formatNumber(total, lang)}টি প্রশ্ন • সমার্থক শব্দের সবগুলো প্রতিশব্দ আলাদা প্রশ্ন হিসেবে অন্তর্ভুক্ত`,
              `${total} questions • All synonym variations are tested individually`
            )}
          </p>
        </div>

        {submittedResult && (
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 text-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <Award className="mx-auto mb-2 h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {t(lang, "পরীক্ষা সফলভাবে সাবমিট হয়েছে!", "Exam Submitted!")}
            </h2>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              {t(
                lang,
                `স্কোর: ${formatNumber(submittedResult.correctAnswers, lang)} / ${formatNumber(
                  submittedResult.totalQuestions,
                  lang
                )} (${formatNumber(submittedResult.accuracy, lang)}%)`,
                `Score: ${submittedResult.correctAnswers} / ${submittedResult.totalQuestions} (${submittedResult.accuracy}%)`
              )}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  startExam(
                    activeExam.examType,
                    activeExam.title,
                    activeExam.sourceItems,
                    activeExam.topicId
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
              >
                <RotateCcw className="h-4 w-4" />
                {t(lang, "এই পরীক্ষা আবার দিন", "Retake This Exam")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveExam(null);
                  setSubmittedResult(null);
                }}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {t(lang, "পরীক্ষার তালিকায় ফিরুন", "Back to Exams")}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {activeExam.questions.map((q, idx) => {
            const selected = selectedAnswers[q.questionId];
            const isSubmitted = Boolean(submittedResult);
            const isCorrect = selected === q.answer;
            return (
              <div
                key={q.questionId}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                        {t(lang, `প্রশ্ন ${formatNumber(idx + 1, lang)}`, `Question ${idx + 1}`)}
                      </span>
                      {q.promptBadge && (
                        <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                          {q.promptBadge}
                        </span>
                      )}
                    </div>
                    <div className="bengali-text mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {q.promptTerm}
                    </div>
                  </div>
                  {isSubmitted && (
                    isCorrect ? (
                      <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="h-6 w-6 shrink-0 text-rose-500" />
                    )
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const isChosen = selected === opt;
                    const isRightOpt = opt === q.answer;
                    let cls =
                      "border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200";
                    if (isSubmitted) {
                      if (isRightOpt) {
                        cls =
                          "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200";
                      } else if (isChosen && !isRightOpt) {
                        cls =
                          "border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-200";
                      }
                    } else if (isChosen) {
                      cls =
                        "border-teal-600 bg-teal-50 text-teal-900 font-semibold dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200";
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [q.questionId]: opt,
                          }))
                        }
                        className={`bengali-text rounded-2xl border px-4 py-3 text-left text-sm transition ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {isSubmitted && (q.item.example || q.item.explanation) && (
                  <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                    {q.item.example || q.item.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!submittedResult && (
          <div className="sticky bottom-20 z-20 flex justify-end lg:bottom-6">
            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmitExam}
              className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
            >
              <FileCheck2 className="h-4.5 w-4.5" />
              {t(lang, "পরীক্ষা সাবমিট করুন", "Submit Exam")}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t(lang, "দৈনিক ও টপিকভিত্তিক পরীক্ষা", "Daily & Topic Exams")}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t(
            lang,
            "প্রতিদিন একটি টপিক থেকে পড়া শেষে সেদিনই পরীক্ষা দিন — সমার্থক শব্দের সবগুলো প্রতিশব্দ পরীক্ষায় থাকবে।",
            "Finish today's topic items and take your exam the same day — all synonym variations are included."
          )}
        </p>
      </div>

      {/* Primary Card: Today's Post-Study Exam */}
      <div className="rounded-3xl border border-teal-200 bg-white p-6 shadow-xs dark:border-teal-900/60 dark:bg-slate-900 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
              <ClipboardCheck className="h-3.5 w-3.5" />
              {t(lang, "আজকের পড়া শেষের পরীক্ষা", "Today's Post-Study Exam")}
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {todayStudiedItems.length > 0
                ? t(
                    lang,
                    `আজ পড়া ${formatNumber(todayStudiedItems.length, lang)}টি আইটেমের ওপর পরীক্ষা`,
                    `Exam on ${todayStudiedItems.length} items studied today`
                  )
                : t(
                    lang,
                    "আজ এখনো কোনো আইটেম পড়া হয়নি",
                    "No items studied yet today"
                  )}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {todayStudiedItems.length > 0
                ? t(
                    lang,
                    "আজকের সেশনে পড়া সব আইটেম এবং সমার্থক শব্দের সবগুলো প্রতিশব্দ এই পরীক্ষায় থাকবে।",
                    "Includes every item you studied today plus all synonym variations for somarthok words."
                  )
                : t(
                    lang,
                    `প্রথমে 'আজকের পড়া' থেকে ${formatNumber(state.goal.dailyTarget, lang)}টি আইটেম পড়ুন, তারপর এখানে পরীক্ষা দিন।`,
                    `First study ${state.goal.dailyTarget} items in Daily Learning, then come back here for today's exam.`
                  )}
            </p>
          </div>

          {todayStudiedItems.length > 0 ? (
            <button
              onClick={() =>
                startExam(
                  "daily",
                  t(lang, `আজকের পরীক্ষা (দিন ${formatNumber(planDay, lang)})`, `Today's Exam (Day ${planDay})`),
                  todayStudiedItems,
                  todayLog?.studiedTopicId || activeTopic?.id
                )
              }
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
            >
              <Play className="h-4 w-4" />
              {t(lang, "আজকের পরীক্ষা শুরু করুন", "Start Today's Exam")}
            </button>
          ) : (
            <Link
              href="/learn"
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
            >
              <BookOpen className="h-4 w-4" />
              {t(lang, "আজকের পড়া শুরু করুন", "Start Today's Study")}
            </Link>
          )}
        </div>
      </div>

      {/* Secondary Exam Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 inline-flex rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Award className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {t(lang, "টপিকভিত্তিক পরীক্ষা", "Topic Exam")}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t(
              lang,
              "যেকোনো টপিকের পড়া বা সম্পূর্ণ আইটেমের ওপর পরীক্ষা দিন (সব সমার্থক শব্দসহ)।",
              "Take an exam on learned or all items of any topic (including all synonyms)."
            )}
          </p>
          <div className="mt-3 flex flex-col gap-2.5">
            <select
              value={selectedTopicForExam}
              onChange={(e) => setSelectedTopicForExam(e.target.value)}
              className="bengali-text rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {topics.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {t(lang, tp.nameBn, tp.nameEn)}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const tp = topics.find((x) => x.id === selectedTopicForExam);
                  const learnedInTp = allItems.filter(
                    (i) =>
                      i.topicId === selectedTopicForExam &&
                      state.progress[i.id] &&
                      state.progress[i.id].status !== "new"
                  );
                  const tpItems =
                    learnedInTp.length > 0
                      ? learnedInTp
                      : allItems.filter((i) => i.topicId === selectedTopicForExam);
                  startExam(
                    "topic",
                    tp ? t(lang, `${tp.nameBn} পরীক্ষা`, `${tp.nameEn} Exam`) : "Topic Exam",
                    tpItems,
                    selectedTopicForExam
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950"
              >
                <Play className="h-3.5 w-3.5" />
                {t(lang, "শেখা আইটেম পরীক্ষা", "Test Learned Items")}
              </button>
              <button
                onClick={() => {
                  const tp = topics.find((x) => x.id === selectedTopicForExam);
                  const tpItems = allItems
                    .filter((i) => i.topicId === selectedTopicForExam)
                    .slice(0, 40);
                  startExam(
                    "topic",
                    tp ? t(lang, `${tp.nameBn} (মডেল টেস্ট)`, `${tp.nameEn} (Model Test)`) : "Topic Model Test",
                    tpItems,
                    selectedTopicForExam
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t(lang, "টপিক মডেল টেস্ট (৪০)", "Topic Model Test (40)")}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 inline-flex rounded-xl bg-amber-50 p-2.5 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Layers className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {t(lang, "দুর্বল ও রিভিশন পরীক্ষা", "Weak & Revision Exam")}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t(
              lang,
              "আগে ভুল করা বা রিভিশনের জন্য জমে থাকা আইটেমগুলোর ওপর পরীক্ষা দিন।",
              "Test yourself on previously missed or due revision items."
            )}
          </p>
          <button
            onClick={() =>
              startExam(
                "weekly",
                t(lang, `রিভিশন পরীক্ষা (দিন ${formatNumber(planDay, lang)})`, `Revision Exam (Day ${planDay})`),
                (dueOrWeakItems.length > 0 ? dueOrWeakItems : allItems).slice(0, 40)
              )
            }
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-slate-950"
          >
            <Play className="h-4 w-4" />
            {t(
              lang,
              `রিভিশন পরীক্ষা (${formatNumber(Math.min(40, dueOrWeakItems.length || 40), lang)})`,
              `Start Revision (${Math.min(40, dueOrWeakItems.length || 40)})`
            )}
          </button>
        </div>
      </div>

      {/* Exam History */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
          {t(lang, "সম্পন্ন পরীক্ষার ইতিহাস", "Submitted Exam History")}
        </h2>
        {state.examAttempts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t(lang, "এখনো কোনো পরীক্ষা সাবমিট করা হয়নি।", "No submitted exams yet.")}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.examAttempts.slice(0, 10).map((ex) => (
              <div key={ex.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{ex.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(ex.submittedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    {formatNumber(ex.correctAnswers, lang)}/{formatNumber(ex.totalQuestions, lang)}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      ex.accuracy >= 80
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : ex.accuracy >= 50
                        ? "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                    }`}
                  >
                    {formatNumber(ex.accuracy, lang)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExamsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading...</div>}>
        <ExamsContent />
      </Suspense>
    </AppShell>
  );
}
