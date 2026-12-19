export type PageKey =
  | "dashboard"
  | "upload"
  | "quality"
  | "clean"
  | "comparison"
  | "visualization"
  | "history"
  | "about";

export interface DatasetMetadata {
  id: string;
  filename: string;
  file_size: number;
  rows_count: number;
  columns_count: number;
  quality_score_before: number;
  quality_score_after: number | null;
  status: "uploaded" | "cleaned";
  created_at: string;
}

export interface DatasetPreview {
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
  preview_count: number;
  total_rows: number;
}

export interface ColumnProfile {
  column: string;
  dtype: string;
  non_null_count: number;
  missing_count: number;
  missing_pct: number;
  placeholder_count: number;
  unique_count: number;
  outliers_count: number;
  outlier_bounds: { lower: number; upper: number } | null;
  invalid_count: number;
  whitespace_count: number;
}

export interface TypeIssue {
  column: string;
  current_type: string;
  suggested_type: string;
  confidence: number;
  reason: string;
}

export interface FormattingIssue {
  column: string;
  whitespace_issues: number;
  case_variants: number;
  description: string;
}

export interface InvalidValueIssue {
  column: string;
  issue_type: string;
  count: number;
  sample: (string | number | null)[];
}

export interface OutlierIssue {
  column: string;
  count: number;
  lower_bound: number;
  upper_bound: number;
  min_val: number | null;
  max_val: number | null;
}

export interface QualityReport {
  total_rows: number;
  total_columns: number;
  duplicate_rows: number;
  total_missing_values: number;
  total_placeholder_values: number;
  total_invalid_values: number;
  total_outliers: number;
  total_formatting_issues: number;
  incorrect_type_count: number;
  quality_score: number;
  columns: ColumnProfile[];
  incorrect_types: TypeIssue[];
  formatting_issues: FormattingIssue[];
  invalid_values: InvalidValueIssue[];
  outliers: OutlierIssue[];
}

export interface CleaningConfig {
  convert_placeholders_to_nan: boolean;
  drop_columns: string[];
  remove_duplicates: boolean;
  duplicate_keep: "first" | "last";
  text_standardization: {
    trim_whitespace: boolean;
    case_mode: "none" | "lower" | "upper" | "title";
    target_columns: string[];
  };
  type_conversions: Record<string, "int" | "float" | "string" | "datetime" | "boolean">;
  negative_value_strategy: "none" | "to_nan" | "abs" | "drop_rows";
  outlier_strategy: "none" | "cap_iqr" | "remove_rows";
  missing_values: {
    default_strategy: "none" | "drop_rows" | "mean" | "median" | "mode" | "custom";
    custom_value?: string;
    column_strategies: Record<string, "none" | "drop_rows" | "mean" | "median" | "mode" | "custom">;
    column_custom_values: Record<string, string>;
  };
}

export interface CleaningSummary {
  rows_before: number;
  rows_after: number;
  cols_before: number;
  cols_after: number;
  missing_before: number;
  missing_after: number;
  duplicates_removed: number;
  outliers_handled: number;
  invalid_fixed: number;
  rows_removed: number;
  rows_modified: number;
  rows_affected: number;
  quality_before: number;
  quality_after: number;
  quality_improvement: number;
  before_report: QualityReport;
  after_report: QualityReport;
}

export interface CleanResponse {
  history_id: string;
  dataset_id: string;
  filename: string;
  summary: CleaningSummary;
  original_preview: DatasetPreview;
  cleaned_preview: DatasetPreview;
  cleaned_at?: string;
}

export interface CleaningHistoryItem {
  id: string;
  dataset_id: string;
  dataset_name: string;
  operations: CleaningConfig;
  rows_before: number;
  rows_after: number;
  cols_before: number;
  cols_after: number;
  missing_before: number;
  missing_after: number;
  duplicates_removed: number;
  outliers_handled: number;
  invalid_fixed: number;
  rows_affected: number;
  quality_before: number;
  quality_after: number;
  created_at: string;
}

export interface DashboardStats {
  total_datasets: number;
  total_rows_uploaded: number;
  avg_quality_before: number;
  avg_quality_after: number;
  total_cleanings: number;
  total_duplicates_removed: number;
  total_missing_resolved: number;
  total_outliers_handled: number;
  total_rows_affected: number;
  recent_sessions: {
    id: string;
    dataset_id: string;
    dataset_name: string;
    rows_before: number;
    rows_after: number;
    quality_before: number;
    quality_after: number;
    duplicates_removed: number;
    created_at: string;
  }[];
}
