"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import datasetRaw from "@/data/study-data.json";
import {
  AppState,
  ExamAttempt,
  ItemProgress,
  Language,
  StudyDataset,
  StudyGoal,
  StudyItem,
  ThemeMode,
  TopicMeta,
} from "@/lib/types";
import { applySRSReview, getCurrentPlanDay, getTodayISO } from "@/lib/srs";
import { getDefaultAppState, loadAppState, mergeActiveItems, saveAppState } from "@/lib/storage";

const dataset = datasetRaw as unknown as StudyDataset;

interface AppContextValue {
  hydrated: boolean;
  state: AppState;
  topics: TopicMeta[];
  datasetMetadata: StudyDataset["metadata"];
  allItems: StudyItem[]; // deduplicated & non-deleted (for learning)
  allItemsIncludingDuplicates: StudyItem[]; // for library management
  planDay: number;
  todayISO: string;
  setGoal: (goal: Partial<StudyGoal> & { isConfigured?: boolean }) => void;
  togglePausePlan: () => void;
  recordReview: (itemId: string, quality: 0 | 3 | 5, isNewItem?: boolean) => ItemProgress;
  markBatchStudied: (items: StudyItem[]) => void;
  submitExam: (attempt: Omit<ExamAttempt, "id" | "submittedAt">) => ExamAttempt;
  addCustomItem: (item: Omit<StudyItem, "id" | "isCustom">) => void;
  updateItem: (itemId: string, patch: Partial<StudyItem>) => void;
  deleteItem: (itemId: string) => void;
  restartTopicProgress: (topicId: string) => void;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  exportBackup: () => string;
  importBackup: (json: string) => { ok: boolean; error?: string };
  resetAllProgress: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => getDefaultAppState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loaded = loadAppState();
    setState(loaded);
    setHydrated(true);
  }, []);

  // Persist on every state change after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
  }, [state, hydrated]);

  // Apply dark mode class to <html>
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    if (state.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [state.theme, hydrated]);

  const allItemsIncludingDuplicates = useMemo(
    () =>
      mergeActiveItems(
        dataset.items,
        state.customItems,
        state.editedItems,
        state.deletedItemIds
      ),
    [state.customItems, state.editedItems, state.deletedItemIds]
  );

  // Active study items exclude auto-flagged duplicates so the learner never wastes time repeating them
  const allItems = useMemo(
    () => allItemsIncludingDuplicates.filter((it) => !it.isDuplicate),
    [allItemsIncludingDuplicates]
  );

  const todayISO = getTodayISO();
  const planDay = useMemo(() => getCurrentPlanDay(state.goal, todayISO), [state.goal, todayISO]);

  const setGoal = useCallback((patch: Partial<StudyGoal> & { isConfigured?: boolean }) => {
    setState((prev) => ({
      ...prev,
      goal: { ...prev.goal, ...patch },
    }));
  }, []);

  const togglePausePlan = useCallback(() => {
    setState((prev) => {
      const today = getTodayISO();
      if (!prev.goal.isPaused) {
        return {
          ...prev,
          goal: { ...prev.goal, isPaused: true, pausedAt: today },
        };
      }
      // Resuming: add elapsed paused days
      let addedPaused = 0;
      if (prev.goal.pausedAt) {
        const start = new Date(`${prev.goal.pausedAt}T00:00:00`);
        const end = new Date(`${today}T00:00:00`);
        addedPaused = Math.max(0, Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
      }
      return {
        ...prev,
        goal: {
          ...prev.goal,
          isPaused: false,
          pausedAt: null,
          totalPausedDays: (prev.goal.totalPausedDays || 0) + addedPaused,
        },
      };
    });
  }, []);

  const recordReview = useCallback(
    (itemId: string, quality: 0 | 3 | 5, isNewItem = false): ItemProgress => {
      let updatedProgress!: ItemProgress;
      setState((prev) => {
        const current = prev.progress[itemId];
        const wasNew = !current || current.status === "new";
        updatedProgress = applySRSReview(current, itemId, quality, getCurrentPlanDay(prev.goal));

        const today = getTodayISO();
        const existingLog = prev.dailyLogs[today] || {
          date: today,
          newLearned: 0,
          reviewed: 0,
          correct: 0,
          incorrect: 0,
          examsCompleted: 0,
        };

        const prevStudied = Array.isArray(existingLog.studiedItemIds) ? existingLog.studiedItemIds : [];
        const studiedItemIds = prevStudied.includes(itemId) ? prevStudied : [...prevStudied, itemId];
        const studiedItem = dataset.items.find((it) => it.id === itemId) || prev.customItems.find((it) => it.id === itemId);

        const nextLog = {
          ...existingLog,
          newLearned: existingLog.newLearned + (wasNew || isNewItem ? (wasNew ? 1 : 0) : 0),
          reviewed: existingLog.reviewed + (!wasNew ? 1 : 0),
          correct: existingLog.correct + (quality > 0 ? 1 : 0),
          incorrect: existingLog.incorrect + (quality === 0 ? 1 : 0),
          studiedItemIds,
          studiedTopicId: studiedItem?.topicId || existingLog.studiedTopicId,
        };

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [itemId]: updatedProgress,
          },
          dailyLogs: {
            ...prev.dailyLogs,
            [today]: nextLog,
          },
        };
      });
      return updatedProgress;
    },
    []
  );

  const markBatchStudied = useCallback((items: StudyItem[]) => {
    if (items.length === 0) return;
    setState((prev) => {
      const today = getTodayISO();
      const currentDay = getCurrentPlanDay(prev.goal);
      const existingLog = prev.dailyLogs[today] || {
        date: today,
        newLearned: 0,
        reviewed: 0,
        correct: 0,
        incorrect: 0,
        examsCompleted: 0,
        studiedItemIds: [],
      };
      const nextProgress = { ...prev.progress };
      const prevStudied = Array.isArray(existingLog.studiedItemIds) ? existingLog.studiedItemIds : [];
      const studiedSet = new Set(prevStudied);
      let newlyLearnedCount = 0;

      for (const item of items) {
        studiedSet.add(item.id);
        const cur = nextProgress[item.id];
        if (!cur || cur.status === "new") {
          nextProgress[item.id] = applySRSReview(cur, item.id, 3, currentDay);
          newlyLearnedCount += 1;
        }
      }

      return {
        ...prev,
        progress: nextProgress,
        dailyLogs: {
          ...prev.dailyLogs,
          [today]: {
            ...existingLog,
            newLearned: existingLog.newLearned + newlyLearnedCount,
            studiedItemIds: Array.from(studiedSet),
            studiedTopicId: items[0]?.topicId || existingLog.studiedTopicId,
          },
        },
      };
    });
  }, []);

  const submitExam = useCallback((attempt: Omit<ExamAttempt, "id" | "submittedAt">): ExamAttempt => {
    const fullAttempt: ExamAttempt = {
      ...attempt,
      id: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      submittedAt: new Date().toISOString(),
    };
    setState((prev) => {
      const today = getTodayISO();
      const existingLog = prev.dailyLogs[today] || {
        date: today,
        newLearned: 0,
        reviewed: 0,
        correct: 0,
        incorrect: 0,
        examsCompleted: 0,
      };
      // Also update SRS for every base item answered in the exam
      const nextProgress = { ...prev.progress };
      const currentDay = getCurrentPlanDay(prev.goal);
      let examCorrect = 0;
      let examIncorrect = 0;
      const itemStats = new Map<string, { correct: number; total: number }>();

      for (const [qKey, ans] of Object.entries(attempt.answers)) {
        if (ans.isCorrect) examCorrect++;
        else examIncorrect++;
        const baseItemId = qKey.split("__syn_")[0];
        const stat = itemStats.get(baseItemId) || { correct: 0, total: 0 };
        stat.total += 1;
        if (ans.isCorrect) stat.correct += 1;
        itemStats.set(baseItemId, stat);
      }

      for (const [baseItemId, stat] of itemStats.entries()) {
        const passed = stat.correct === stat.total || stat.correct / stat.total >= 0.8;
        const quality: 0 | 3 | 5 = passed ? 3 : 0;
        nextProgress[baseItemId] = applySRSReview(nextProgress[baseItemId], baseItemId, quality, currentDay);
      }

      return {
        ...prev,
        progress: nextProgress,
        examAttempts: [fullAttempt, ...prev.examAttempts],
        dailyLogs: {
          ...prev.dailyLogs,
          [today]: {
            ...existingLog,
            reviewed: existingLog.reviewed + examCorrect + examIncorrect,
            correct: existingLog.correct + examCorrect,
            incorrect: existingLog.incorrect + examIncorrect,
            examsCompleted: existingLog.examsCompleted + 1,
          },
        },
      };
    });
    return fullAttempt;
  }, []);

  const addCustomItem = useCallback((item: Omit<StudyItem, "id" | "isCustom">) => {
    const newItem: StudyItem = {
      ...item,
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      isCustom: true,
    };
    setState((prev) => ({
      ...prev,
      customItems: [newItem, ...prev.customItems],
    }));
  }, []);

  const updateItem = useCallback((itemId: string, patch: Partial<StudyItem>) => {
    setState((prev) => ({
      ...prev,
      editedItems: {
        ...prev.editedItems,
        [itemId]: { ...(prev.editedItems[itemId] || {}), ...patch },
      },
    }));
  }, []);

  const deleteItem = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      deletedItemIds: Array.from(new Set([...prev.deletedItemIds, itemId])),
    }));
  }, []);

  const restartTopicProgress = useCallback(
    (topicId: string) => {
      const topicItemIds = new Set(allItemsIncludingDuplicates.filter((i) => i.topicId === topicId).map((i) => i.id));
      setState((prev) => {
        const nextProgress = { ...prev.progress };
        for (const id of topicItemIds) {
          delete nextProgress[id];
        }
        return { ...prev, progress: nextProgress };
      });
    },
    [allItemsIncludingDuplicates]
  );

  const setLanguage = useCallback((language: Language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const exportBackup = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importBackup = useCallback((json: string) => {
    try {
      const parsed = JSON.parse(json) as Partial<AppState>;
      if (!parsed || typeof parsed !== "object" || !parsed.goal) {
        return { ok: false, error: "Invalid backup format" };
      }
      const defaults = getDefaultAppState();
      setState({
        ...defaults,
        ...parsed,
        goal: { ...defaults.goal, ...parsed.goal },
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Parse error" };
    }
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({
      ...getDefaultAppState(),
      goal: { ...prev.goal, startDate: getTodayISO() },
      language: prev.language,
      theme: prev.theme,
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      state,
      topics: dataset.topics,
      datasetMetadata: dataset.metadata,
      allItems,
      allItemsIncludingDuplicates,
      planDay,
      todayISO,
      setGoal,
      togglePausePlan,
      recordReview,
      markBatchStudied,
      submitExam,
      addCustomItem,
      updateItem,
      deleteItem,
      restartTopicProgress,
      setLanguage,
      setTheme,
      exportBackup,
      importBackup,
      resetAllProgress,
    }),
    [
      hydrated,
      state,
      allItems,
      allItemsIncludingDuplicates,
      planDay,
      todayISO,
      setGoal,
      togglePausePlan,
      recordReview,
      markBatchStudied,
      submitExam,
      addCustomItem,
      updateItem,
      deleteItem,
      restartTopicProgress,
      setLanguage,
      setTheme,
      exportBackup,
      importBackup,
      resetAllProgress,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
