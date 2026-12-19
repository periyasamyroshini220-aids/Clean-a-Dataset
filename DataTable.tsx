import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { DatasetPreview } from "../types";

interface DataTableProps {
  preview: DatasetPreview;
  title?: string;
  pageSize?: number;
  highlightNulls?: boolean;
}

export const DataTable: React.FC<DataTableProps> = ({
  preview,
  title,
  pageSize = 10,
  highlightNulls = true,
}) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return preview.rows;
    const q = search.toLowerCase();
    return preview.rows.filter((row) =>
      Object.values(row).some((v) => v !== null && String(v).toLowerCase().includes(q))
    );
  }, [preview.rows, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          {title && <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {visibleRows.length} of {filteredRows.length} previewed rows ({preview.total_rows} total in CSV)
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter rows..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
              <th className="px-3.5 py-2.5 font-semibold text-slate-500 dark:text-slate-400 w-10">#</th>
              {preview.columns.map((col) => (
                <th
                  key={col}
                  className="px-3.5 py-2.5 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={preview.columns.length + 1}
                  className="px-4 py-8 text-center text-slate-400 dark:text-slate-500"
                >
                  No matching rows found.
                </td>
              </tr>
            ) : (
              visibleRows.map((row, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-3.5 py-2.5 text-slate-400 font-mono">
                    {(safePage - 1) * pageSize + idx + 1}
                  </td>
                  {preview.columns.map((col) => {
                    const val = row[col];
                    const isNull = val === null || val === undefined || val === "";
                    return (
                      <td key={col} className="px-3.5 py-2.5 whitespace-nowrap max-w-[220px] truncate">
                        {isNull ? (
                          <span
                            className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              highlightNulls
                                ? "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                                : "text-slate-400"
                            }`}
                          >
                            NULL
                          </span>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-200">{String(val)}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          Page {safePage} of {totalPages}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
