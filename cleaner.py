import math
import re
from typing import Any, Dict, List, Tuple
import numpy as np
import pandas as pd

from models import CleaningConfig

PLACEHOLDER_STRINGS = {
    "",
    "na",
    "n/a",
    "nan",
    "null",
    "none",
    "nil",
    "unknown",
    "missing",
    "?",
    "??",
    "-",
    "--",
    "---",
    "invalid",
    "error",
}

NON_NEGATIVE_COL_HINTS = (
    "age",
    "price",
    "cost",
    "amount",
    "salary",
    "revenue",
    "qty",
    "quantity",
    "count",
    "total",
    "score",
    "rating",
    "weight",
    "height",
    "years",
    "income",
    "balance",
)

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def _safe_value(val: Any) -> Any:
    if val is None:
        return None
    if isinstance(val, (float, np.floating)):
        if math.isnan(float(val)) or math.isinf(float(val)):
            return None
        return round(float(val), 4)
    if isinstance(val, (int, np.integer)):
        return int(val)
    if isinstance(val, (bool, np.bool_)):
        return bool(val)
    if pd.isna(val):
        return None
    if isinstance(val, pd.Timestamp):
        return val.isoformat()
    return str(val)


def df_to_preview(df: pd.DataFrame, max_rows: int = 100) -> Dict[str, Any]:
    subset = df.head(max_rows)
    columns = [str(c) for c in subset.columns]
    rows: List[Dict[str, Any]] = []
    for _, row in subset.iterrows():
        record = {str(col): _safe_value(row[col]) for col in subset.columns}
        rows.append(record)
    return {
        "columns": columns,
        "rows": rows,
        "preview_count": len(rows),
        "total_rows": int(len(df)),
    }


def _is_placeholder(val: Any) -> bool:
    if pd.isna(val):
        return False
    if isinstance(val, str):
        return val.strip().lower() in PLACEHOLDER_STRINGS
    return False


def _detect_column_type_issue(series: pd.Series) -> Dict[str, Any] | None:
    if pd.api.types.is_object_dtype(series) or pd.api.types.is_string_dtype(series):
        non_null = series.dropna().astype(str).map(str.strip)
        non_null = non_null[~non_null.str.lower().isin(PLACEHOLDER_STRINGS)]
        if len(non_null) == 0:
            return None

        numeric_parsed = pd.to_numeric(non_null, errors="coerce")
        numeric_ratio = float(numeric_parsed.notna().mean())
        if numeric_ratio >= 0.7:
            return {
                "column": str(series.name),
                "current_type": str(series.dtype),
                "suggested_type": "numeric",
                "confidence": round(numeric_ratio * 100, 1),
                "reason": f"{round(numeric_ratio * 100, 1)}% of non-empty values are numeric strings",
            }

        datetime_parsed = pd.to_datetime(non_null, errors="coerce", format="mixed")
        datetime_ratio = float(datetime_parsed.notna().mean())
        if datetime_ratio >= 0.7:
            return {
                "column": str(series.name),
                "current_type": str(series.dtype),
                "suggested_type": "datetime",
                "confidence": round(datetime_ratio * 100, 1),
                "reason": f"{round(datetime_ratio * 100, 1)}% of non-empty values match date/time formats",
            }
    return None


def analyze_dataset(df: pd.DataFrame) -> Dict[str, Any]:
    total_rows = int(len(df))
    total_cols = int(len(df.columns))
    total_cells = max(total_rows * total_cols, 1)

    duplicate_mask = df.duplicated(keep="first")
    duplicate_rows = int(duplicate_mask.sum())

    column_profiles: List[Dict[str, Any]] = []
    incorrect_types: List[Dict[str, Any]] = []
    formatting_issues: List[Dict[str, Any]] = []
    invalid_values: List[Dict[str, Any]] = []
    outliers_summary: List[Dict[str, Any]] = []

    total_missing = 0
    total_placeholders = 0
    total_formatting_cells = 0
    total_invalid_cells = 0
    total_outliers = 0

    for col in df.columns:
        col_name = str(col)
        series = df[col]
        null_count = int(series.isna().sum())
        total_missing += null_count

        placeholder_count = 0
        whitespace_count = 0
        inconsistent_case_count = 0
        col_invalid_count = 0
        col_outlier_count = 0
        outlier_bounds = None

        if pd.api.types.is_object_dtype(series) or pd.api.types.is_string_dtype(series):
            non_null_str = series.dropna().astype(str)
            placeholder_mask = non_null_str.map(lambda s: s.strip().lower() in PLACEHOLDER_STRINGS)
            placeholder_count = int(placeholder_mask.sum())
            total_placeholders += placeholder_count
            col_invalid_count += placeholder_count

            valid_str = non_null_str[~placeholder_mask]
            if len(valid_str) > 0:
                ws_mask = valid_str != valid_str.str.strip()
                whitespace_count = int(ws_mask.sum())

                # Detect inconsistent casing across semantically identical text values
                stripped = valid_str.str.strip()
                lower_counts = stripped.str.lower().nunique()
                exact_counts = stripped.nunique()
                if lower_counts < exact_counts and exact_counts <= max(50, int(len(stripped) * 0.6)):
                    inconsistent_case_count = int(exact_counts - lower_counts)

                if whitespace_count > 0 or inconsistent_case_count > 0:
                    total_formatting_cells += whitespace_count + inconsistent_case_count
                    formatting_issues.append(
                        {
                            "column": col_name,
                            "whitespace_issues": whitespace_count,
                            "case_variants": inconsistent_case_count,
                            "description": (
                                f"{whitespace_count} leading/trailing space(s), "
                                f"{inconsistent_case_count} inconsistent case variant(s)"
                            ),
                        }
                    )

                if "email" in col_name.lower():
                    invalid_email_mask = ~stripped.map(lambda s: bool(EMAIL_REGEX.match(s)))
                    bad_emails = int(invalid_email_mask.sum())
                    if bad_emails > 0:
                        col_invalid_count += bad_emails
                        invalid_values.append(
                            {
                                "column": col_name,
                                "issue_type": "Invalid Email Format",
                                "count": bad_emails,
                                "sample": stripped[invalid_email_mask].head(3).tolist(),
                            }
                        )

            # Check numeric/datetime type issues
            type_issue = _detect_column_type_issue(series)
            if type_issue:
                incorrect_types.append(type_issue)

            # Also inspect numeric-like strings for negative values & outliers when hinted
            numeric_coerced = pd.to_numeric(valid_str, errors="coerce").dropna()
            if len(numeric_coerced) >= 4 and len(numeric_coerced) / max(len(valid_str), 1) >= 0.6:
                if any(hint in col_name.lower() for hint in NON_NEGATIVE_COL_HINTS):
                    neg_count = int((numeric_coerced < 0).sum())
                    if neg_count > 0:
                        col_invalid_count += neg_count
                        invalid_values.append(
                            {
                                "column": col_name,
                                "issue_type": "Negative Value in Non-Negative Column",
                                "count": neg_count,
                                "sample": [_safe_value(v) for v in numeric_coerced[numeric_coerced < 0].head(3)],
                            }
                        )
                q1 = float(numeric_coerced.quantile(0.25))
                q3 = float(numeric_coerced.quantile(0.75))
                iqr = q3 - q1
                if iqr > 0:
                    lower = q1 - 1.5 * iqr
                    upper = q3 + 1.5 * iqr
                    out_mask = (numeric_coerced < lower) | (numeric_coerced > upper)
                    col_outlier_count = int(out_mask.sum())
                    if col_outlier_count > 0:
                        total_outliers += col_outlier_count
                        outlier_bounds = {"lower": round(lower, 2), "upper": round(upper, 2)}
                        outliers_summary.append(
                            {
                                "column": col_name,
                                "count": col_outlier_count,
                                "lower_bound": round(lower, 2),
                                "upper_bound": round(upper, 2),
                                "min_val": _safe_value(numeric_coerced.min()),
                                "max_val": _safe_value(numeric_coerced.max()),
                            }
                        )

        elif pd.api.types.is_numeric_dtype(series):
            clean_num = series.replace([np.inf, -np.inf], np.nan).dropna()
            inf_count = int(np.isinf(series.dropna().to_numpy(dtype=float)).sum()) if len(series.dropna()) else 0
            if inf_count > 0:
                col_invalid_count += inf_count
                invalid_values.append(
                    {
                        "column": col_name,
                        "issue_type": "Infinite Values",
                        "count": inf_count,
                        "sample": ["inf"],
                    }
                )

            if any(hint in col_name.lower() for hint in NON_NEGATIVE_COL_HINTS):
                neg_count = int((clean_num < 0).sum())
                if neg_count > 0:
                    col_invalid_count += neg_count
                    invalid_values.append(
                        {
                            "column": col_name,
                            "issue_type": "Negative Value in Non-Negative Column",
                            "count": neg_count,
                            "sample": [_safe_value(v) for v in clean_num[clean_num < 0].head(3)],
                        }
                    )

            if len(clean_num) >= 4:
                q1 = float(clean_num.quantile(0.25))
                q3 = float(clean_num.quantile(0.75))
                iqr = q3 - q1
                if iqr > 0:
                    lower = q1 - 1.5 * iqr
                    upper = q3 + 1.5 * iqr
                    out_mask = (clean_num < lower) | (clean_num > upper)
                    col_outlier_count = int(out_mask.sum())
                    if col_outlier_count > 0:
                        total_outliers += col_outlier_count
                        outlier_bounds = {"lower": round(lower, 2), "upper": round(upper, 2)}
                        outliers_summary.append(
                            {
                                "column": col_name,
                                "count": col_outlier_count,
                                "lower_bound": round(lower, 2),
                                "upper_bound": round(upper, 2),
                                "min_val": _safe_value(clean_num.min()),
                                "max_val": _safe_value(clean_num.max()),
                            }
                        )

        if placeholder_count > 0:
            invalid_values.append(
                {
                    "column": col_name,
                    "issue_type": "Placeholder Strings (N/A, null, --, etc.)",
                    "count": placeholder_count,
                    "sample": series.dropna()
                    .astype(str)[series.dropna().astype(str).map(lambda s: s.strip().lower() in PLACEHOLDER_STRINGS)]
                    .head(3)
                    .tolist(),
                }
            )

        total_invalid_cells += col_invalid_count

        column_profiles.append(
            {
                "column": col_name,
                "dtype": str(series.dtype),
                "non_null_count": int(total_rows - null_count),
                "missing_count": null_count,
                "missing_pct": round((null_count / max(total_rows, 1)) * 100, 2),
                "placeholder_count": placeholder_count,
                "unique_count": int(series.nunique(dropna=True)),
                "outliers_count": col_outlier_count,
                "outlier_bounds": outlier_bounds,
                "invalid_count": col_invalid_count,
                "whitespace_count": whitespace_count,
            }
        )

    # Calculate deterministic Quality Score (0 - 100)
    missing_penalty = ((total_missing + total_placeholders) / total_cells) * 45.0
    duplicate_penalty = (duplicate_rows / max(total_rows, 1)) * 25.0
    invalid_penalty = (total_invalid_cells / total_cells) * 20.0
    outlier_penalty = (total_outliers / total_cells) * 15.0
    formatting_penalty = (total_formatting_cells / total_cells) * 15.0
    type_penalty = (len(incorrect_types) / max(total_cols, 1)) * 15.0

    raw_score = 100.0 - (
        missing_penalty
        + duplicate_penalty
        + invalid_penalty
        + outlier_penalty
        + formatting_penalty
        + type_penalty
    )
    quality_score = round(max(0.0, min(100.0, raw_score)), 1)

    return {
        "total_rows": total_rows,
        "total_columns": total_cols,
        "duplicate_rows": duplicate_rows,
        "total_missing_values": total_missing,
        "total_placeholder_values": total_placeholders,
        "total_invalid_values": total_invalid_cells,
        "total_outliers": total_outliers,
        "total_formatting_issues": total_formatting_cells,
        "incorrect_type_count": len(incorrect_types),
        "quality_score": quality_score,
        "columns": column_profiles,
        "incorrect_types": incorrect_types,
        "formatting_issues": formatting_issues,
        "invalid_values": invalid_values,
        "outliers": outliers_summary,
    }


def apply_cleaning_pipeline(df_orig: pd.DataFrame, config: CleaningConfig) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    before_report = analyze_dataset(df_orig)
    df = df_orig.copy()
    df["__orig_row_id__"] = np.arange(len(df))

    rows_before = int(len(df_orig))
    cols_before = int(len(df_orig.columns))
    missing_before = int(df_orig.isna().sum().sum())

    outliers_handled = 0
    invalid_fixed = 0

    # 1. Drop unnecessary columns
    cols_to_drop = [c for c in config.drop_columns if c in df.columns]
    if cols_to_drop:
        df = df.drop(columns=cols_to_drop)

    data_cols = [c for c in df.columns if c != "__orig_row_id__"]

    # 2. Convert placeholder strings and inf/-inf to NaN
    if config.convert_placeholders_to_nan:
        for col in data_cols:
            if pd.api.types.is_object_dtype(df[col]) or pd.api.types.is_string_dtype(df[col]):
                mask = df[col].map(_is_placeholder)
                count = int(mask.sum())
                if count > 0:
                    invalid_fixed += count
                    df.loc[mask, col] = np.nan
            elif pd.api.types.is_numeric_dtype(df[col]):
                inf_mask = df[col].isin([np.inf, -np.inf])
                count = int(inf_mask.sum())
                if count > 0:
                    invalid_fixed += count
                    df.loc[inf_mask, col] = np.nan

    # 3. Standardize text formatting (whitespace + case normalization)
    text_cfg = config.text_standardization
    target_text_cols = (
        [c for c in text_cfg.target_columns if c in data_cols]
        if text_cfg.target_columns
        else [c for c in data_cols if pd.api.types.is_object_dtype(df[c]) or pd.api.types.is_string_dtype(df[c])]
    )
    for col in target_text_cols:
        if not (pd.api.types.is_object_dtype(df[col]) or pd.api.types.is_string_dtype(df[col])):
            continue
        non_null_mask = df[col].notna()
        if text_cfg.trim_whitespace:
            df.loc[non_null_mask, col] = df.loc[non_null_mask, col].astype(str).str.strip()
        if text_cfg.case_mode == "lower":
            df.loc[non_null_mask, col] = df.loc[non_null_mask, col].astype(str).str.lower()
        elif text_cfg.case_mode == "upper":
            df.loc[non_null_mask, col] = df.loc[non_null_mask, col].astype(str).str.upper()
        elif text_cfg.case_mode == "title":
            # Avoid title-casing email columns unless explicitly forced
            if "email" not in str(col).lower():
                df.loc[non_null_mask, col] = df.loc[non_null_mask, col].astype(str).str.title()

    # 4. Initial type parsing (cast to float/datetime/string/boolean; defer strict int until after missing handling)
    deferred_int_cols: List[str] = []
    for col, target_type in config.type_conversions.items():
        if col not in df.columns:
            continue
        if target_type == "int":
            df[col] = pd.to_numeric(df[col], errors="coerce")
            deferred_int_cols.append(col)
        elif target_type == "float":
            df[col] = pd.to_numeric(df[col], errors="coerce")
        elif target_type == "datetime":
            parsed = pd.to_datetime(df[col], errors="coerce", format="mixed")
            df[col] = parsed.dt.strftime("%Y-%m-%d")
        elif target_type == "string":
            df[col] = df[col].where(df[col].isna(), df[col].astype(str))
        elif target_type == "boolean":
            truthy = {"true", "1", "yes", "y", "t"}
            falsy = {"false", "0", "no", "n", "f"}

            def _to_bool(v: Any):
                if pd.isna(v):
                    return np.nan
                s = str(v).strip().lower()
                if s in truthy:
                    return True
                if s in falsy:
                    return False
                return np.nan

            df[col] = df[col].map(_to_bool)

    # 5. Handle invalid negative values in non-negative columns
    if config.negative_value_strategy != "none":
        for col in [c for c in df.columns if c != "__orig_row_id__"]:
            if pd.api.types.is_numeric_dtype(df[col]) and any(
                hint in str(col).lower() for hint in NON_NEGATIVE_COL_HINTS
            ):
                neg_mask = df[col] < 0
                neg_count = int(neg_mask.sum())
                if neg_count > 0:
                    invalid_fixed += neg_count
                    if config.negative_value_strategy == "to_nan":
                        df.loc[neg_mask, col] = np.nan
                    elif config.negative_value_strategy == "abs":
                        df.loc[neg_mask, col] = df.loc[neg_mask, col].abs()
                    elif config.negative_value_strategy == "drop_rows":
                        df = df.loc[~neg_mask].copy()

    # 6. Handle outliers via IQR
    if config.outlier_strategy != "none":
        for col in [c for c in df.columns if c != "__orig_row_id__"]:
            if pd.api.types.is_numeric_dtype(df[col]):
                clean_num = df[col].dropna()
                if len(clean_num) < 4:
                    continue
                q1 = float(clean_num.quantile(0.25))
                q3 = float(clean_num.quantile(0.75))
                iqr = q3 - q1
                if iqr <= 0:
                    continue
                lower = q1 - 1.5 * iqr
                upper = q3 + 1.5 * iqr
                out_mask = (df[col] < lower) | (df[col] > upper)
                out_count = int(out_mask.sum())
                if out_count > 0:
                    outliers_handled += out_count
                    if config.outlier_strategy == "cap_iqr":
                        df[col] = df[col].clip(lower=round(lower, 2), upper=round(upper, 2))
                    elif config.outlier_strategy == "remove_rows":
                        df = df.loc[~out_mask].copy()

    # 7. Handle missing values (per-column overrides first, then default strategy)
    mv_cfg = config.missing_values
    remaining_cols = [c for c in df.columns if c != "__orig_row_id__"]
    for col in remaining_cols:
        strategy = mv_cfg.column_strategies.get(col, mv_cfg.default_strategy)
        if strategy == "none" or df[col].isna().sum() == 0:
            continue

        if strategy == "drop_rows":
            df = df.dropna(subset=[col]).copy()
        elif strategy == "mean":
            if pd.api.types.is_numeric_dtype(df[col]):
                fill_val = float(df[col].mean())
                if not math.isnan(fill_val):
                    df[col] = df[col].fillna(round(fill_val, 2))
        elif strategy == "median":
            if pd.api.types.is_numeric_dtype(df[col]):
                fill_val = float(df[col].median())
                if not math.isnan(fill_val):
                    df[col] = df[col].fillna(round(fill_val, 2))
        elif strategy == "mode":
            mode_vals = df[col].mode(dropna=True)
            if len(mode_vals) > 0:
                df[col] = df[col].fillna(mode_vals.iloc[0])
        elif strategy == "custom":
            custom_val = mv_cfg.column_custom_values.get(col, mv_cfg.custom_value)
            if custom_val is not None and custom_val != "":
                if pd.api.types.is_numeric_dtype(df[col]):
                    try:
                        df[col] = df[col].fillna(float(custom_val))
                    except ValueError:
                        pass
                else:
                    df[col] = df[col].fillna(custom_val)

    # Finalize deferred integer conversions cleanly
    for col in deferred_int_cols:
        if col in df.columns:
            if df[col].isna().sum() == 0:
                df[col] = df[col].round().astype("int64")
            else:
                df[col] = df[col].round().astype("Int64")

    # 8. Remove duplicate rows (evaluated on cleaned feature columns)
    duplicates_removed = 0
    feature_cols = [c for c in df.columns if c != "__orig_row_id__"]
    if config.remove_duplicates and len(feature_cols) > 0:
        dup_mask = df.duplicated(subset=feature_cols, keep=config.duplicate_keep)
        duplicates_removed = int(dup_mask.sum())
        if duplicates_removed > 0:
            df = df.loc[~dup_mask].copy()

    # Compute exact rows_affected = removed rows + surviving rows whose values changed
    surviving_ids = set(df["__orig_row_id__"].tolist())
    rows_removed = rows_before - int(len(df))
    rows_modified = 0
    common_cols = [c for c in feature_cols if c in df_orig.columns]
    if common_cols and surviving_ids:
        for _, cleaned_row in df.iterrows():
            orig_id = int(cleaned_row["__orig_row_id__"])
            orig_row = df_orig.iloc[orig_id]
            changed = False
            for c in common_cols:
                v1 = _safe_value(orig_row[c])
                v2 = _safe_value(cleaned_row[c])
                if v1 != v2:
                    changed = True
                    break
            if changed:
                rows_modified += 1

    rows_affected = rows_removed + rows_modified
    cleaned_df = df.drop(columns=["__orig_row_id__"]).reset_index(drop=True)

    after_report = analyze_dataset(cleaned_df)
    missing_after = int(cleaned_df.isna().sum().sum())

    summary = {
        "rows_before": rows_before,
        "rows_after": int(len(cleaned_df)),
        "cols_before": cols_before,
        "cols_after": int(len(cleaned_df.columns)),
        "missing_before": missing_before,
        "missing_after": missing_after,
        "duplicates_removed": duplicates_removed,
        "outliers_handled": outliers_handled,
        "invalid_fixed": invalid_fixed,
        "rows_removed": rows_removed,
        "rows_modified": rows_modified,
        "rows_affected": rows_affected,
        "quality_before": before_report["quality_score"],
        "quality_after": after_report["quality_score"],
        "quality_improvement": round(after_report["quality_score"] - before_report["quality_score"], 1),
        "before_report": before_report,
        "after_report": after_report,
    }

    return cleaned_df, summary
