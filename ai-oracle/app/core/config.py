"""
config.py

Central configuration for the AI Oracle.

Every module imports configuration from here.
This file is the single source of truth for:

- Dataset paths
- Artifact paths
- Training configuration
- Random seeds
- Model configuration
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings


# ---------------------------------------------------------
# Project Directories
# ---------------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[2]

APP_DIR = BASE_DIR / "app"

DATASET_DIR = BASE_DIR / "datasets"

ARTIFACTS_DIR = BASE_DIR / "artifacts"

MODELS_DIR = ARTIFACTS_DIR / "models"

REPORTS_DIR = ARTIFACTS_DIR / "reports"

GRAPHS_DIR = ARTIFACTS_DIR / "graphs"

METADATA_DIR = ARTIFACTS_DIR / "metadata"


# ---------------------------------------------------------
# Settings
# ---------------------------------------------------------


class Settings(BaseSettings):
    """
    Global AI Oracle configuration.
    """

    # -----------------------------------------------------
    # Project
    # -----------------------------------------------------

    PROJECT_NAME: str = "Post Quantum Blockchain AI Oracle"

    VERSION: str = "2.0"

    DEBUG: bool = False

    # -----------------------------------------------------
    # Dataset
    # -----------------------------------------------------

    DATASET_PATH: Path = DATASET_DIR / "transactions.csv"

    RANDOM_STATE: int = 42

    TEST_SIZE: float = 0.20

    VALIDATION_SIZE: float = 0.10

    CROSS_VALIDATION_FOLDS: int = 5

    # -----------------------------------------------------
    # Artifacts
    # -----------------------------------------------------

    ARTIFACTS_DIR: Path = ARTIFACTS_DIR

    MODELS_DIR: Path = MODELS_DIR

    REPORTS_DIR: Path = REPORTS_DIR

    GRAPHS_DIR: Path = GRAPHS_DIR

    METADATA_DIR: Path = METADATA_DIR

    # -----------------------------------------------------
    # Saved Files
    # -----------------------------------------------------

    MODEL_PATH: Path = MODELS_DIR / "trained_model.pkl"

    SCALER_PATH: Path = MODELS_DIR / "scaler.pkl"

    LABEL_ENCODER_PATH: Path = MODELS_DIR / "label_encoder.pkl"

    FEATURE_LIST_PATH: Path = METADATA_DIR / "selected_features.json"

    GRAPH_TEMPORAL_MODEL_PATH: Path = (
        MODELS_DIR / "graph_temporal_model.pt"
    )

    DATASET_REPORT_PATH: Path = METADATA_DIR / "dataset_validation.json"

    TRAINING_CONFIG_PATH: Path = METADATA_DIR / "training_config.json"

    METRICS_PATH: Path = REPORTS_DIR / "metrics.json"

    CLASSIFICATION_REPORT_PATH: Path = REPORTS_DIR / "classification_report.txt"

    FEATURE_IMPORTANCE_PATH: Path = REPORTS_DIR / "feature_importance.csv"

    # -----------------------------------------------------
    # Graph Outputs
    # -----------------------------------------------------

    CONFUSION_MATRIX_PATH: Path = (
        GRAPHS_DIR / "confusion_matrix.png"
    )

    ROC_CURVE_PATH: Path = (
        GRAPHS_DIR / "roc_curve.png"
    )

    PRECISION_RECALL_CURVE_PATH: Path = (
        GRAPHS_DIR / "precision_recall_curve.png"
    )

    FEATURE_IMPORTANCE_GRAPH: Path = (
        GRAPHS_DIR / "feature_importance.png"
    )

    CORRELATION_MATRIX_GRAPH: Path = (
        GRAPHS_DIR / "correlation_heatmap.png"
    )

    RISK_DISTRIBUTION_GRAPH: Path = (
        GRAPHS_DIR / "risk_distribution.png"
    )

    # -----------------------------------------------------
    # Random Forest
    # -----------------------------------------------------

    RF_N_ESTIMATORS: int = 300

    RF_MAX_DEPTH: int = 20

    RF_MIN_SAMPLES_SPLIT: int = 5

    RF_MIN_SAMPLES_LEAF: int = 2

    RF_MAX_FEATURES: str = "sqrt"

    # -----------------------------------------------------
    # Explainability
    # -----------------------------------------------------

    SHAP_SAMPLE_SIZE: int = 1000

    # -----------------------------------------------------
    # Graph-temporal oracle thresholds
    # -----------------------------------------------------

    NORMAL_THRESHOLD: float = Field(default=0.30, ge=0.0, le=1.0)

    MALICIOUS_THRESHOLD: float = Field(default=0.70, ge=0.0, le=1.0)

    SUSPICIOUS_ACTION: str = Field(
        default="MONITOR",
        pattern="^(MONITOR|HOLD)$",
    )

    # -----------------------------------------------------
    # API
    # -----------------------------------------------------

    API_TITLE: str = "AI Oracle"

    API_VERSION: str = "2.0"

    API_DESCRIPTION: str = (
        "Enterprise AI Oracle for Post Quantum Blockchain Security."
    )

    class Config:

        env_file = ".env"

        extra = "ignore"

    def model_post_init(self, __context) -> None:
        if self.NORMAL_THRESHOLD >= self.MALICIOUS_THRESHOLD:
            raise ValueError(
                "NORMAL_THRESHOLD must be less than MALICIOUS_THRESHOLD."
            )


# ---------------------------------------------------------
# Singleton
# ---------------------------------------------------------


@lru_cache
def get_settings() -> Settings:
    """
    Returns cached configuration.
    """

    settings = Settings()

    settings.ARTIFACTS_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    settings.MODELS_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    settings.REPORTS_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    settings.GRAPHS_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    settings.METADATA_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    return settings