import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileUp,
  Layers,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { api } from "../api/client";
import { useApp } from "../context/AppContext";
import { DashboardStats } from "../types";

export const Dashboard: React.FC = () => {
  const { setActivePage, loadSample, activeDataset, qualityReport } = useApp();
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    api.getDashboardStats().then(setStats).catch(console.error);
  }, [activeDataset]);

  const cards = [
    {
      label: "Datasets Processed",
      value: stats?.total_datasets ?? 0,
      sub: `${stats?.total_rows_uploaded ?? 0} total rows ingested`,
      icon: Database,
      color: "from-indigo-500 to-blue-600",
    },
    {
      label: "Cleaning Runs",
      value: stats?.total_cleanings ?? 0,
      sub: `${stats?.total_rows_affected ?? 0} rows affected`,
      icon: Sparkles,
      color: "from-violet-500 to-purple-600",
    },
    {
      label: "Duplicates Removed",
      value: stats?.total_duplicates_removed ?? 0,
      sub: `${stats?.total_outliers_handled ?? 0} outliers handled`,
      icon: Trash2,
      color: "from-amber-500 to-orange-600",
    },
    {
      label: "Avg. Quality Lift",
      value:
        stats && stats.total_cleanings > 0
          ? `${stats.avg_quality_before}% → ${stats.avg_quality_after}%`
          : activeDataset
          ? `${activeDataset.quality_score_before}%`
          : "—",
      sub: `${stats?.total_missing_resolved ?? 0} missing values resolved`,
      icon: TrendingUp,
      color: "from-emerald-500 to-teal-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-6 sm:p-8 text-white shadow-lg">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            Intelligent AI & ML Data Preparation
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Clean, Validate, and Transform Messy CSVs in Seconds
          </h1>
          <p className="mt-2.5 text-sm text-indigo-100 leading-relaxed">
            CleanIQ automatically detects missing values, duplicate records, outliers, inconsistent casing,
            and schema anomalies using Pandas & NumPy—delivering ML-ready datasets backed by SQLite history.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => setActivePage("upload")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm shadow-sm hover:bg-indigo-50 transition-colors"
            >
              <FileUp className="w-4 h-4" />
              Upload CSV Dataset
            </button>
            <button
              onClick={async () => {
                await loadSample();
                setActivePage("quality");
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500/40 hover:bg-indigo-500/60 border border-white/25 text-white font-semibold text-sm transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Try Sample Dirty Dataset
            </button>
          </div>
        </div>
        <div className="hidden md:block absolute -right-10 -bottom-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">{card.value}</p>
                </div>
                <div className={`p-2.5 rounded-xl bg-gradient-to-br ${card.color} text-white shadow-sm`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Active Dataset Snapshot & Quick Workflow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Cleaning Sessions
            </h3>
            <button
              onClick={() => setActivePage("history")}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {!stats || stats.recent_sessions.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No cleaning sessions recorded yet. Upload a CSV or load the sample dataset to start!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="pb-2.5 font-semibold">Dataset</th>
                    <th className="pb-2.5 font-semibold">Rows</th>
                    <th className="pb-2.5 font-semibold">Duplicates</th>
                    <th className="pb-2.5 font-semibold">Quality Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.recent_sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 font-medium text-slate-800 dark:text-slate-200">
                        {s.dataset_name}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {s.rows_before} → {s.rows_after}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">{s.duplicates_removed}</td>
                      <td className="py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                          {s.quality_before}% → {s.quality_after}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pipeline Status */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
              Active Workspace Pipeline
            </h3>
            {activeDataset && qualityReport ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Current File</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                    {activeDataset.filename}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {qualityReport.total_rows} rows • {qualityReport.total_columns} columns
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-800/50">
                    <span className="text-rose-600 dark:text-rose-300 font-medium">Missing + Null</span>
                    <p className="text-lg font-bold text-rose-700 dark:text-rose-200 mt-0.5">
                      {qualityReport.total_missing_values + qualityReport.total_placeholder_values}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50">
                    <span className="text-amber-600 dark:text-amber-300 font-medium">Duplicates</span>
                    <p className="text-lg font-bold text-amber-700 dark:text-amber-200 mt-0.5">
                      {qualityReport.duplicate_rows}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                <Layers className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                No dataset selected yet.
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <button
              onClick={() => setActivePage(activeDataset ? "quality" : "upload")}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              {activeDataset ? "Inspect Quality Report" : "Upload Dataset"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
