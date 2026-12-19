# CleanIQ – Intelligent Dataset Cleaning Platform

CleanIQ is a full-stack AI & ML dataset quality inspection, cleaning, and visualization platform built with **React + TypeScript + Tailwind CSS + Recharts** on the frontend and **Python FastAPI + Pandas + NumPy + SQLite** on the backend.

## Key Features
- **CSV Upload & Validation**: Drag-and-drop CSV upload, format validation, file metadata display, searchable preview table, and one-click sample dirty dataset loader.
- **Automated Data Quality Detection**: Detects missing values, placeholder strings (`N/A`, `null`, `--`, `unknown`), exact duplicates, incorrect column types, whitespace/casing inconsistencies, invalid values (negative prices/ages, malformed emails), and IQR numerical outliers.
- **Configurable Cleaning Pipeline**: Remove duplicates, drop unnecessary columns, standardize whitespace & casing, cast types (`int`, `float`, `datetime`, `string`, `boolean`), cap/remove outliers, and impute missing values via mean, median, mode, custom value, or row removal.
- **Before & After Comparison**: Side-by-side dataset preview, missing values resolved, duplicates removed, rows affected, and quality score improvement.
- **Interactive Data Visualization**: Recharts charts for missing value distribution, duplicate record analysis, data quality issue breakdown, and before/after comparison.
- **SQLite Persistence & History**: Stores dataset metadata and cleaning session audit logs with full JSON pipeline details, CSV download, and delete support.
- **SaaS UI**: Responsive sidebar navigation, light/dark mode toggle, and mobile-friendly layout.

---

## Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Start the Backend (FastAPI)
```bash
cd backend
python -m venv venv

# Activate virtual environment:
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
The API will be available at `http://localhost:8000` (interactive Swagger docs at `http://localhost:8000/docs`).

### 2. Start the Frontend (React + Vite)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
The application will run at `http://localhost:5173`. Vite proxies `/api` requests automatically to `http://localhost:8000`.

### 3. Testing the Full Pipeline
1. Open `http://localhost:5173` in your browser.
2. Click **"Try Sample Dirty Dataset"** on the Dashboard (or upload `sample_data/customer_transactions_dirty.csv` on the **Upload Dataset** page).
3. Review all detected anomalies on **Data Quality Check**.
4. Configure or accept the smart cleaning defaults on **Clean Dataset** and click **Apply Cleaning Pipeline**.
5. Inspect the **Before & After** comparison, explore **Data Visualization**, download the cleaned CSV, and check **Cleaning History** for the persisted SQLite record.
