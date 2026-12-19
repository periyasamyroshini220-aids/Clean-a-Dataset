import React, { useState } from "react";
import { ArrowRight, BarChart3, Download, Sparkles, TrendingUp } from "lucide-react";
import { api } from "../api/client";
import { DataTable } from "../components/DataTable";
import { useApp } from "../context/AppContext";

export const BeforeAfterComparison: React.FC = () => {
  const { cleanResult, activeDataset, setActivePage } = useApp();
  const [viewMode, setViewMode] = useState<"side-by-side" | "original" | "cleaned">("side-by-side");

  if (!cleanResult || !activeDataset) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center shadow-sm">
        <Sparkles className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          No Cleaned Dataset Available Yet
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
          Run the cleaning pipeline on your dataset to inspect before-and-after metrics and export the
          cleaned CSV.
        </p>
        <button
          onClick={() => setActivePage(activeDataset ? "clean" : "upload")}
          className="mt-5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          {activeDataset ? "Go to Clean Dataset" : "Upload Dataset"}
        </button>
      </div>
    );
  }

  const { summary, original_preview, cleaned_preview } = cleanResult;

  const metrics = [
    {
      label: "Quality Score",
      before: `${summary.quality_before}%`,
      after: `${summary.quality_after}%`,
      badge: `+${summary.quality_improvement}% improvement`,
      positive: summary.quality_improvement >= 0,
    },
    {
      label: "Missing Values",
      before: summary.missing_before,
      after: summary.missing_after,
      badge: `${summary.missing_before - summary.missing_after} resolved`,
      positive: true,
    },
    {
      label: "Duplicate Records",
      before: summary.before_report.duplicate_rows,
      after: summary.after_report.duplicate_rows,
      badge: `${summary.duplicates_removed} removed`,
      positive: true,
    },
    {
      label: "Total Rows",
      before: summary.rows_before,
      after: summary.rows_after,
      badge: `${summary.rows_affected} rows affected`,
      positive: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Download */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="w-4 h-4" />
            Data Quality Improvement Summary
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
            {cleanResult.filename} — Before vs. After Cleaning
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Columns: {summary.cols_before} → {summary.cols_after} • Outliers handled:{" "}
            {summary.outliers_handled} • Invalid values fixed: {summary.invalid_fixed}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setActivePage("visualization")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <BarChart3 className="w-4 h-4 text-indigo-500" />
            View Charts
          </button>
          <a
            href={api.getDownloadUrl(cleanResult.dataset_id)}
            download={`cleaned_${cleanResult.filename}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Cleaned CSV
          </a>
        </div>
      </div>

      {/* Comparison KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.label}</p>
            <div className="flex items-center gap-2.5 mt-2">
              <span className="text-lg font-semibold text-slate-400 line-through">{m.before}</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <span className="text-2xl font-bold text-slate-900 dark:text-white">{m.after}</span>
            </div>
            <span className="inline-block mt-3 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
              {m.badge}
            </span>
          </div>
        ))}
      </div>

      {/* View Switcher */}
      <div className="flex items-center gap-2">
        {(
          [
            { key: "side-by-side", label: "Side-by-Side Comparison" },
            { key: "cleaned", label: "Cleaned Dataset Only" },
            { key: "original", label: "Original Dataset Only" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setViewMode(tab.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              viewMode === tab.key
                ? "bg-indigo-600 text-white"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Dataset Previews */}
      {viewMode === "side-by-side" ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <DataTable preview={original_preview} title="Before Cleaning (Original)" pageSize={8} />
          <DataTable
            preview={cleaned_preview}
            title="After Cleaning (ML-Ready)"
            pageSize={8}
            highlightNulls={false}
          />
        </div>
      ) : viewMode === "cleaned" ? (
        <DataTable preview={cleaned_preview} title="Cleaned Dataset Preview" pageSize={12} highlightNulls={false} />
      ) : (
        <DataTable preview={original_preview} title="Original Dataset Preview" pageSize={12} />
      )}
    </div>
  );
};
