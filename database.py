import sqlite3
from pathlib import Path
from contextlib import contextmanager

BASE_DIR = Path(__file__).resolve().parent
STORAGE_DIR = BASE_DIR / "storage"
UPLOADS_DIR = STORAGE_DIR / "uploads"
CLEANED_DIR = STORAGE_DIR / "cleaned"
DB_PATH = STORAGE_DIR / "cleaniq.db"


def ensure_directories() -> None:
    STORAGE_DIR.mkdir(parents=True, exist_ok=True)
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    CLEANED_DIR.mkdir(parents=True, exist_ok=True)


def init_db() -> None:
    ensure_directories()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS datasets (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                file_size INTEGER NOT NULL,
                rows_count INTEGER NOT NULL,
                columns_count INTEGER NOT NULL,
                original_path TEXT NOT NULL,
                cleaned_path TEXT,
                quality_score_before REAL NOT NULL,
                quality_score_after REAL,
                status TEXT NOT NULL DEFAULT 'uploaded',
                created_at TEXT NOT NULL
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS cleaning_history (
                id TEXT PRIMARY KEY,
                dataset_id TEXT NOT NULL,
                dataset_name TEXT NOT NULL,
                operations_json TEXT NOT NULL,
                rows_before INTEGER NOT NULL,
                rows_after INTEGER NOT NULL,
                cols_before INTEGER NOT NULL,
                cols_after INTEGER NOT NULL,
                missing_before INTEGER NOT NULL,
                missing_after INTEGER NOT NULL,
                duplicates_removed INTEGER NOT NULL,
                outliers_handled INTEGER NOT NULL,
                invalid_fixed INTEGER NOT NULL,
                rows_affected INTEGER NOT NULL,
                quality_before REAL NOT NULL,
                quality_after REAL NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (dataset_id) REFERENCES datasets (id) ON DELETE CASCADE
            )
            """
        )
        conn.commit()


@contextmanager
def get_connection():
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
    finally:
        conn.close()
