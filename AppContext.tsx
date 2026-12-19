import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api/client";
import {
  CleaningConfig,
  CleanResponse,
  DatasetMetadata,
  DatasetPreview,
  PageKey,
  QualityReport,
} from "../types";

interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
}

interface AppContextValue {
  activePage: PageKey;
  setActivePage: (page: PageKey) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  datasets: DatasetMetadata[];
  activeDataset: DatasetMetadata | null;
  originalPreview: DatasetPreview | null;
  qualityReport: QualityReport | null;
  cleanResult: CleanResponse | null;
  isLoading: boolean;
  loadingLabel: string;
  toasts: ToastMessage[];
  notify: (type: ToastMessage["type"], text: string) => void;
  dismissToast: (id: number) => void;
  refreshDatasets: () => Promise<void>;
  selectDataset: (datasetId: string) => Promise<void>;
  uploadCsv: (file: File) => Promise<void>;
  loadSample: () => Promise<void>;
  runCleaning: (config: CleaningConfig) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<PageKey>("dashboard");
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("cleaniq_dark_mode");
    return saved ? saved === "true" : false;
  });

  const [datasets, setDatasets] = useState<DatasetMetadata[]>([]);
  const [activeDataset, setActiveDataset] = useState<DatasetMetadata | null>(null);
  const [originalPreview, setOriginalPreview] = useState<DatasetPreview | null>(null);
  const [qualityReport, setQualityReport] = useState<QualityReport | null>(null);
  const [cleanResult, setCleanResult] = useState<CleanResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingLabel, setLoadingLabel] = useState<string>("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("cleaniq_dark_mode", String(darkMode));
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage["type"], text: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, type, text }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const refreshDatasets = useCallback(async () => {
    try {
      const res = await api.listDatasets();
      setDatasets(res.datasets);
    } catch (err) {
      console.error("Failed to fetch datasets:", err);
    }
  }, []);

  useEffect(() => {
    refreshDatasets();
  }, [refreshDatasets]);

  const selectDataset = useCallback(
    async (datasetId: string) => {
      setIsLoading(true);
      setLoadingLabel("Loading dataset & quality profile...");
      try {
        const bundle = await api.getDataset(datasetId);
        setActiveDataset(bundle.dataset);
        setOriginalPreview(bundle.preview);
        setQualityReport(bundle.quality_report);
        if (bundle.dataset.status === "cleaned") {
          const cmp = await api.compareDataset(datasetId);
          setCleanResult(cmp);
        } else {
          setCleanResult(null);
        }
      } catch (err: any) {
        notify("error", err.message || "Could not load dataset.");
      } finally {
        setIsLoading(false);
        setLoadingLabel("");
      }
    },
    [notify]
  );

  const uploadCsv = useCallback(
    async (file: File) => {
      setIsLoading(true);
      setLoadingLabel("Uploading CSV & running quality diagnostics...");
      try {
        const bundle = await api.uploadDataset(file);
        setActiveDataset(bundle.dataset);
        setOriginalPreview(bundle.preview);
        setQualityReport(bundle.quality_report);
        setCleanResult(null);
        await refreshDatasets();
        notify("success", `Uploaded "${bundle.dataset.filename}" (${bundle.dataset.rows_count} rows).`);
      } catch (err: any) {
        notify("error", err.message || "Upload failed.");
        throw err;
      } finally {
        setIsLoading(false);
        setLoadingLabel("");
      }
    },
    [notify, refreshDatasets]
  );

  const loadSample = useCallback(async () => {
    setIsLoading(true);
    setLoadingLabel("Loading sample dataset...");
    try {
      const bundle = await api.loadSampleDataset();
      setActiveDataset(bundle.dataset);
      setOriginalPreview(bundle.preview);
      setQualityReport(bundle.quality_report);
      setCleanResult(null);
      await refreshDatasets();
      notify("success", `Loaded sample dataset (${bundle.dataset.rows_count} rows).`);
    } catch (err: any) {
      notify("error", err.message || "Failed to load sample dataset.");
    } finally {
      setIsLoading(false);
      setLoadingLabel("");
    }
  }, [notify, refreshDatasets]);

  const runCleaning = useCallback(
    async (config: CleaningConfig) => {
      if (!activeDataset) {
        notify("error", "Please upload or select a dataset first.");
        return;
      }
      setIsLoading(true);
      setLoadingLabel("Applying Pandas & NumPy cleaning pipeline...");
      try {
        const result = await api.cleanDataset(activeDataset.id, config);
        setCleanResult(result);
        setActiveDataset((prev) =>
          prev
            ? {
                ...prev,
                status: "cleaned",
                quality_score_after: result.summary.quality_after,
              }
            : prev
        );
        await refreshDatasets();
        notify(
          "success",
          `Cleaning complete! Quality score improved from ${result.summary.quality_before}% to ${result.summary.quality_after}%.`
        );
        setActivePage("comparison");
      } catch (err: any) {
        notify("error", err.message || "Cleaning operation failed.");
      } finally {
        setIsLoading(false);
        setLoadingLabel("");
      }
    },
    [activeDataset, notify, refreshDatasets]
  );

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        darkMode,
        toggleDarkMode,
        datasets,
        activeDataset,
        originalPreview,
        qualityReport,
        cleanResult,
        isLoading,
        loadingLabel,
        toasts,
        notify,
        dismissToast,
        refreshDatasets,
        selectDataset,
        uploadCsv,
        loadSample,
        runCleaning,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
};
