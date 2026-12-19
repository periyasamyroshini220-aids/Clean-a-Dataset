import React, { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { api } from "../api/client";
import { DataTable } from "../components/DataTable";
import { useApp } from "../context/AppContext";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const UploadDataset: React.FC = () => {
  const {
    uploadCsv,
    loadSample,
    activeDataset,
    originalPreview,
    datasets,
    selectDataset,
    refreshDatasets,
    setActivePage,
    notify,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle");

  const validateAndUpload = async (file: File) => {
    setValidationError(null);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setValidationError("Invalid file format. Please select a valid .csv file.");
      setUploadStatus("error");
      return;
    }
    if (file.size === 0) {
      setValidationError("The selected CSV file is empty.");
      setUploadStatus("error");
      return;
    }
    setSelectedFile(file);
    try {
      await uploadCsv(file);
      setUploadStatus("success");
    } catch (err: any) {
      setValidationError(err.message || "Failed to upload CSV.");
      setUploadStatus("error");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndUpload(file);
  };

  const handleDeleteDataset = async (id: string, name: string) => {
    try {
      await api.deleteDataset(id);
      await refreshDatasets();
      notify("info", `Deleted dataset "${name}".`);
    } catch (err: any) {
      notify("error", err.message || "Failed to delete dataset.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Drag & Drop Card */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Upload CSV File</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Drag and drop a CSV dataset or browse from your computer
              </p>
            </div>
            <button
              onClick={loadSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Load Sample CSV
            </button>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
              dragActive
                ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30"
                : "border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-600 bg-slate-50/70 dark:bg-slate-800/40"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) validateAndUpload(file);
                e.target.value = "";
              }}
            />
            <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center text-indigo-600 dark:text-indigo-300 mb-4">
              <UploadCloud className="w-7 h-7" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Drop your CSV file here, or <span className="text-indigo-600 dark:text-indigo-400">browse</span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              Supports standard UTF-8 and Latin-1 encoded `.csv` datasets
            </p>
          </div>

          {/* Validation & File Status */}
          {validationError && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {(selectedFile || activeDataset) && !validationError && (
            <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {selectedFile?.name || activeDataset?.filename}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Size: {formatBytes(selectedFile?.size ?? activeDataset?.file_size ?? 0)}
                    {activeDataset && ` • ${activeDataset.rows_count} rows • ${activeDataset.columns_count} columns`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {uploadStatus === "success" ? "Uploaded & Profiled" : "Ready"}
                </span>
                <button
                  onClick={() => setActivePage("quality")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  Quality Check <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Saved Datasets List */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">Saved Datasets</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Stored in SQLite workspace
          </p>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-72 pr-1">
            {datasets.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No datasets uploaded yet.</p>
            ) : (
              datasets.map((ds) => {
                const isSelected = activeDataset?.id === ds.id;
                return (
                  <div
                    key={ds.id}
                    className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <button
                      onClick={() => selectDataset(ds.id)}
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {ds.filename}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {ds.rows_count} rows • {formatBytes(ds.file_size)} • Score {ds.quality_score_before}%
                      </p>
                    </button>
                    <button
                      onClick={() => handleDeleteDataset(ds.id, ds.filename)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      title="Delete dataset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Dataset Preview Table */}
      {originalPreview && (
        <DataTable
          preview={originalPreview}
          title={`Dataset Preview — ${activeDataset?.filename ?? ""}`}
          pageSize={10}
        />
      )}
    </div>
  );
};
