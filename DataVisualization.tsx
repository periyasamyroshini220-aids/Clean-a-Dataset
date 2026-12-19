import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, UploadCloud } from "lucide-react";
import { useApp } from "../context/AppContext";

const PIE_COLORS = ["#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6"];

export const DataVisualization: React.FC = () => {
  const { qualityReport, cleanResult, activeDataset, setActivePage, darkMode } = useApp();

  if (!activeDataset || !qualityReport) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center shadow-sm">
        <UploadCloud className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">No Dataset Loaded</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload a dataset and run cleaning to explore interactive visual analytics.
        </p>
        <button
          onClick={() => setActivePage("upload")}
          className="mt-5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          Upload CSV
        </button>
      </div>
    );
  }

  const axisColor = darkMode ? "#94a3b8" : "#64748b";
  const gridColor = darkMode ? "#1e293b" : "#e2e8f0";
  const tooltipStyle = {
    backgroundColor: darkMode ? "#0f172a" : "#ffffff",
    borderColor: darkMode ? "#334155" : "#e2e8f0",
    borderRadius: "12px",
    fontSize: "12px",
    color: darkMode ? "#f8fafc" : "#0f172a",
  };

  const beforeReport = cleanResult?.summary.before_report || qualityReport;
  const afterReport = cleanResult?.summary.after_report || null;

  // 1. Missing Value Distribution by Column
  const missingByColData = beforeReport.columns.map((col) => {
    const afterCol = afterReport?.columns.find((a) => a.column === col.column);
    return {
      column: col.column,
      Before: col.missing_count + col.placeholder_count,
      After: afterCol ? afterCol.missing_count + afterCol.placeholder_count : 0,
    };
  });

  // 2. Duplicate Record Analysis
  const uniqueRows = Math.max(0, beforeReport.total_rows - beforeReport.duplicate_rows);
  const duplicatePieData = [
    { name: "Unique Rows", value: uniqueRows },
    { name: "Duplicate Rows", value: beforeReport.duplicate_rows },
  ];

  // 3. Data Quality Issue Breakdown
  const qualityBreakdownData = [
    {
      name: "Missing / Nulls",
      value: beforeReport.total_missing_values + beforeReport.total_placeholder_values,
    },
    { name: "Duplicates", value: beforeReport.duplicate_rows },
    { name: "Invalid Records", value: beforeReport.total_invalid_values },
    { name: "Outliers", value: beforeReport.total_outliers },
    { name: "Formatting", value: beforeReport.total_formatting_issues },
  ].filter((d) => d.value > 0);

  // 4. Before vs After Cleaning Comparison
  const beforeAfterData = afterReport
    ? [
        {
          metric: "Missing + Nulls",
          Before: beforeReport.total_missing_values + beforeReport.total_placeholder_values,
          After: afterReport.total_missing_values + afterReport.total_placeholder_values,
        },
        {
          metric: "Duplicates",
          Before: beforeReport.duplicate_rows,
          After: afterReport.duplicate_rows,
        },
        {
          metric: "Outliers",
          Before: beforeReport.total_outliers,
          After: afterReport.total_outliers,
        },
        {
          metric: "Formatting",
          Before: beforeReport.total_formatting_issues,
          After: afterReport.total_formatting_issues,
        },
        {
          metric: "Quality Score",
          Before: beforeReport.quality_score,
          After: afterReport.quality_score,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Interactive Visual Analytics — {activeDataset.filename}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {afterReport
                ? "Showing live Before & After cleaning visual comparison"
                : "Clean the dataset to unlock full Before & After comparison charts"}
            </p>
          </div>
        </div>
        {!afterReport && (
          <button
            onClick={() => setActivePage("clean")}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            Run Cleaning Pipeline
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Missing Value Distribution */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Missing & Placeholder Value Distribution
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Per-column null and placeholder counts
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={missingByColData} margin={{ top: 10, right: 16, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="column" tick={{ fill: axisColor, fontSize: 11 }} angle={-18} textAnchor="end" />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Before" fill="#ef4444" radius={[6, 6, 0, 0]} />
                {afterReport && <Bar dataKey="After" fill="#10b981" radius={[6, 6, 0, 0]} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Duplicate Record Analysis */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Duplicate Record Analysis
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Proportion of unique vs. exact duplicate rows in original dataset
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={duplicatePieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={95}
                  paddingAngle={4}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  <Cell fill="#6366f1" />
                  <Cell fill="#f59e0b" />
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Data Quality Issue Overview */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Data Quality Issue Overview
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Breakdown of detected anomalies across all quality dimensions
          </p>
          <div className="h-72">
            {qualityBreakdownData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-emerald-600 dark:text-emerald-400">
                Zero data quality anomalies detected!
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={qualityBreakdownData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label={({ name, value }) => `${name} (${value})`}
                  >
                    {qualityBreakdownData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 4: Before & After Cleaning Comparison */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Before & After Cleaning Comparison
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Direct comparison of anomaly reduction and quality score improvement
          </p>
          <div className="h-72">
            {!afterReport ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400">
                Run the cleaning pipeline to populate the before/after comparison chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={beforeAfterData} margin={{ top: 10, right: 16, left: -10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="metric" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="Before" fill="#64748b" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="After" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
