import React from "react";
import { Cpu, Database, Layers, ShieldCheck, Sparkles, Workflow } from "lucide-react";

export const AboutProject: React.FC = () => {
  const stack = [
    {
      title: "Frontend Interface",
      items: ["React 18 + TypeScript", "Tailwind CSS (Light & Dark Mode)", "Recharts Visual Analytics", "Lucide Icons"],
      icon: Layers,
    },
    {
      title: "Backend & ML Processing",
      items: ["Python FastAPI REST API", "Pandas DataFrame Engine", "NumPy IQR Outlier & Numeric Ops", "Pydantic Validation"],
      icon: Cpu,
    },
    {
      title: "Persistence & Storage",
      items: ["SQLite Relational Database", "Dataset Metadata Indexing", "Cleaning Audit History", "CSV Export Pipeline"],
      icon: Database,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              CleanIQ – Intelligent Dataset Cleaning Platform
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              End-to-End AI & Machine Learning Data Preparation Workbench
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          Data scientists and ML engineers spend up to 80% of project time cleaning raw datasets.{" "}
          <strong>CleanIQ</strong> automates the entire data quality lifecycle—from CSV ingestion and anomaly
          detection to configurable Pandas/NumPy transformations, visual before-and-after validation, and
          SQLite-backed audit history.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stack.map((group) => {
          const Icon = group.icon;
          return (
            <div
              key={group.title}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">{group.title}</h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {group.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Workflow className="w-4 h-4 text-indigo-500" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Automated Cleaning Pipeline Architecture
          </h3>
        </div>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-slate-600 dark:text-slate-300">
          <li className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <strong className="block text-slate-900 dark:text-white mb-1">1. Profile & Detect</strong>
            Scan nulls, placeholders, duplicates, IQR outliers, type mismatches, and casing issues.
          </li>
          <li className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <strong className="block text-slate-900 dark:text-white mb-1">2. Standardize & Cast</strong>
            Trim whitespace, normalize text case, and cast columns to int, float, datetime, or boolean.
          </li>
          <li className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <strong className="block text-slate-900 dark:text-white mb-1">3. Impute & Deduplicate</strong>
            Handle outliers, impute missing values (mean/median/mode/custom), and remove duplicates.
          </li>
          <li className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <strong className="block text-slate-900 dark:text-white mb-1">4. Compare & Export</strong>
            Review quality score lift, explore interactive charts, audit in SQLite, and export CSV.
          </li>
        </ol>
      </div>
    </div>
  );
};
