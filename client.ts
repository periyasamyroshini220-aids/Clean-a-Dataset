import {
  CleaningConfig,
  CleaningHistoryItem,
  CleanResponse,
  DashboardStats,
  DatasetMetadata,
  DatasetPreview,
  QualityReport,
} from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, options);
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) {
        message = typeof errBody.detail === "string" ? errBody.detail : JSON.stringify(errBody.detail);
      }
    } catch {
      // Fallback to status text
      message = res.statusText || message;
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export interface DatasetBundle {
  dataset: DatasetMetadata;
  preview: DatasetPreview;
  quality_report: QualityReport;
  cleaned_preview?: DatasetPreview | null;
  after_report?: QualityReport | null;
}

export const api = {
  health: () => request<{ status: string }>("/health"),

  uploadDataset: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return request<DatasetBundle>("/datasets/upload", {
      method: "POST",
      body: formData,
    });
  },

  loadSampleDataset: () =>
    request<DatasetBundle>("/datasets/load-sample", {
      method: "POST",
    }),

  listDatasets: () => request<{ datasets: DatasetMetadata[] }>("/datasets"),

  getDataset: (datasetId: string) => request<DatasetBundle>(`/datasets/${datasetId}`),

  cleanDataset: (datasetId: string, config: CleaningConfig) =>
    request<CleanResponse>(`/datasets/${datasetId}/clean`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    }),

  compareDataset: (datasetId: string) => request<CleanResponse>(`/datasets/${datasetId}/compare`),

  getDownloadUrl: (datasetId: string) => `${API_BASE}/datasets/${datasetId}/download`,

  listHistory: () => request<{ history: CleaningHistoryItem[] }>("/history"),

  deleteHistory: (historyId: string) =>
    request<{ status: string; id: string }>(`/history/${historyId}`, {
      method: "DELETE",
    }),

  deleteDataset: (datasetId: string) =>
    request<{ status: string; id: string }>(`/datasets/${datasetId}`, {
      method: "DELETE",
    }),

  getDashboardStats: () => request<DashboardStats>("/dashboard/stats"),
};
