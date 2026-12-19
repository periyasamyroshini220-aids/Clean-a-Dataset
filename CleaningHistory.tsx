import React, { useCallback, useEffect, useState } from "react";
import { Download, Eye, History, Trash2, X } from "lucide-react";
import { api } from "../api/client";
import { useApp } from "../context/AppContext";
import { CleaningHistoryItem } from "../types";

export const CleaningHistory: React.FC = () => {
  const { notify, selectDataset, setActivePage } = useApp();
  const [history, setHistory] = useState<CleaningHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<CleaningHistoryItem | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listHistory();
      setHistory(res.history);
    } catch (err: any) {
      notify("error", err.message || "Failed to load cleaning history.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDelete = async (id: string) => {
    try {
      await api.deleteHistory(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
      notify("info", "Cleaning history record deleted.");
    } catch (err: any) {
      notify("error", err.message || "Failed to delete record.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                SQLite Cleaning Session History
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audit log of all dataset cleaning pipelines & quality metrics
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {history.length} Session(s)
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-400">Loading cleaning history...</div>
        ) : history.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No cleaning sessions saved yet. Clean a dataset to record its session here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <th className="px-4 py-3 font-semibold">Dataset</th>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold">Rows (Before → After)</th>
                  <th className="px-4 py-3 font-semibold">Missing Resolved</th>
                  <th className="px-4 py-3 font-semibold">Duplicates</th>
                  <th className="px-4 py-3 font-semibold">Quality Score</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {item.dataset_name}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      {item.rows_before} → {item.rows_after}
                    </td>
                    <td className="px-4 py-3">
                      {item.missing_before} → {item.missing_after}
                    </td>
                    <td className="px-4 py-3">{item.duplicates_removed}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                        {item.quality_before}% → {item.quality_after}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedItem(item)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <a
                          href={api.getDownloadUrl(item.dataset_id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                          title="Download Cleaned CSV"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Delete History Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Session Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h4 className="text-base font-semibold text-slate-900 dark:text-white">
                Session Report — {selectedItem.dataset_name}
              </h4>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400">Rows Affected</span>
                  <p className="text-base font-bold mt-0.5">{selectedItem.rows_affected}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400">Outliers Handled</span>
                  <p className="text-base font-bold mt-0.5">{selectedItem.outliers_handled}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="text-slate-400">Invalid Fixed</span>
                  <p className="text-base font-bold mt-0.5">{selectedItem.invalid_fixed}</p>
                </div>
              </div>

              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Applied Pipeline Configuration (JSON)
                </p>
                <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-300 overflow-x-auto max-h-56 text-[11px]">
                  {JSON.stringify(selectedItem.operations, null, 2)}
                </pre>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={async () => {
                    await selectDataset(selectedItem.dataset_id);
                    setSelectedItem(null);
                    setActivePage("comparison");
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  Open in Comparison View
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
