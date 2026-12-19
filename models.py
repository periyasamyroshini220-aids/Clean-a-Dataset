from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class TextStandardizationConfig(BaseModel):
    trim_whitespace: bool = True
    case_mode: Literal["none", "lower", "upper", "title"] = "none"
    target_columns: List[str] = Field(default_factory=list)


class MissingValueConfig(BaseModel):
    default_strategy: Literal["none", "drop_rows", "mean", "median", "mode", "custom"] = "none"
    custom_value: Optional[str] = None
    column_strategies: Dict[str, Literal["none", "drop_rows", "mean", "median", "mode", "custom"]] = Field(
        default_factory=dict
    )
    column_custom_values: Dict[str, str] = Field(default_factory=dict)


class CleaningConfig(BaseModel):
    convert_placeholders_to_nan: bool = True
    drop_columns: List[str] = Field(default_factory=list)
    remove_duplicates: bool = True
    duplicate_keep: Literal["first", "last"] = "first"
    text_standardization: TextStandardizationConfig = Field(default_factory=TextStandardizationConfig)
    type_conversions: Dict[str, Literal["int", "float", "string", "datetime", "boolean"]] = Field(
        default_factory=dict
    )
    negative_value_strategy: Literal["none", "to_nan", "abs", "drop_rows"] = "to_nan"
    outlier_strategy: Literal["none", "cap_iqr", "remove_rows"] = "cap_iqr"
    missing_values: MissingValueConfig = Field(default_factory=MissingValueConfig)
