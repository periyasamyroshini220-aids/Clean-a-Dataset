import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  FileWarning,
  Gauge,
  Sparkles,
  TrendingUp,
  Type,
  UploadCloud,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export const DataQualityCheck: React.FC = () => {
  const { activeDataset, qualityReport, setActivePage } = useApp();

  if (!activeDataset || !qualityReport) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center shadow-sm">
        <UploadCloud className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">No Dataset Loaded</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
          Upload a CSV file or load the sample dataset first to inspect missing values, duplicates,
          outliers, and schema anomalies.
        </p>
        <button
          onClick={() => setActivePage("upload")}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          Go to Upload Dataset
        </button>
      </div>
    );
  }

  const scoreColor =
    qualityReport.quality_score >= 85
      ? "text-emerald-600 dark:text-emerald-400"
      : qualityReport.quality_score >= 60
      ? "text-amber-600 dark:text-amber-400"
      : "text-rose-600 dark:text-rose-400";

  const issueMetrics = [
    {
      label: "Missing Values (NaN)",
      value: qualityReport.total_missing_values,
      icon: FileWarning,
      tone: "text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-300",
    },
    {
      label: "Duplicate Rows",
      value: qualityReport.duplicate_rows,
      icon: Copy,
      tone: "text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-300",
    },
    {
      label: "Incorrect Data Types",
      value: qualityReport.incorrect_type_count,
      icon: Type,
      tone: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-300",
    },
    {
      label: "Formatting Issues",
      value: qualityReport.total_formatting_issues,
      icon: Sparkles,
      tone: "text-violet-600 bg-violet-50 dark:bg-violet-950/50 dark:text-violet-300",
    },
    {
      label: "Invalid / Placeholder Values",
      value: qualityReport.total_invalid_values,
      icon: AlertTriangle,
      tone: "text-orange-600 bg-orange-50 dark:bg-orange-950/50 dark:text-orange-300",
    },
    {
      label: "Numerical Outliers (IQR)",
      value: qualityReport.total_outliers,
      icon: TrendingUp,
      tone: "text-cyan-600 bg-cyan-50 dark:bg-cyan-950/50 dark:text-cyan-300",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quality Score Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Gauge className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Automated Health Score
            </p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className={`text-3xl font-extrabold ${scoreColor}`}>
                {qualityReport.quality_score}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                for <strong>{activeDataset.filename}</strong> ({qualityReport.total_rows} rows ×{" "}
                {qualityReport.total_columns} cols)
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setActivePage("clean")}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          Configure & Clean Dataset
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 6 Detection Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {issueMetrics.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex items-center gap-4"
            >
              <div className={`p-3 rounded-xl ${m.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{m.label}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">{m.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Column-Level Profile Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Column-by-Column Quality Diagnostics
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th className="px-4 py-3 font-semibold">Column</th>
                <th className="px-4 py-3 font-semibold">Detected Type</th>
                <th className="px-4 py-3 font-semibold">Missing</th>
                <th className="px-4 py-3 font-semibold">Placeholders</th>
                <th className="px-4 py-3 font-semibold">Invalid</th>
                <th className="px-4 py-3 font-semibold">Outliers</th>
                <th className="px-4 py-3 font-semibold">Whitespace</th>
                <th className="px-4 py-3 font-semibold">Unique</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {qualityReport.columns.map((col) => (
                <tr key={col.column} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{col.column}</td>
                  <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">{col.dtype}</td>
                  <td className="px-4 py-3">
                    {col.missing_count > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-semibold">
                        {col.missing_count} ({col.missing_pct}%)
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{col.placeholder_count}</td>
                  <td className="px-4 py-3">{col.invalid_count}</td>
                  <td className="px-4 py-3">{col.outliers_count}</td>
                  <td className="px-4 py-3">{col.whitespace_count}</td>
                  <td className="px-4 py-3">{col.unique_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Anomaly Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Type & Formatting Issues */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Schema & Formatting Anomalies
          </h3>

          {qualityReport.incorrect_types.length === 0 && qualityReport.formatting_issues.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 py-4">
              <CheckCircle2 className="w-4 h-4" />
              No type mismatches or formatting inconsistencies detected.
            </div>
          ) : (
            <div className="space-y-3">
              {qualityReport.incorrect_types.map((t) => (
                <div
                  key={t.column}
                  className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-xs"
                >
                  <p className="font-semibold text-indigo-900 dark:text-indigo-200">
                    Type Mismatch: <code>{t.column}</code> ({t.current_type} → suggested: {t.suggested_type})
                  </p>
                  <p className="text-indigo-700 dark:text-indigo-300 mt-1">{t.reason}</p>
                </div>
              ))}
              {qualityReport.formatting_issues.map((f) => (
                <div
                  key={f.column}
                  className="p-3.5 rounded-xl bg-violet-50/70 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/60 text-xs"
                >
                  <p className="font-semibold text-violet-900 dark:text-violet-200">
                    Formatting Issue: <code>{f.column}</code>
                  </p>
                  <p className="text-violet-700 dark:text-violet-300 mt-1">{f.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Invalid Values & Outliers */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Invalid Records & Outliers (IQR)
          </h3>

          {qualityReport.invalid_values.length === 0 && qualityReport.outliers.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 py-4">
              <CheckCircle2 className="w-4 h-4" />
              No invalid values or statistical outliers detected.
            </div>
          ) : (
            <div className="space-y-3">
              {qualityReport.invalid_values.map((inv, i) => (
                <div
                  key={`${inv.column}-${i}`}
                  className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs"
                >
                  <p className="font-semibold text-rose-900 dark:text-rose-200">
                    {inv.issue_type} in <code>{inv.column}</code> ({inv.count} record(s))
                  </p>
                  <p className="text-rose-700 dark:text-rose-300 mt-1">
                    Samples: {inv.sample.map((s) => JSON.stringify(s)).join(", ")}
                  </p>
                </div>
              ))}
              {qualityReport.outliers.map((out) => (
                <div
                  key={out.column}
                  className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs"
                >
                  <p className="font-semibold text-amber-900 dark:text-amber-200">
                    Outliers in <code>{out.column}</code>: {out.count} value(s) outside [{out.lower_bound},{" "}
                    {out.upper_bound}]
                  </p>
                  <p className="text-amber-700 dark:text-amber-300 mt-1">
                    Observed range: {out.min_val} to {out.max_val}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
