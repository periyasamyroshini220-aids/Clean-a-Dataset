import React, { useEffect, useState } from "react";
import { RotateCcw, Sparkles, UploadCloud } from "lucide-react";
import { useApp } from "../context/AppContext";
import { CleaningConfig } from "../types";

const DEFAULT_CONFIG: CleaningConfig = {
  convert_placeholders_to_nan: true,
  drop_columns: [],
  remove_duplicates: true,
  duplicate_keep: "first",
  text_standardization: {
    trim_whitespace: true,
    case_mode: "title",
    target_columns: [],
  },
  type_conversions: {},
  negative_value_strategy: "to_nan",
  outlier_strategy: "cap_iqr",
  missing_values: {
    default_strategy: "median",
    custom_value: "",
    column_strategies: {},
    column_custom_values: {},
  },
};

export const CleanDataset: React.FC = () => {
  const { activeDataset, qualityReport, runCleaning, setActivePage } = useApp();
  const [config, setConfig] = useState<CleaningConfig>(DEFAULT_CONFIG);

  // Auto-suggest smart defaults based on quality report
  useEffect(() => {
    if (!qualityReport) return;
    const suggestedTypes: CleaningConfig["type_conversions"] = {};
    qualityReport.incorrect_types.forEach((t) => {
      if (t.suggested_type === "numeric") suggestedTypes[t.column] = "float";
      if (t.suggested_type === "datetime") suggestedTypes[t.column] = "datetime";
    });

    const suggestedMissing: CleaningConfig["missing_values"]["column_strategies"] = {};
    qualityReport.columns.forEach((c) => {
      const isNumericLike =
        c.dtype.includes("int") || c.dtype.includes("float") || suggestedTypes[c.column] === "float";
      if (c.missing_count > 0 || c.placeholder_count > 0) {
        suggestedMissing[c.column] = isNumericLike ? "median" : "mode";
      }
    });

    setConfig((prev) => ({
      ...prev,
      type_conversions: suggestedTypes,
      missing_values: {
        ...prev.missing_values,
        column_strategies: suggestedMissing,
      },
    }));
  }, [qualityReport]);

  if (!activeDataset || !qualityReport) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center shadow-sm">
        <UploadCloud className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">No Dataset Selected</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload a CSV dataset first to configure and execute cleaning operations.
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

  const toggleDropColumn = (col: string) => {
    setConfig((prev) => {
      const exists = prev.drop_columns.includes(col);
      return {
        ...prev,
        drop_columns: exists ? prev.drop_columns.filter((c) => c !== col) : [...prev.drop_columns, col],
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Cleaning Pipeline Studio — {activeDataset.filename}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Customize automated transformations powered by Pandas & NumPy
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setConfig(DEFAULT_CONFIG)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            onClick={() => runCleaning(config)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Apply Cleaning Pipeline
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Duplicates & Invalid Values */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            1. Duplicates, Placeholders & Invalid Records
          </h4>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={config.remove_duplicates}
              onChange={(e) => setConfig((p) => ({ ...p, remove_duplicates: e.target.checked }))}
              className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Remove Duplicate Rows ({qualityReport.duplicate_rows} detected)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deduplicates rows after text standardization for deeper matching
              </p>
            </div>
          </label>

          {config.remove_duplicates && (
            <div className="pl-7">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Keep Strategy
              </label>
              <select
                value={config.duplicate_keep}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, duplicate_keep: e.target.value as "first" | "last" }))
                }
                className="w-full sm:w-52 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs"
              >
                <option value="first">Keep First Occurrence</option>
                <option value="last">Keep Last Occurrence</option>
              </select>
            </div>
          )}

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={config.convert_placeholders_to_nan}
              onChange={(e) =>
                setConfig((p) => ({ ...p, convert_placeholders_to_nan: e.target.checked }))
              }
              className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Normalize Placeholder & Infinite Values to NaN
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Converts strings like "N/A", "null", "unknown", "--", and ±Inf into standard nulls
              </p>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Negative Values (Age/Amount/Price)
              </label>
              <select
                value={config.negative_value_strategy}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    negative_value_strategy: e.target.value as CleaningConfig["negative_value_strategy"],
                  }))
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="none">Leave Unchanged</option>
                <option value="to_nan">Convert to NaN (Impute Later)</option>
                <option value="abs">Convert to Positive (abs)</option>
                <option value="drop_rows">Drop Invalid Rows</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Outlier Handling (IQR Method)
              </label>
              <select
                value={config.outlier_strategy}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    outlier_strategy: e.target.value as CleaningConfig["outlier_strategy"],
                  }))
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="none">Leave Outliers</option>
                <option value="cap_iqr">Cap to IQR Bounds (Winsorize)</option>
                <option value="remove_rows">Remove Outlier Rows</option>
              </select>
            </div>
          </div>
        </div>

        {/* 2. Text Standardization & Missing Values Default */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            2. Text Formatting & Global Missing Value Strategy
          </h4>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={config.text_standardization.trim_whitespace}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  text_standardization: { ...p.text_standardization, trim_whitespace: e.target.checked },
                }))
              }
              className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Trim Leading & Trailing Whitespace
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Strips extra spaces across all string columns
              </p>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Text Case Standardization
              </label>
              <select
                value={config.text_standardization.case_mode}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    text_standardization: {
                      ...p.text_standardization,
                      case_mode: e.target.value as CleaningConfig["text_standardization"]["case_mode"],
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="none">Keep Original Case</option>
                <option value="title">Title Case (e.g., New York)</option>
                <option value="lower">lowercase</option>
                <option value="upper">UPPERCASE</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Default Missing Value Strategy
              </label>
              <select
                value={config.missing_values.default_strategy}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    missing_values: {
                      ...p.missing_values,
                      default_strategy: e.target.value as CleaningConfig["missing_values"]["default_strategy"],
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="none">Keep Missing</option>
                <option value="mean">Fill Numeric with Mean</option>
                <option value="median">Fill Numeric with Median</option>
                <option value="mode">Fill with Mode (Most Frequent)</option>
                <option value="drop_rows">Drop Rows with Missing Values</option>
                <option value="custom">Fill with Custom Value</option>
              </select>
            </div>
          </div>

          {config.missing_values.default_strategy === "custom" && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Global Custom Fill Value
              </label>
              <input
                type="text"
                value={config.missing_values.custom_value || ""}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    missing_values: { ...p.missing_values, custom_value: e.target.value },
                  }))
                }
                placeholder="e.g., Unknown or 0"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
            </div>
          )}

          {/* Drop Unnecessary Columns */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Drop Unnecessary Columns (click to toggle)
            </label>
            <div className="flex flex-wrap gap-2">
              {qualityReport.columns.map((c) => {
                const selected = config.drop_columns.includes(c.column);
                return (
                  <button
                    key={c.column}
                    type="button"
                    onClick={() => toggleDropColumn(c.column)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-400"
                    }`}
                  >
                    {selected ? `✕ ${c.column}` : c.column}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Per-Column Type Conversion & Missing Value Overrides */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            3. Per-Column Type Casting & Missing Value Overrides
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Fine-tune data types and imputation rules per column
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th className="px-4 py-3 font-semibold">Column</th>
                <th className="px-4 py-3 font-semibold">Current Type</th>
                <th className="px-4 py-3 font-semibold">Missing / Nulls</th>
                <th className="px-4 py-3 font-semibold">Convert Type To</th>
                <th className="px-4 py-3 font-semibold">Missing Value Strategy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {qualityReport.columns
                .filter((c) => !config.drop_columns.includes(c.column))
                .map((col) => (
                  <tr key={col.column}>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{col.column}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">{col.dtype}</td>
                    <td className="px-4 py-3">
                      {col.missing_count + col.placeholder_count} total
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={config.type_conversions[col.column] || ""}
                        onChange={(e) => {
                          const val = e.target.value as CleaningConfig["type_conversions"][string] | "";
                          setConfig((p) => {
                            const next = { ...p.type_conversions };
                            if (!val) delete next[col.column];
                            else next[col.column] = val;
                            return { ...p, type_conversions: next };
                          });
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Keep Original</option>
                        <option value="int">Integer (int)</option>
                        <option value="float">Decimal (float)</option>
                        <option value="string">Text (string)</option>
                        <option value="datetime">Date (YYYY-MM-DD)</option>
                        <option value="boolean">Boolean (True/False)</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={config.missing_values.column_strategies[col.column] || ""}
                        onChange={(e) => {
                          const val = e.target.value as
                            | CleaningConfig["missing_values"]["default_strategy"]
                            | "";
                          setConfig((p) => {
                            const next = { ...p.missing_values.column_strategies };
                            if (!val) delete next[col.column];
                            else next[col.column] = val;
                            return {
                              ...p,
                              missing_values: { ...p.missing_values, column_strategies: next },
                            };
                          });
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Use Default ({config.missing_values.default_strategy})</option>
                        <option value="none">Keep Missing</option>
                        <option value="mean">Mean (Numeric)</option>
                        <option value="median">Median (Numeric)</option>
                        <option value="mode">Mode (Most Frequent)</option>
                        <option value="drop_rows">Drop Rows</option>
                      </select>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
