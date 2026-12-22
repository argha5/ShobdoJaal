"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Layers,
  Play,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { buildMcqOptions, isDueForRevision, shuffle } from "@/lib/srs";
import { ExamAttempt, ExamType, StudyItem } from "@/lib/types";
import { formatNumber, t } from "@/lib/i18n";

interface ActiveExam {
  examType: ExamType;
  title: string;
  topicId?: string;
  questions: {
    item: StudyItem;
    answer: string;
    options: string[];
  }[];
}

export default function ExamsPage() {
  const { state, topics, allItems, planDay, submitExam } = useApp();
  const lang = state.language;

  const [activeExam, setActiveExam] = useState<ActiveExam | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [submittedResult, setSubmittedResult] = useState<ExamAttempt | null>(null);
  const [selectedTopicForExam, setSelectedTopicForExam] = useState(topics[0]?.id || "");

  const learnedItems = useMemo(
    () => allItems.filter((it) => state.progress[it.id] && state.progress[it.id].status !== "new"),
    [allItems, state.progress]
  );

  const dueOrWeakItems = useMemo(
    () =>
      allItems.filter((it) => {
        const p = state.progress[it.id];
        return isDueForRevision(p) || (p && p.incorrectCount > 0);
      }),
    [allItems, state.progress]
  );

  const startExam = (examType: ExamType, title: string, sourceItems: StudyItem[], maxCount: number, topicId?: string) => {
    const pool = sourceItems.length > 0 ? sourceItems : allItems;
    const chosen = shuffle(pool).slice(0, Math.min(maxCount, pool.length));
    const questions = chosen.map((item) => {
      const mcq = buildMcqOptions(item, allItems);
      return { item, answer: mcq.answer, options: mcq.options };
    });
    setActiveExam({ examType, title, topicId, questions });
    setSelectedAnswers({});
    setSubmittedResult(null);
  };

  const handleSubmitExam = () => {
    if (!activeExam) return;
    const answers: ExamAttempt["answers"] = {};
    let correct = 0;
    for (const q of activeExam.questions) {
      const selected = selectedAnswers[q.item.id] || "";
      const isCorrect = selected === q.answer;
      if (isCorrect) correct++;
      answers[q.item.id] = {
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
      itemIds: activeExam.questions.map((q) => q.item.id),
      answers,
    });
    setSubmittedResult(saved);
  };

  if (activeExam) {
    const answeredCount = Object.keys(selectedAnswers).length;
    const total = activeExam.questions.length;
    const canSubmit = answeredCount > 0 && !submittedResult;

    return (
      <AppShell>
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
                  `উত্তর দেওয়া হয়েছে: ${formatNumber(answeredCount, lang)} / ${formatNumber(total, lang)} (সাবমিট না করা পর্যন্ত সম্পন্ন হবে না)`,
                  `Answered: ${answeredCount} / ${total} (Not completed until submitted)`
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
                `মোট ${formatNumber(total, lang)}টি প্রশ্ন • সঠিক উত্তর দিলে SRS অগ্রগতি আপডেট হবে`,
                `${total} questions • Submitting updates your SM-2 spaced repetition progress`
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
            </div>
          )}

          <div className="space-y-4">
            {activeExam.questions.map((q, idx) => {
              const selected = selectedAnswers[q.item.id];
              const isSubmitted = Boolean(submittedResult);
              const isCorrect = selected === q.answer;
              return (
                <div
                  key={q.item.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                        {t(lang, `প্রশ্ন ${formatNumber(idx + 1, lang)}`, `Question ${idx + 1}`)}
                      </span>
                      <div className="bengali-text mt-1 text-lg font-bold text-slate-900 dark:text-white">
                        {q.item.term}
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
                              [q.item.id]: opt,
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
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t(lang, "সম্মিলিত ও রিভিশন পরীক্ষা", "Cumulative Examination System")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t(
              lang,
              "দিন ১–২ শেখা → দিন ৩ সম্মিলিত পরীক্ষা → দিন ৪–৫ শেখা → দিন ৬ সম্মিলিত পরীক্ষা → দিন ৭ সাপ্তাহিক রিভিশন",
              "Day 1–2 Learn → Day 3 Combined Test → Day 4–5 Learn → Day 6 Combined Test → Day 7 Weekly Revision"
            )}
          </p>
        </div>

        {/* Exam Cards Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 inline-flex rounded-xl bg-teal-50 p-2.5 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {t(lang, "দৈনিক অনুশীলন পরীক্ষা", "Daily Practice Test")}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t(
                lang,
                "শেখা আইটেম বা সম্পূর্ণ ডাটাবেস থেকে দ্রুত ২০ প্রশ্নের MCQ পরীক্ষা।",
                "Quick 20-question MCQ test from learned items or your study bank."
              )}
            </p>
            <button
              onClick={() =>
                startExam(
                  "daily",
                  t(lang, `দৈনিক অনুশীলন পরীক্ষা (দিন ${formatNumber(planDay, lang)})`, `Daily Practice Test (Day ${planDay})`),
                  learnedItems.length >= 10 ? learnedItems : allItems,
                  20
                )
              }
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
            >
              <Play className="h-4 w-4" />
              {t(lang, "পরীক্ষা শুরু", "Start Test")}
            </button>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 inline-flex rounded-xl bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {t(lang, "২ দিনের সম্মিলিত পরীক্ষা", "Two-Day Cumulative Test")}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t(
                lang,
                "আগের ২টি সেট এবং বকেয়া রিভিশন একত্রিত করে ৩০ প্রশ্নের পরীক্ষা।",
                "Combines recent sets plus scheduled revisions in a 30-question test."
              )}
            </p>
            <button
              onClick={() => {
                const combined = [...dueOrWeakItems, ...learnedItems];
                const uniquePool = Array.from(new Map(combined.map((i) => [i.id, i])).values());
                startExam(
                  "two_day_cumulative",
                  t(lang, `২ দিনের সম্মিলিত পরীক্ষা (দিন ${formatNumber(planDay, lang)})`, `Two-Day Cumulative Test (Day ${planDay})`),
                  uniquePool.length >= 15 ? uniquePool : allItems,
                  30
                );
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:text-slate-950"
            >
              <Play className="h-4 w-4" />
              {t(lang, "সম্মিলিত পরীক্ষা", "Start Cumulative")}
            </button>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 inline-flex rounded-xl bg-indigo-50 p-2.5 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Clock className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {t(lang, "সাপ্তাহিক রিভিশন পরীক্ষা", "Weekly Revision Test")}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t(
                lang,
                "সারা সপ্তাহের পড়া ও কঠিন শব্দ নিয়ে ৪০ প্রশ্নের গভীর যাচাই।",
                "Comprehensive 40-question weekly review prioritizing weak & due items."
              )}
            </p>
            <button
              onClick={() =>
                startExam(
                  "weekly",
                  t(lang, `সাপ্তাহিক রিভিশন পরীক্ষা (দিন ${formatNumber(planDay, lang)})`, `Weekly Revision Test (Day ${planDay})`),
                  dueOrWeakItems.length >= 20 ? dueOrWeakItems : allItems,
                  40
                )
              }
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950"
            >
              <Play className="h-4 w-4" />
              {t(lang, "সাপ্তাহিক পরীক্ষা", "Start Weekly Test")}
            </button>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 inline-flex rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Award className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {t(lang, "টপিকভিত্তিক বা পূর্ণাঙ্গ পরীক্ষা", "Full-Topic / Final Exam")}
            </h3>
            <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
              <select
                value={selectedTopicForExam}
                onChange={(e) => setSelectedTopicForExam(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {topics.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {t(lang, tp.nameBn, tp.nameEn)}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  const tp = topics.find((x) => x.id === selectedTopicForExam);
                  const tpItems = allItems.filter((i) => i.topicId === selectedTopicForExam);
                  startExam(
                    "topic",
                    tp ? t(lang, `${tp.nameBn} পরীক্ষা`, `${tp.nameEn} Exam`) : "Topic Exam",
                    tpItems,
                    25,
                    selectedTopicForExam
                  );
                }}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950"
              >
                {t(lang, "শুরু", "Start")}
              </button>
            </div>
            <button
              onClick={() =>
                startExam(
                  "final",
                  t(lang, "চূড়ান্ত পূর্ণাঙ্গ বিসিএস মডেল টেস্ট", "Final Comprehensive BCS Exam"),
                  allItems,
                  50
                )
              }
              className="mt-3 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              {t(lang, "অথবা ৫০ প্রশ্নের ফাইনাল পূর্ণাঙ্গ পরীক্ষা দিন →", "Or take a 50-question Final Comprehensive Exam →")}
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
    </AppShell>
  );
}
