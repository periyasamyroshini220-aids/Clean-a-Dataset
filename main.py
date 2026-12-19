import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from cleaner import analyze_dataset, apply_cleaning_pipeline, df_to_preview
from database import CLEANED_DIR, UPLOADS_DIR, get_connection, init_db
from models import CleaningConfig

app = FastAPI(
    title="CleanIQ – Intelligent Dataset Cleaning Platform API",
    version="1.0.0",
    description="AI & ML Dataset Quality Detection, Cleaning, and Analytics Backend",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _read_csv_safe(path: Path) -> pd.DataFrame:
    try:
        return pd.read_csv(path, keep_default_na=True)
    except UnicodeDecodeError:
        return pd.read_csv(path, encoding="latin-1", keep_default_na=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV file: {str(exc)}")


def _register_dataset(filename: str, raw_bytes: bytes) -> Dict[str, Any]:
    dataset_id = str(uuid.uuid4())
    safe_name = Path(filename).name.replace(" ", "_")
    original_path = UPLOADS_DIR / f"{dataset_id}_{safe_name}"
    original_path.write_bytes(raw_bytes)

    df = _read_csv_safe(original_path)
    if df.empty or len(df.columns) == 0:
        original_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Uploaded CSV file contains no data or columns.")

    quality_report = analyze_dataset(df)
    preview = df_to_preview(df, max_rows=100)
    created_at = _now_iso()

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO datasets (
                id, filename, file_size, rows_count, columns_count,
                original_path, cleaned_path, quality_score_before,
                quality_score_after, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                dataset_id,
                filename,
                len(raw_bytes),
                int(len(df)),
                int(len(df.columns)),
                str(original_path),
                None,
                quality_report["quality_score"],
                None,
                "uploaded",
                created_at,
            ),
        )
        conn.commit()

    return {
        "dataset": {
            "id": dataset_id,
            "filename": filename,
            "file_size": len(raw_bytes),
            "rows_count": int(len(df)),
            "columns_count": int(len(df.columns)),
            "quality_score_before": quality_report["quality_score"],
            "quality_score_after": None,
            "status": "uploaded",
            "created_at": created_at,
        },
        "preview": preview,
        "quality_report": quality_report,
    }


@app.get("/api/health")
def health_check() -> Dict[str, str]:
    return {"status": "ok", "service": "CleanIQ API"}


@app.post("/api/datasets/upload")
async def upload_dataset(file: UploadFile = File(...)) -> Dict[str, Any]:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Invalid file format. Only .csv files are supported.")

    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    return _register_dataset(file.filename, raw_bytes)


@app.post("/api/datasets/load-sample")
def load_sample_dataset() -> Dict[str, Any]:
    sample_path = Path(__file__).resolve().parent.parent / "sample_data" / "customer_transactions_dirty.csv"
    if not sample_path.exists():
        raise HTTPException(status_code=404, detail="Sample dataset file not found on server.")
    raw_bytes = sample_path.read_bytes()
    return _register_dataset("customer_transactions_dirty.csv", raw_bytes)


@app.get("/api/datasets")
def list_datasets():
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, filename, file_size, rows_count, columns_count,
                   quality_score_before, quality_score_after, status, created_at
            FROM datasets
            ORDER BY created_at DESC
            """
        ).fetchall()
    return {"datasets": [dict(r) for r in rows]}


@app.get("/api/datasets/{dataset_id}")
def get_dataset(dataset_id: str) -> Dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM datasets WHERE id = ?", (dataset_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    record = dict(row)
    orig_df = _read_csv_safe(Path(record["original_path"]))
    quality_report = analyze_dataset(orig_df)
    preview = df_to_preview(orig_df, max_rows=100)

    cleaned_preview = None
    after_report = None
    if record["cleaned_path"] and Path(record["cleaned_path"]).exists():
        cleaned_df = _read_csv_safe(Path(record["cleaned_path"]))
        cleaned_preview = df_to_preview(cleaned_df, max_rows=100)
        after_report = analyze_dataset(cleaned_df)

    return {
        "dataset": {
            "id": record["id"],
            "filename": record["filename"],
            "file_size": record["file_size"],
            "rows_count": record["rows_count"],
            "columns_count": record["columns_count"],
            "quality_score_before": record["quality_score_before"],
            "quality_score_after": record["quality_score_after"],
            "status": record["status"],
            "created_at": record["created_at"],
        },
        "preview": preview,
        "quality_report": quality_report,
        "cleaned_preview": cleaned_preview,
        "after_report": after_report,
    }


@app.get("/api/datasets/{dataset_id}/quality")
def get_quality_report(dataset_id: str) -> Dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM datasets WHERE id = ?", (dataset_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    df = _read_csv_safe(Path(row["original_path"]))
    return {"dataset_id": dataset_id, "filename": row["filename"], "quality_report": analyze_dataset(df)}


@app.post("/api/datasets/{dataset_id}/clean")
def clean_dataset(dataset_id: str, config: CleaningConfig) -> Dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM datasets WHERE id = ?", (dataset_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    record = dict(row)
    orig_df = _read_csv_safe(Path(record["original_path"]))
    cleaned_df, summary = apply_cleaning_pipeline(orig_df, config)

    cleaned_filename = f"{dataset_id}_cleaned_{Path(record['filename']).name.replace(' ', '_')}"
    cleaned_path = CLEANED_DIR / cleaned_filename
    cleaned_df.to_csv(cleaned_path, index=False)

    history_id = str(uuid.uuid4())
    created_at = _now_iso()

    with get_connection() as conn:
        conn.execute(
            """
            UPDATE datasets
            SET cleaned_path = ?, quality_score_after = ?, status = 'cleaned'
            WHERE id = ?
            """,
            (str(cleaned_path), summary["quality_after"], dataset_id),
        )
        conn.execute(
            """
            INSERT INTO cleaning_history (
                id, dataset_id, dataset_name, operations_json,
                rows_before, rows_after, cols_before, cols_after,
                missing_before, missing_after, duplicates_removed,
                outliers_handled, invalid_fixed, rows_affected,
                quality_before, quality_after, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                history_id,
                dataset_id,
                record["filename"],
                json.dumps(config.model_dump()),
                summary["rows_before"],
                summary["rows_after"],
                summary["cols_before"],
                summary["cols_after"],
                summary["missing_before"],
                summary["missing_after"],
                summary["duplicates_removed"],
                summary["outliers_handled"],
                summary["invalid_fixed"],
                summary["rows_affected"],
                summary["quality_before"],
                summary["quality_after"],
                created_at,
            ),
        )
        conn.commit()

    return {
        "history_id": history_id,
        "dataset_id": dataset_id,
        "filename": record["filename"],
        "summary": summary,
        "original_preview": df_to_preview(orig_df, max_rows=100),
        "cleaned_preview": df_to_preview(cleaned_df, max_rows=100),
        "cleaned_at": created_at,
    }


@app.get("/api/datasets/{dataset_id}/compare")
def compare_dataset(dataset_id: str) -> Dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM datasets WHERE id = ?", (dataset_id,)).fetchone()
        hist = conn.execute(
            "SELECT * FROM cleaning_history WHERE dataset_id = ? ORDER BY created_at DESC LIMIT 1",
            (dataset_id,),
        ).fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    record = dict(row)
    if not record["cleaned_path"] or not Path(record["cleaned_path"]).exists():
        raise HTTPException(status_code=400, detail="Dataset has not been cleaned yet.")

    orig_df = _read_csv_safe(Path(record["original_path"]))
    cleaned_df = _read_csv_safe(Path(record["cleaned_path"]))

    before_report = analyze_dataset(orig_df)
    after_report = analyze_dataset(cleaned_df)
    hist_dict = dict(hist) if hist else {}

    summary = {
        "rows_before": int(len(orig_df)),
        "rows_after": int(len(cleaned_df)),
        "cols_before": int(len(orig_df.columns)),
        "cols_after": int(len(cleaned_df.columns)),
        "missing_before": int(orig_df.isna().sum().sum()),
        "missing_after": int(cleaned_df.isna().sum().sum()),
        "duplicates_removed": hist_dict.get("duplicates_removed", 0),
        "outliers_handled": hist_dict.get("outliers_handled", 0),
        "invalid_fixed": hist_dict.get("invalid_fixed", 0),
        "rows_affected": hist_dict.get("rows_affected", 0),
        "quality_before": before_report["quality_score"],
        "quality_after": after_report["quality_score"],
        "quality_improvement": round(after_report["quality_score"] - before_report["quality_score"], 1),
        "before_report": before_report,
        "after_report": after_report,
    }

    return {
        "dataset_id": dataset_id,
        "filename": record["filename"],
        "summary": summary,
        "original_preview": df_to_preview(orig_df, max_rows=100),
        "cleaned_preview": df_to_preview(cleaned_df, max_rows=100),
    }


@app.get("/api/datasets/{dataset_id}/download")
def download_cleaned_dataset(dataset_id: str):
    with get_connection() as conn:
        row = conn.execute("SELECT filename, cleaned_path FROM datasets WHERE id = ?", (dataset_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    if not row["cleaned_path"] or not Path(row["cleaned_path"]).exists():
        raise HTTPException(status_code=400, detail="No cleaned dataset available for download. Clean it first.")

    download_name = f"cleaned_{row['filename']}"
    return FileResponse(
        path=row["cleaned_path"],
        media_type="text/csv",
        filename=download_name,
    )


@app.get("/api/history")
def list_history() -> Dict[str, Any]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT * FROM cleaning_history
            ORDER BY created_at DESC
            """
        ).fetchall()
    history = []
    for r in rows:
        item = dict(r)
        item["operations"] = json.loads(item.pop("operations_json"))
        history.append(item)
    return {"history": history}


@app.get("/api/history/{history_id}")
def get_history_detail(history_id: str) -> Dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM cleaning_history WHERE id = ?", (history_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Cleaning history record not found.")
    item = dict(row)
    item["operations"] = json.loads(item.pop("operations_json"))
    return {"record": item}


@app.delete("/api/history/{history_id}")
def delete_history_record(history_id: str) -> Dict[str, str]:
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM cleaning_history WHERE id = ?", (history_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Cleaning history record not found.")
    return {"status": "deleted", "id": history_id}


@app.delete("/api/datasets/{dataset_id}")
def delete_dataset(dataset_id: str) -> Dict[str, str]:
    with get_connection() as conn:
        row = conn.execute("SELECT original_path, cleaned_path FROM datasets WHERE id = ?", (dataset_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Dataset not found.")
        conn.execute("DELETE FROM datasets WHERE id = ?", (dataset_id,))
        conn.commit()

    if row["original_path"]:
        Path(row["original_path"]).unlink(missing_ok=True)
    if row["cleaned_path"]:
        Path(row["cleaned_path"]).unlink(missing_ok=True)

    return {"status": "deleted", "id": dataset_id}


@app.get("/api/dashboard/stats")
def get_dashboard_stats() -> Dict[str, Any]:
    with get_connection() as conn:
        ds_stats = conn.execute(
            """
            SELECT COUNT(*) as total_datasets,
                   COALESCE(SUM(rows_count), 0) as total_rows_uploaded,
                   COALESCE(AVG(quality_score_before), 0) as avg_quality_before,
                   COALESCE(AVG(quality_score_after), 0) as avg_quality_after
            FROM datasets
            """
        ).fetchone()
        hist_stats = conn.execute(
            """
            SELECT COUNT(*) as total_cleanings,
                   COALESCE(SUM(duplicates_removed), 0) as total_duplicates_removed,
                   COALESCE(SUM(missing_before - missing_after), 0) as total_missing_resolved,
                   COALESCE(SUM(outliers_handled), 0) as total_outliers_handled,
                   COALESCE(SUM(rows_affected), 0) as total_rows_affected
            FROM cleaning_history
            """
        ).fetchone()
        recent_history = conn.execute(
            """
            SELECT id, dataset_id, dataset_name, rows_before, rows_after,
                   quality_before, quality_after, duplicates_removed, created_at
            FROM cleaning_history
            ORDER BY created_at DESC
            LIMIT 5
            """
        ).fetchall()

    return {
        "total_datasets": ds_stats["total_datasets"],
        "total_rows_uploaded": ds_stats["total_rows_uploaded"],
        "avg_quality_before": round(float(ds_stats["avg_quality_before"]), 1),
        "avg_quality_after": round(float(ds_stats["avg_quality_after"]), 1),
        "total_cleanings": hist_stats["total_cleanings"],
        "total_duplicates_removed": hist_stats["total_duplicates_removed"],
        "total_missing_resolved": hist_stats["total_missing_resolved"],
        "total_outliers_handled": hist_stats["total_outliers_handled"],
        "total_rows_affected": hist_stats["total_rows_affected"],
        "recent_sessions": [dict(r) for r in recent_history],
    }
