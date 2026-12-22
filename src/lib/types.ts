export type Language = "bn" | "en";
export type ThemeMode = "light" | "dark";

export type Subject = "english" | "bengali";

export type ItemType =
  | "idiom"
  | "proverb"
  | "one_word"
  | "vocab"
  | "synonym"
  | "antonym"
  | "preposition"
  | "mcq"
  | "bengali_ek_kothay"
  | "bengali_bagdhara"
  | "bengali_somarthok"
  | "bengali_biporit"
  | "bengali_banan"
  | "bengali_somoccharito"
  | "bengali_paribhashik"
  | "other";

export type LearningStatus =
  | "new"
  | "learning"
  | "needs_revision"
  | "almost_mastered"
  | "mastered";

export interface TopicMeta {
  id: string;
  nameBn: string;
  nameEn: string;
  subject: Subject;
  descriptionBn: string;
  descriptionEn: string;
  color: string;
}

export interface StudyItem {
  id: string;
  topicId: string;
  subject: Subject;
  itemType: ItemType;
  term: string;
  bengaliMeaning: string;
  englishMeaning: string;
  example: string;
  examTag: string;
  options: string[];
  explanation: string;
  sourceImage: string;
  sourcePage: string;
  unclear: boolean;
  isDuplicate?: boolean;
  duplicateOf?: string;
  isCustom?: boolean;
  subCategory?: string;
}

export interface ItemProgress {
  itemId: string;
  status: LearningStatus;
  easeFactor: number; // SM-2 ease factor, default 2.5
  intervalDays: number; // days until next review
  repetitions: number; // consecutive successful recalls across separate sessions
  lapseCount: number; // times forgotten
  correctCount: number;
  incorrectCount: number;
  priority: number; // higher = more urgent revision
  lastReviewedAt: string | null; // ISO timestamp
  nextReviewAt: string | null; // ISO timestamp
  firstLearnedAt: string | null; // ISO timestamp
  learnedDayNumber: number | null; // day index (1-based) when first learned
  sessionIdsSeen: string[]; // track distinct session dates for true mastery
}

export interface StudyGoal {
  totalDays: number;
  dailyTarget: number; // 20, 30, 40, or custom
  startDate: string; // YYYY-MM-DD
  reminderTime: string; // HH:mm or ""
  isPaused: boolean;
  pausedAt: string | null;
  totalPausedDays: number;
  isConfigured: boolean;
  activeTopicId?: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  newLearned: number;
  reviewed: number;
  correct: number;
  incorrect: number;
  examsCompleted: number;
  studiedItemIds?: string[];
  studiedTopicId?: string;
}

export type ExamType =
  | "daily"
  | "two_day_cumulative"
  | "weekly"
  | "topic"
  | "final";

export interface ExamAttempt {
  id: string;
  examType: ExamType;
  title: string;
  topicId?: string;
  dayNumber?: number;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  itemIds: string[];
  answers: Record<string, { selected: string; correct: string; isCorrect: boolean }>;
  submittedAt: string;
}

export interface AppState {
  goal: StudyGoal;
  progress: Record<string, ItemProgress>;
  dailyLogs: Record<string, DailyLog>;
  examAttempts: ExamAttempt[];
  customItems: StudyItem[];
  editedItems: Record<string, Partial<StudyItem>>;
  deletedItemIds: string[];
  language: Language;
  theme: ThemeMode;
}

export interface StudyDatasetMetadata {
  totalSourceImages: number;
  processedImages: number;
  rawExtractedItems: number;
  uniqueItems: number;
  duplicateCount: number;
  unclearCount: number;
  generatedAt: string;
}

export interface StudyDataset {
  metadata: StudyDatasetMetadata;
  topics: TopicMeta[];
  items: StudyItem[];
}
