"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardCheck,
  Eye,
  Keyboard,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from "lucide-react";
import { StudyItem } from "@/lib/types";
import { useApp } from "./AppProvider";
import { formatNumber, STATUS_LABELS, t } from "@/lib/i18n";

interface FlashcardPracticeProps {
  initialItems: StudyItem[];
  title: string;
  subtitle?: string;
  isNewSession?: boolean;
  onFinish?: () => void;
}

export function FlashcardPractice({
  initialItems,
  title,
  subtitle,
  isNewSession = false,
  onFinish,
}: FlashcardPracticeProps) {
  const { state, topics, recordReview } = useApp();
  const lang = state.language;

  const [queue, setQueue] = useState<StudyItem[]>(initialItems);
  const [revealed, setRevealed] = useState(false);
  const [answeredQuality, setAnsweredQuality] = useState<null | 0 | 3 | 5>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [forgotCount, setForgotCount] = useState(0);
  const [knownCount, setKnownCount] = useState(0);
  const [showShortcuts, setShowShortcuts] = useState(false);

  useEffect(() => {
    setQueue(initialItems);
    setRevealed(false);
    setAnsweredQuality(null);
    setCompletedIds(new Set());
    setForgotCount(0);
    setKnownCount(0);
  }, [initialItems]);

  const currentItem = queue[0] || null;
  const topicMap = useMemo(() => {
    const m = new Map<string, { bn: string; en: string }>();
    for (const tp of topics) m.set(tp.id, { bn: tp.nameBn, en: tp.nameEn });
    return m;
  }, [topics]);

  const handleSpeak = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  }, []);

  const handleRate = useCallback(
    (quality: 0 | 3 | 5) => {
      if (!currentItem || answeredQuality !== null) return;
      recordReview(currentItem.id, quality, isNewSession);
      setAnsweredQuality(quality);

      if (quality === 0) {
        setForgotCount((c) => c + 1);
      } else {
        setKnownCount((c) => c + 1);
        setCompletedIds((prev) => new Set(prev).add(currentItem.id));
      }
    },
    [currentItem, answeredQuality, recordReview, isNewSession]
  );

  const handleNext = useCallback(() => {
    if (!currentItem) return;
    setQueue((prev) => {
      if (prev.length === 0) return prev;
      const [head, ...rest] = prev;
      if (answeredQuality === 0) {
        // Re-insert the forgotten item back into the practice queue (2-3 slots ahead or end)
        const insertAt = Math.min(rest.length, 2);
        const nextQueue = [...rest];
        nextQueue.splice(insertAt, 0, head);
        return nextQueue;
      }
      return rest;
    });
    setRevealed(false);
    setAnsweredQuality(null);
  }, [currentItem, answeredQuality]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (!currentItem) return;

      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (!revealed) {
          setRevealed(true);
        } else if (answeredQuality !== null) {
          handleNext();
        }
      } else if (revealed && answeredQuality === null && (e.key === "1" || e.key.toLowerCase() === "j")) {
        e.preventDefault();
        handleRate(0);
      } else if (revealed && answeredQuality === null && (e.key === "2" || e.key.toLowerCase() === "k")) {
        e.preventDefault();
        handleRate(3);
      } else if (revealed && answeredQuality === null && e.key === "3") {
        e.preventDefault();
        handleRate(5);
      } else if (answeredQuality !== null && (e.key.toLowerCase() === "n" || e.key === "ArrowRight")) {
        e.preventDefault();
        handleNext();
      } else if (e.key.toLowerCase() === "p" && currentItem.subject === "english") {
        e.preventDefault();
        handleSpeak(currentItem.term);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentItem, revealed, answeredQuality, handleRate, handleNext, handleSpeak]);

  const uniqueTotal = initialItems.length;
  const progressPct = uniqueTotal > 0 ? Math.round((completedIds.size / uniqueTotal) * 100) : 0;

  if (initialItems.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <Sparkles className="mx-auto mb-3 h-10 w-10 text-teal-600 dark:text-teal-400" />
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          {t(lang, "এখন অনুশীলনের মতো কোনো আইটেম নেই", "No items due for practice right now")}
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t(lang, "দারুণ! আপনি সব নির্ধারিত আইটেম সম্পন্ন করেছেন।", "Great job! You have cleared all scheduled items.")}
        </p>
      </div>
    );
  }

  if (!currentItem) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm dark:border-emerald-900/60 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <Trophy className="h-8 w-8" />
        </div>
        <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t(lang, "সেশন সম্পন্ন হয়েছে!", "Session Complete!")}
        </h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {t(
            lang,
            `আপনি ${formatNumber(uniqueTotal, lang)}টি আইটেম সফলভাবে অনুশীলন করেছেন।`,
            `You successfully completed ${uniqueTotal} items in this session.`
          )}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-950/40">
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {formatNumber(knownCount, lang)}
            </div>
            <div className="text-xs text-emerald-800/80 dark:text-emerald-200/80">
              {t(lang, "সঠিক উত্তর", "Known")}
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4 dark:bg-amber-950/40">
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">
              {formatNumber(forgotCount, lang)}
            </div>
            <div className="text-xs text-amber-800/80 dark:text-amber-200/80">
              {t(lang, "পুনরায় অনুশীলন", "Retried")}
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/exams?mode=today"
            className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            <ClipboardCheck className="h-4 w-4" />
            {t(lang, "আজকের পরীক্ষা দিন", "Take Today's Exam")}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            onClick={() => {
              setQueue(initialItems);
              setCompletedIds(new Set());
              setForgotCount(0);
              setKnownCount(0);
              setRevealed(false);
              setAnsweredQuality(null);
            }}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            {t(lang, "আবার অনুশীলন", "Practice Again")}
          </button>
          {onFinish && (
            <button
              onClick={onFinish}
              className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t(lang, "সম্পন্ন", "Done")}
            </button>
          )}
        </div>
      </div>
    );
  }

  const prog = state.progress[currentItem.id];
  const status = prog?.status || "new";
  const statusMeta = STATUS_LABELS[status];
  const topicName = topicMap.get(currentItem.topicId);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Header & Progress */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowShortcuts((s) => !s)}
          className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:inline-flex"
        >
          <Keyboard className="h-3.5 w-3.5" />
          {t(lang, "শর্টকাট", "Shortcuts")}
        </button>
      </div>

      {showShortcuts && (
        <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
          <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono shadow-xs dark:bg-slate-900">Space</kbd> {t(lang, "উত্তর দেখুন", "Show Answer")}</span>
          <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono shadow-xs dark:bg-slate-900">1</kbd> {t(lang, "পারিনি", "Don't Know")}</span>
          <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono shadow-xs dark:bg-slate-900">2</kbd> {t(lang, "জানি", "I Know It")}</span>
          <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono shadow-xs dark:bg-slate-900">3</kbd> {t(lang, "খুব সহজ", "Easy")}</span>
          <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono shadow-xs dark:bg-slate-900">→</kbd> {t(lang, "পরবর্তী", "Next")}</span>
          <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono shadow-xs dark:bg-slate-900">P</kbd> {t(lang, "উচ্চারণ", "Speak")}</span>
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            {formatNumber(completedIds.size, lang)} / {formatNumber(uniqueTotal, lang)}{" "}
            {t(lang, "সম্পন্ন", "mastered this session")}
          </span>
          <span>
            {t(lang, `বাকি কিউ: ${formatNumber(queue.length, lang)}`, `Queue left: ${queue.length}`)}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Flashcard */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {topicName && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {t(lang, topicName.bn, topicName.en)}
              </span>
            )}
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusMeta.badgeClass}`}>
              {t(lang, statusMeta.bn, statusMeta.en)}
            </span>
            {currentItem.examTag && (
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                {currentItem.examTag}
              </span>
            )}
          </div>
          {currentItem.subject === "english" && (
            <button
              type="button"
              onClick={() => handleSpeak(currentItem.term)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Pronounce"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {t(lang, "শুনুন", "Listen")}
            </button>
          )}
        </div>

        {currentItem.unclear && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {t(lang, "এই এন্ট্রিটি যাচাইয়ের জন্য চিহ্নিত। ডাটাবেস পেজ থেকে সম্পাদনা করতে পারবেন।", "Marked for manual review. You can edit it from the Library page.")}
          </div>
        )}

        {/* Question / Term */}
        <div className="min-h-[120px] flex flex-col justify-center py-4 text-center">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {currentItem.subject === "bengali"
              ? t(lang, "বাংলা প্রশ্ন / শব্দ", "Bengali Prompt")
              : t(lang, "ইংরেজি শব্দ / বাগধারা", "English Term")}
          </div>
          <div className="bengali-text mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {currentItem.term}
          </div>
          {!revealed && (
            <p className="mt-4 text-xs text-slate-400">
              {t(lang, "মনে মনে উত্তরটি বলুন, তারপর 'উত্তর দেখুন' বাটনে চাপুন", "Recall the answer silently, then click Show Answer")}
            </p>
          )}
        </div>

        {/* Revealed Answer Section */}
        {revealed && (
          <div className="mt-4 space-y-3 rounded-2xl border border-teal-100 bg-teal-50/60 p-5 dark:border-teal-900/50 dark:bg-teal-950/30">
            {currentItem.bengaliMeaning && (
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                  {t(lang, "অর্থ / উত্তর", "Meaning / Answer")}
                </div>
                <div className="bengali-text mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                  {currentItem.bengaliMeaning}
                </div>
              </div>
            )}

            {currentItem.englishMeaning && (
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                  {t(lang, "ইংরেজি অর্থ", "English Meaning")}
                </div>
                <div className="mt-1 text-base font-medium text-slate-800 dark:text-slate-100">
                  {currentItem.englishMeaning}
                </div>
              </div>
            )}

            {currentItem.example && (
              <div className="border-t border-teal-200/60 pt-3 dark:border-teal-800/60">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t(lang, "উদাহরণ / ব্যবহার", "Example Usage")}
                </div>
                <p className="bengali-text mt-1 text-sm text-slate-700 dark:text-slate-300">
                  {currentItem.example}
                </p>
              </div>
            )}

            {currentItem.explanation && (
              <div className="border-t border-teal-200/60 pt-3 dark:border-teal-800/60">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t(lang, "ব্যাখ্যা / নোট", "Note")}
                </div>
                <p className="bengali-text mt-1 text-sm text-slate-700 dark:text-slate-300">
                  {currentItem.explanation}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Action Controls */}
        <div className="mt-6">
          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <Eye className="h-4.5 w-4.5" />
              {t(lang, "উত্তর দেখুন", "Show Answer")}
            </button>
          ) : answeredQuality === null ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleRate(0)}
                className="flex items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
              >
                <X className="h-4.5 w-4.5" />
                {t(lang, "পারিনি (জানি না)", "I Don't Know")}
              </button>
              <button
                type="button"
                onClick={() => handleRate(3)}
                className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
              >
                <Check className="h-4.5 w-4.5" />
                {t(lang, "জানি", "I Know It")}
              </button>
              <button
                type="button"
                onClick={() => handleRate(5)}
                className="col-span-2 flex items-center justify-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300 sm:col-span-1"
              >
                <Sparkles className="h-4 w-4" />
                {t(lang, "খুব সহজ", "Easy")}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div
                className={`rounded-2xl px-4 py-2.5 text-center text-xs font-medium ${
                  answeredQuality === 0
                    ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                    : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                }`}
              >
                {answeredQuality === 0
                  ? t(lang, "চিন্তা নেই! এই আইটেমটি একটু পরই আবার অনুশীলনের জন্য আসবে।", "No worries! This item will return shortly for retry.")
                  : t(lang, "দারুণ! পরবর্তী রিভিশন স্বয়ংক্রিয়ভাবে নির্ধারিত হয়েছে।", "Great recall! Next spaced repetition review scheduled.")}
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                {t(lang, "পরবর্তী", "Next")}
                <ArrowRight className="h-4.5 w-4.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
