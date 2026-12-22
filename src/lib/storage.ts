import { AppState, StudyGoal, StudyItem } from "./types";
import { getTodayISO } from "./srs";

const STORAGE_KEY = "shobdojaal_state_v1";

export function getDefaultGoal(): StudyGoal {
  return {
    totalDays: 100,
    dailyTarget: 40,
    startDate: getTodayISO(),
    reminderTime: "20:00",
    isPaused: false,
    pausedAt: null,
    totalPausedDays: 0,
    isConfigured: false,
    activeTopicId: "",
  };
}

export function getDefaultAppState(): AppState {
  return {
    goal: getDefaultGoal(),
    progress: {},
    dailyLogs: {},
    examAttempts: [],
    customItems: [],
    editedItems: {},
    deletedItemIds: [],
    language: "bn",
    theme: "light",
  };
}

export function loadAppState(): AppState {
  if (typeof window === "undefined") return getDefaultAppState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = getDefaultAppState();
    return {
      ...defaults,
      ...parsed,
      goal: { ...defaults.goal, ...(parsed.goal || {}) },
      progress: parsed.progress || {},
      dailyLogs: parsed.dailyLogs || {},
      examAttempts: Array.isArray(parsed.examAttempts) ? parsed.examAttempts : [],
      customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
      editedItems: parsed.editedItems || {},
      deletedItemIds: Array.isArray(parsed.deletedItemIds) ? parsed.deletedItemIds : [],
    };
  } catch {
    return getDefaultAppState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Failed to persist ShobdoJaal state:", err);
  }
}

export function mergeActiveItems(
  baseItems: StudyItem[],
  customItems: StudyItem[],
  editedItems: Record<string, Partial<StudyItem>>,
  deletedItemIds: string[]
): StudyItem[] {
  const deletedSet = new Set(deletedItemIds);
  const result: StudyItem[] = [];

  for (const item of baseItems) {
    if (deletedSet.has(item.id)) continue;
    const patch = editedItems[item.id];
    result.push(patch ? { ...item, ...patch } : item);
  }
  for (const item of customItems) {
    if (deletedSet.has(item.id)) continue;
    const patch = editedItems[item.id];
    result.push(patch ? { ...item, ...patch } : item);
  }
  return result;
}
