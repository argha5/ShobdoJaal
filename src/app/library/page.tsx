"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Cloud,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { StudyItem } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatNumber, STATUS_LABELS, t } from "@/lib/i18n";

function LibraryContent() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get("filter") || "all";

  const {
    state,
    topics,
    datasetMetadata,
    allItemsIncludingDuplicates,
    addCustomItem,
    updateItem,
    deleteItem,
    exportBackup,
    importBackup,
  } = useApp();
  const lang = state.language;

  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("all");
  const [flagFilter, setFlagFilter] = useState<"all" | "unclear" | "duplicates" | "custom">(
    initialFilter === "unclear" ? "unclear" : "all"
  );
  const [page, setPage] = useState(1);
  const pageSize = 30;

  const [editingItem, setEditingItem] = useState<StudyItem | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const [formState, setFormState] = useState({
    topicId: topics[0]?.id || "idioms-phrases",
    term: "",
    bengaliMeaning: "",
    englishMeaning: "",
    example: "",
    examTag: "",
    explanation: "",
    unclear: false,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItemsIncludingDuplicates.filter((it) => {
      if (topicFilter !== "all" && it.topicId !== topicFilter) return false;
      if (flagFilter === "unclear" && !it.unclear) return false;
      if (flagFilter === "duplicates" && !it.isDuplicate) return false;
      if (flagFilter === "custom" && !it.isCustom) return false;
      if (q) {
        const hay = `${it.term} ${it.bengaliMeaning} ${it.englishMeaning} ${it.examTag} ${it.sourceImage}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItemsIncludingDuplicates, topicFilter, flagFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openEdit = (item: StudyItem) => {
    setEditingItem(item);
    setCreatingNew(false);
    setFormState({
      topicId: item.topicId,
      term: item.term,
      bengaliMeaning: item.bengaliMeaning,
      englishMeaning: item.englishMeaning,
      example: item.example,
      examTag: item.examTag,
      explanation: item.explanation,
      unclear: item.unclear,
    });
  };

  const openCreate = () => {
    setEditingItem(null);
    setCreatingNew(true);
    setFormState({
      topicId: topics[0]?.id || "idioms-phrases",
      term: "",
      bengaliMeaning: "",
      englishMeaning: "",
      example: "",
      examTag: "",
      explanation: "",
      unclear: false,
    });
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.term.trim()) return;
    const tp = topics.find((x) => x.id === formState.topicId);
    if (editingItem) {
      updateItem(editingItem.id, {
        ...formState,
        subject: tp?.subject || editingItem.subject,
        unclear: formState.unclear,
      });
    } else {
      addCustomItem({
        topicId: formState.topicId,
        subject: tp?.subject || "english",
        itemType: "other",
        term: formState.term,
        bengaliMeaning: formState.bengaliMeaning,
        englishMeaning: formState.englishMeaning,
        example: formState.example,
        examTag: formState.examTag,
        options: [],
        explanation: formState.explanation,
        sourceImage: "Manual Entry",
        sourcePage: "",
        unclear: false,
      });
    }
    setEditingItem(null);
    setCreatingNew(false);
  };

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shobdojaal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage(t(lang, "ব্যাকআপ ডাউনলোড হয়েছে!", "Backup downloaded!"));
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackup(String(reader.result || ""));
      setBackupMessage(
        res.ok
          ? t(lang, "ব্যাকআপ সফলভাবে রিস্টোর হয়েছে!", "Backup restored successfully!")
          : `Error: ${res.error}`
      );
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t(lang, "স্টাডি ম্যাটেরিয়াল ডাটাবেস", "Study Material Library")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t(
              lang,
              `মোট ${formatNumber(datasetMetadata.rawExtractedItems, lang)} এন্ট্রি • ডুপ্লিকেট: ${formatNumber(
                datasetMetadata.duplicateCount,
                lang
              )} • অস্পষ্ট: ${formatNumber(datasetMetadata.unclearCount, lang)}`,
              `${datasetMetadata.rawExtractedItems} extracted entries • ${datasetMetadata.duplicateCount} duplicates flagged • ${datasetMetadata.unclearCount} unclear`
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            {t(lang, "ব্যাকআপ", "Export")}
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <Upload className="h-3.5 w-3.5" />
            {t(lang, "ইমপোর্ট", "Import")}
            <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
          </label>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
          >
            <Plus className="h-3.5 w-3.5" />
            {t(lang, "নতুন যোগ করুন", "Add Entry")}
          </button>
        </div>
      </div>

      {/* Sync status note */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Cloud className={`h-4 w-4 ${isSupabaseConfigured ? "text-emerald-500" : "text-slate-400"}`} />
          <span>
            {isSupabaseConfigured
              ? t(lang, "Supabase ক্লাউড ডাটাবেস সংযুক্ত", "Supabase cloud database connected")
              : t(
                  lang,
                  "লোকাল পারসিস্টেন্ট মোডে সংরক্ষিত (ব্রাউজার রিফ্রেশে হারাবে না)। ক্রস-ডিভাইস সিঙ্কের জন্য Supabase env সেট করুন।",
                  "Saved in persistent local storage. Configure Supabase env vars for cross-device cloud sync."
                )}
          </span>
        </div>
        {backupMessage && <span className="font-semibold text-teal-700 dark:text-teal-400">{backupMessage}</span>}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t(lang, "শব্দ, অর্থ বা ছবি খুঁজুন...", "Search term, meaning, or source image...")}
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={topicFilter}
          onChange={(e) => {
            setTopicFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="all">{t(lang, "সব টপিক", "All Topics")}</option>
          {topics.map((tp) => (
            <option key={tp.id} value={tp.id}>
              {t(lang, tp.nameBn, tp.nameEn)}
            </option>
          ))}
        </select>
        <select
          value={flagFilter}
          onChange={(e) => {
            setFlagFilter(e.target.value as "all" | "unclear" | "duplicates" | "custom");
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="all">{t(lang, "সব এন্ট্রি", "All Entries")}</option>
          <option value="unclear">{t(lang, "অস্পষ্ট (যাচাই দরকার)", "Unclear (Needs Review)")}</option>
          <option value="duplicates">{t(lang, "ডুপ্লিকেট চিহ্নিত", "Flagged Duplicates")}</option>
          <option value="custom">{t(lang, "ম্যানুয়ালি যোগ করা", "Custom Added")}</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">{t(lang, "শব্দ / প্রশ্ন", "Term / Question")}</th>
                <th className="px-4 py-3">{t(lang, "অর্থ / উত্তর", "Meaning / Answer")}</th>
                <th className="px-4 py-3">{t(lang, "অবস্থা", "Status")}</th>
                <th className="px-4 py-3">{t(lang, "উৎস", "Source")}</th>
                <th className="px-4 py-3 text-right">{t(lang, "অ্যাকশন", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginated.map((it) => {
                const st = state.progress[it.id]?.status || "new";
                const meta = STATUS_LABELS[st];
                return (
                  <tr key={it.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="bengali-text max-w-xs px-4 py-3 font-medium text-slate-900 dark:text-white">
                      <div>{it.term}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {it.unclear && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <AlertTriangle className="h-2.5 w-2.5" /> Review
                          </span>
                        )}
                        {it.isDuplicate && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                            Duplicate
                          </span>
                        )}
                        {it.examTag && (
                          <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                            {it.examTag}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="bengali-text max-w-xs px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {it.bengaliMeaning}
                      {it.bengaliMeaning && it.englishMeaning ? " • " : ""}
                      {it.englishMeaning}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}>
                        {t(lang, meta.bn, meta.en)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-400">
                      {it.sourceImage}
                      {it.sourcePage ? ` (p.${it.sourcePage})` : ""}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => openEdit(it)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:hover:bg-slate-700 dark:hover:text-white"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteItem(it.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>
            {t(
              lang,
              `পৃষ্ঠা ${formatNumber(page, lang)} / ${formatNumber(totalPages, lang)} (মোট ${formatNumber(filtered.length, lang)}টি)`,
              `Page ${page} of ${totalPages} (${filtered.length} entries)`
            )}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40 dark:border-slate-700"
            >
              {t(lang, "আগের", "Prev")}
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40 dark:border-slate-700"
            >
              {t(lang, "পরের", "Next")}
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(editingItem || creatingNew) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setEditingItem(null);
                setCreatingNew(false);
              }}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
              {editingItem
                ? t(lang, "এন্ট্রি সম্পাদনা করুন", "Edit Entry")
                : t(lang, "নতুন এন্ট্রি যোগ করুন", "Add New Entry")}
            </h2>
            <form onSubmit={handleSaveForm} className="space-y-3.5 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t(lang, "টপিক", "Topic")}
                </label>
                <select
                  value={formState.topicId}
                  onChange={(e) => setFormState((f) => ({ ...f, topicId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {topics.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {t(lang, tp.nameBn, tp.nameEn)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t(lang, "শব্দ / প্রশ্ন *", "Term / Question *")}
                </label>
                <input
                  required
                  value={formState.term}
                  onChange={(e) => setFormState((f) => ({ ...f, term: e.target.value }))}
                  className="bengali-text w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t(lang, "বাংলা অর্থ / উত্তর", "Bengali Meaning / Answer")}
                </label>
                <input
                  value={formState.bengaliMeaning}
                  onChange={(e) => setFormState((f) => ({ ...f, bengaliMeaning: e.target.value }))}
                  className="bengali-text w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t(lang, "ইংরেজি অর্থ", "English Meaning")}
                </label>
                <input
                  value={formState.englishMeaning}
                  onChange={(e) => setFormState((f) => ({ ...f, englishMeaning: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t(lang, "উদাহরণ", "Example")}
                </label>
                <textarea
                  rows={2}
                  value={formState.example}
                  onChange={(e) => setFormState((f) => ({ ...f, example: e.target.value }))}
                  className="bengali-text w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t(lang, "বিসিএস ট্যাগ", "Exam Tag")}
                  </label>
                  <input
                    value={formState.examTag}
                    onChange={(e) => setFormState((f) => ({ ...f, examTag: e.target.value }))}
                    placeholder="e.g. 46th BCS"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <label className="mt-5 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={formState.unclear}
                    onChange={(e) => setFormState((f) => ({ ...f, unclear: e.target.checked }))}
                  />
                  {t(lang, "যাচাই দরকার", "Needs review")}
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setCreatingNew(false);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  {t(lang, "বাতিল", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-5 py-2 font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                >
                  {t(lang, "সংরক্ষণ করুন", "Save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LibraryPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading...</div>}>
        <LibraryContent />
      </Suspense>
    </AppShell>
  );
}
