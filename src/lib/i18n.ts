import { Language, LearningStatus } from "./types";

export const STATUS_LABELS: Record<LearningStatus, { bn: string; en: string; colorClass: string; badgeClass: string }> = {
  new: {
    bn: "নতুন",
    en: "New",
    colorClass: "text-slate-600 dark:text-slate-300",
    badgeClass: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
  learning: {
    bn: "শেখা হচ্ছে",
    en: "Learning",
    colorClass: "text-blue-600 dark:text-blue-400",
    badgeClass: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  },
  needs_revision: {
    bn: "রিভিশন দরকার",
    en: "Needs Revision",
    colorClass: "text-amber-600 dark:text-amber-400",
    badgeClass: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  almost_mastered: {
    bn: "প্রায় আয়ত্তে",
    en: "Almost Mastered",
    colorClass: "text-indigo-600 dark:text-indigo-400",
    badgeClass: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  },
  mastered: {
    bn: "আয়ত্ত হয়েছে",
    en: "Mastered",
    colorClass: "text-emerald-600 dark:text-emerald-400",
    badgeClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
};

export function t(lang: Language, bn: string, en: string): string {
  return lang === "bn" ? bn : en;
}

export function formatNumber(n: number, lang: Language): string {
  if (lang === "en") return String(n);
  const digits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(n).replace(/\d/g, (d) => digits[Number(d)]);
}
