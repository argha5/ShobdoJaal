import { ItemProgress, LearningStatus, StudyGoal, StudyItem } from "./types";

export const DEFAULT_EASE_FACTOR = 2.5;
export const MIN_EASE_FACTOR = 1.3;

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function createInitialProgress(itemId: string): ItemProgress {
  return {
    itemId,
    status: "new",
    easeFactor: DEFAULT_EASE_FACTOR,
    intervalDays: 0,
    repetitions: 0,
    lapseCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    priority: 0,
    lastReviewedAt: null,
    nextReviewAt: null,
    firstLearnedAt: null,
    learnedDayNumber: null,
    sessionIdsSeen: [],
  };
}

/**
 * Returns the current 1-based plan day accounting for paused days.
 */
export function getCurrentPlanDay(goal: StudyGoal, todayStr = getTodayISO()): number {
  const start = new Date(`${goal.startDate}T00:00:00`);
  const today = new Date(`${todayStr}T00:00:00`);
  const diffMs = today.getTime() - start.getTime();
  const rawDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, rawDays - (goal.totalPausedDays || 0));
}

/**
 * Cycle logic:
 * Day 1: Learn Set 1
 * Day 2: Learn Set 2 + review difficult from Day 1
 * Day 3: Cumulative Test (Set 1 + Set 2) + scheduled revisions
 * Day 4: Learn Set 3
 * Day 5: Learn Set 4
 * Day 6: Cumulative Test (Set 3 + Set 4) + scheduled revisions
 * Day 7: Weekly Revision Test + scheduled revisions
 */
export type DayActivityType = "learn" | "two_day_test" | "weekly_test";

export interface ScheduleDayInfo {
  planDay: number;
  activity: DayActivityType;
  setNumber: number | null; // Which 1-based set to learn on learn days
  testSetNumbers: number[]; // Which sets to include on cumulative test days
}

export function getScheduleForDay(planDay: number): ScheduleDayInfo {
  if (planDay > 0 && planDay % 7 === 0) {
    return {
      planDay,
      activity: "weekly_test",
      setNumber: null,
      testSetNumbers: [],
    };
  }
  if (planDay > 0 && planDay % 3 === 0) {
    // Every 3rd day is a 2-day cumulative test
    const completedLearnDaysBefore = countLearnDaysBefore(planDay);
    const prevSet = Math.max(1, completedLearnDaysBefore - 1);
    const lastSet = Math.max(1, completedLearnDaysBefore);
    return {
      planDay,
      activity: "two_day_test",
      setNumber: null,
      testSetNumbers: prevSet === lastSet ? [lastSet] : [prevSet, lastSet],
    };
  }
  const setNumber = countLearnDaysBefore(planDay) + 1;
  return {
    planDay,
    activity: "learn",
    setNumber,
    testSetNumbers: [],
  };
}

function countLearnDaysBefore(planDay: number): number {
  let count = 0;
  for (let d = 1; d < planDay; d++) {
    if (d % 7 !== 0 && d % 3 !== 0) count++;
  }
  return count;
}

/**
 * Computes realistic schedule feasibility for Goal Setup.
 */
export function calculateGoalFeasibility(totalItems: number, totalDays: number, dailyTarget: number) {
  const safeDays = Math.max(1, totalDays);
  // Out of every 7 days: ~2 cumulative test days, 1 weekly test day => ~4-5 learn days per 7 days
  // Using 5 learn days per 7-day cycle gives a practical realistic estimate
  const learnDays = Math.max(1, Math.floor((safeDays * 5) / 7) + (safeDays % 7 > 0 ? Math.min(2, safeDays % 7) : 0));
  const requiredDaily = Math.ceil(totalItems / learnDays);
  const itemsCoveredAtTarget = learnDays * dailyTarget;
  const recommendedDaysAtTarget = Math.ceil(totalItems / Math.max(1, dailyTarget) * (7 / 5));

  const isUnrealistic = requiredDaily > 50 || (dailyTarget < requiredDaily && safeDays < recommendedDaysAtTarget * 0.85);
  const isTight = !isUnrealistic && requiredDaily > dailyTarget;

  return {
    learnDays,
    requiredDaily,
    itemsCoveredAtTarget,
    recommendedDaysAtTarget,
    isUnrealistic,
    isTight,
  };
}

/**
 * SM-2 inspired spaced repetition update.
 * quality:
 *  - 0: "I Don't Know" (forgot / wrong)
 *  - 3: "Hard / Good" ("I Know It" - standard recall)
 *  - 5: "Easy" (instant confident recall)
 *
 * Mastery rule:
 * An item ONLY becomes `mastered` after >= 3 consecutive successful recalls
 * across at least 2 distinct calendar days AND intervalDays >= 14.
 */
export function applySRSReview(
  current: ItemProgress | undefined,
  itemId: string,
  quality: 0 | 3 | 5,
  planDay: number,
  nowDate = new Date()
): ItemProgress {
  const prev = current ? { ...current, sessionIdsSeen: [...(current.sessionIdsSeen || [])] } : createInitialProgress(itemId);
  const todayStr = nowDate.toISOString().slice(0, 10);
  const nowISO = nowDate.toISOString();

  if (!prev.firstLearnedAt) {
    prev.firstLearnedAt = nowISO;
    prev.learnedDayNumber = planDay;
  }

  if (!prev.sessionIdsSeen.includes(todayStr)) {
    prev.sessionIdsSeen.push(todayStr);
  }

  if (quality === 0) {
    // Forgot / Incorrect answer
    prev.incorrectCount += 1;
    prev.lapseCount += 1;
    prev.repetitions = 0;
    prev.intervalDays = 0; // Bring back immediately / tomorrow
    prev.easeFactor = Math.max(MIN_EASE_FACTOR, Number((prev.easeFactor - 0.2).toFixed(2)));
    prev.priority = Math.min(100, prev.priority + 20);
    prev.status = "needs_revision";
    prev.lastReviewedAt = nowISO;
    // Schedule retry in 10 minutes (or next session)
    const next = new Date(nowDate.getTime() + 10 * 60 * 1000);
    prev.nextReviewAt = next.toISOString();
    return prev;
  }

  // Correct answer (quality 3 or 5)
  prev.correctCount += 1;
  prev.priority = Math.max(0, prev.priority - 10);

  // Determine whether this counts as a new session repetition
  const lastDay = prev.lastReviewedAt ? prev.lastReviewedAt.slice(0, 10) : null;
  const isNewDay = lastDay !== todayStr;

  if (prev.repetitions === 0) {
    prev.repetitions = 1;
    prev.intervalDays = quality === 5 ? 3 : 1;
  } else if (isNewDay || prev.intervalDays === 0) {
    prev.repetitions += 1;
    if (prev.repetitions === 2) {
      prev.intervalDays = quality === 5 ? 7 : 4;
    } else if (prev.repetitions === 3) {
      prev.intervalDays = quality === 5 ? 16 : 10;
    } else {
      prev.intervalDays = Math.round(prev.intervalDays * prev.easeFactor * (quality === 5 ? 1.2 : 1));
    }
  } else {
    // Same-day reinforcement: keep status moving toward learning/almost_mastered but never instant-master
    if (prev.intervalDays < 1) prev.intervalDays = 1;
  }

  // Update SM-2 ease factor
  const efDelta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  prev.easeFactor = Math.max(MIN_EASE_FACTOR, Number((prev.easeFactor + efDelta).toFixed(2)));

  // Determine status strictly
  const distinctDays = prev.sessionIdsSeen.length;
  if (prev.repetitions >= 3 && distinctDays >= 2 && prev.intervalDays >= 14) {
    prev.status = "mastered";
  } else if (prev.repetitions >= 2 && prev.intervalDays >= 4) {
    prev.status = "almost_mastered";
  } else {
    prev.status = "learning";
  }

  prev.lastReviewedAt = nowISO;
  const next = new Date(nowDate.getTime() + prev.intervalDays * 24 * 60 * 60 * 1000);
  prev.nextReviewAt = next.toISOString();
  return prev;
}

export function isDueForRevision(p: ItemProgress | undefined, now = new Date()): boolean {
  if (!p || p.status === "new") return false;
  if (p.status === "needs_revision") return true;
  if (!p.nextReviewAt) return true;
  return new Date(p.nextReviewAt).getTime() <= now.getTime();
}

export function getStatusCounts(items: StudyItem[], progress: Record<string, ItemProgress>) {
  const counts: Record<LearningStatus, number> = {
    new: 0,
    learning: 0,
    needs_revision: 0,
    almost_mastered: 0,
    mastered: 0,
  };
  for (const item of items) {
    const p = progress[item.id];
    const st: LearningStatus = p?.status || "new";
    counts[st]++;
  }
  return counts;
}

export function getStreakDays(dailyLogs: Record<string, { newLearned: number; reviewed: number; examsCompleted: number }>): number {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const log = dailyLogs[key];
    const active = log && (log.newLearned > 0 || log.reviewed > 0 || log.examsCompleted > 0);
    if (active) {
      streak++;
    } else if (i === 0) {
      // Allow today not started yet without breaking yesterday's streak
      continue;
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Generates MCQ options for an item: uses source options if available,
 * otherwise builds 3 smart distractors from the same topic.
 */
export function buildMcqOptions(item: StudyItem, pool: StudyItem[]): { answer: string; options: string[] } {
  const correctAnswer = getPrimaryAnswer(item);
  if (item.options && item.options.length >= 2) {
    const opts = Array.from(new Set(item.options));
    if (!opts.includes(correctAnswer)) opts[0] = correctAnswer;
    return { answer: correctAnswer, options: shuffle(opts) };
  }

  const sameTopic = pool.filter(
    (other) => other.id !== item.id && other.topicId === item.topicId
  );
  const candidates = (sameTopic.length >= 10 ? sameTopic : pool.filter((o) => o.id !== item.id))
    .map((o) => getPrimaryAnswer(o))
    .filter((ans) => ans && ans.trim().length > 0 && ans.trim() !== correctAnswer.trim());

  const uniqueCandidates = Array.from(new Set(candidates));
  const distractors: string[] = [];
  const shuffledPool = shuffle(uniqueCandidates);
  for (const c of shuffledPool) {
    if (distractors.length >= 3) break;
    distractors.push(c);
  }

  return {
    answer: correctAnswer,
    options: shuffle([correctAnswer, ...distractors]),
  };
}

export function getPrimaryAnswer(item: StudyItem): string {
  if (item.subject === "bengali") {
    return item.bengaliMeaning || item.englishMeaning || item.explanation || "—";
  }
  if (item.bengaliMeaning && item.englishMeaning) {
    return `${item.bengaliMeaning} — ${item.englishMeaning}`;
  }
  return item.bengaliMeaning || item.englishMeaning || item.explanation || "—";
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
