"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Calendar, CheckCircle2, Clock, Sparkles, Target, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { calculateGoalFeasibility } from "@/lib/srs";
import { formatNumber, t } from "@/lib/i18n";

interface GoalSetupModalProps {
  open: boolean;
  onClose?: () => void;
  isFirstVisit?: boolean;
}

export function GoalSetupModal({ open, onClose, isFirstVisit = false }: GoalSetupModalProps) {
  const { state, allItems, setGoal } = useApp();
  const lang = state.language;

  const [totalDays, setTotalDays] = useState(state.goal.totalDays || 100);
  const [dailyTarget, setDailyTarget] = useState<number>(state.goal.dailyTarget || 40);
  const [startDate, setStartDate] = useState(state.goal.startDate);
  const [reminderTime, setReminderTime] = useState(state.goal.reminderTime || "20:00");

  const totalItems = allItems.length;
  const learnedCount = useMemo(
    () => allItems.filter((it) => state.progress[it.id] && state.progress[it.id].status !== "new").length,
    [allItems, state.progress]
  );
  const remainingItems = Math.max(0, totalItems - learnedCount);

  const feasibility = useMemo(
    () => calculateGoalFeasibility(remainingItems || totalItems, totalDays, dailyTarget),
    [remainingItems, totalItems, totalDays, dailyTarget]
  );

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setGoal({
      totalDays: Math.max(7, Math.min(730, Number(totalDays) || 120)),
      dailyTarget: Math.max(5, Math.min(100, Number(dailyTarget) || 20)),
      startDate,
      reminderTime,
      isConfigured: true,
    });
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-8 max-h-[92vh] overflow-y-auto">
        {!isFirstVisit && onClose && (
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-5 top-5 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {isFirstVisit
                ? t(lang, "শব্দজাল-এ স্বাগতম! লক্ষ্য সেট করুন", "Welcome to ShobdoJaal! Set Your Goal")
                : t(lang, "পড়ার লক্ষ্য পরিবর্তন করুন", "Update Study Goal")}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t(
                lang,
                `মোট ${formatNumber(totalItems, lang)}টি আইটেম • বাকি ${formatNumber(remainingItems, lang)}টি`,
                `${totalItems} total items • ${remainingItems} remaining`
              )}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {/* Daily New Target */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t(lang, "দৈনিক নতুন শেখার লক্ষ্য", "Daily New Learning Target")}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[20, 30, 40].map((val) => {
                const active = dailyTarget === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDailyTarget(val)}
                    className={`rounded-2xl border px-3 py-3 text-center transition ${
                      active
                        ? "border-teal-600 bg-teal-50 text-teal-800 shadow-sm dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
                    }`}
                  >
                    <div className="text-lg font-bold">{formatNumber(val, lang)}</div>
                    <div className="text-xs opacity-80">{t(lang, "আইটেম / দিন", "items / day")}</div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {t(
                lang,
                `প্রতিদিন একটি টপিক থেকে ${formatNumber(dailyTarget, lang)}টি আইটেম আসবে এবং পড়া শেষে সেদিনই তার পরীক্ষা হবে।`,
                `Each day ${dailyTarget} items come from one topic, followed by a same-day exam on those items.`
              )}
            </p>
          </div>

          {/* Total Days */}
          <div>
            <label className="mb-2 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
              <span>{t(lang, "সম্পূর্ণ করার মোট দিন", "Total Days to Complete")}</span>
              <span className="font-semibold text-teal-700 dark:text-teal-300">
                {formatNumber(totalDays, lang)} {t(lang, "দিন", "days")}
              </span>
            </label>
            <input
              type="range"
              min={15}
              max={365}
              step={5}
              value={totalDays}
              onChange={(e) => setTotalDays(Number(e.target.value))}
              className="w-full accent-teal-600"
            />
            <div className="mt-2 flex items-center gap-2">
              <input
                type="number"
                min={7}
                max={730}
                value={totalDays}
                onChange={(e) => setTotalDays(Number(e.target.value))}
                className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setTotalDays(feasibility.recommendedDaysAtTarget)}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                {t(
                  lang,
                  `প্রস্তাবিত: ${formatNumber(feasibility.recommendedDaysAtTarget, lang)} দিন`,
                  `Suggested: ${feasibility.recommendedDaysAtTarget} days`
                )}
              </button>
            </div>
          </div>

          {/* Start Date & Optional Reminder */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                <Calendar className="h-4 w-4 text-slate-400" />
                {t(lang, "শুরুর তারিখ", "Start Date")}
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                <Clock className="h-4 w-4 text-slate-400" />
                {t(lang, "রিমাইন্ডার (ঐচ্ছিক)", "Reminder (optional)")}
              </label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Feasibility Analysis Box */}
          <div
            className={`rounded-2xl border p-4 text-sm ${
              feasibility.isUnrealistic
                ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                : feasibility.isTight
                ? "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200"
                : "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feasibility.isUnrealistic ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              <div className="space-y-1">
                <p className="font-semibold">
                  {feasibility.isUnrealistic
                    ? t(lang, "সতর্কতা: লক্ষ্যটি বাস্তবসম্মত নয়", "Warning: Target may be unrealistic")
                    : feasibility.isTight
                    ? t(lang, "লক্ষ্যটি কিছুটা চ্যালেঞ্জিং", "Target is slightly ambitious")
                    : t(lang, "চমৎকার ও বাস্তবসম্মত পরিকল্পনা!", "Great, realistic study plan!")}
                </p>
                <p className="opacity-90">
                  {t(
                    lang,
                    `প্রতি ৭ দিনে ৫ দিন নতুন শেখা ও ২ দিন সম্মিলিত/সাপ্তাহিক পরীক্ষা ধরে মোট শেখার দিন ≈ ${formatNumber(
                      feasibility.learnDays,
                      lang
                    )} দিন। প্রয়োজনীয় গতি: প্রতিদিন প্রায় ${formatNumber(
                      feasibility.requiredDaily,
                      lang
                    )}টি আইটেম।`,
                    `With ~5 learn days + 2 cumulative/weekly exam days per week (${feasibility.learnDays} learn days), you need ~${feasibility.requiredDaily} new items per learn day.`
                  )}
                </p>
                {feasibility.isUnrealistic && (
                  <p className="font-medium">
                    {t(
                      lang,
                      `পরামর্শ: দৈনিক ${formatNumber(dailyTarget, lang)}টি করে পড়তে ${formatNumber(
                        feasibility.recommendedDaysAtTarget,
                        lang
                      )} দিন বেছে নিন।`,
                      `Suggestion: Choose ${feasibility.recommendedDaysAtTarget} days to comfortably finish at ${dailyTarget} items/day.`
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-2xl bg-teal-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            {isFirstVisit
              ? t(lang, "শেখা শুরু করুন", "Start My BCS Plan")
              : t(lang, "লক্ষ্য সংরক্ষণ করুন (অগ্রগতি নিরাপদ থাকবে)", "Save Goal (Progress Preserved)")}
          </button>
        </form>
      </div>
    </div>
  );
}
