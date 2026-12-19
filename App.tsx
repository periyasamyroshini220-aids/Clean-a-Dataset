import React from "react";
import { Layout } from "./components/Layout";
import { AppProvider, useApp } from "./context/AppContext";
import { AboutProject } from "./pages/AboutProject";
import { BeforeAfterComparison } from "./pages/BeforeAfterComparison";
import { CleanDataset } from "./pages/CleanDataset";
import { CleaningHistory } from "./pages/CleaningHistory";
import { Dashboard } from "./pages/Dashboard";
import { DataQualityCheck } from "./pages/DataQualityCheck";
import { DataVisualization } from "./pages/DataVisualization";
import { UploadDataset } from "./pages/UploadDataset";

const PageRouter: React.FC = () => {
  const { activePage } = useApp();

  switch (activePage) {
    case "dashboard":
      return <Dashboard />;
    case "upload":
      return <UploadDataset />;
    case "quality":
      return <DataQualityCheck />;
    case "clean":
      return <CleanDataset />;
    case "comparison":
      return <BeforeAfterComparison />;
    case "visualization":
      return <DataVisualization />;
    case "history":
      return <CleaningHistory />;
    case "about":
      return <AboutProject />;
    default:
      return <Dashboard />;
  }
};

export function App() {
  return (
    <AppProvider>
      <Layout>
        <PageRouter />
      </Layout>
    </AppProvider>
  );
}

export default App;
