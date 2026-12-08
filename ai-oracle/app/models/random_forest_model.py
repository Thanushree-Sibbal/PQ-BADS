"""
random_forest_model.py

Enterprise Random Forest Model Wrapper

Responsibilities
----------------
1. Initialize model
2. Train model
3. Predict labels
4. Predict probabilities
5. Feature importance
6. Save model
7. Load model
"""

from __future__ import annotations

from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class RandomForestModel:

    def __init__(self):

        self.settings = get_settings()

        self.model = RandomForestClassifier(

            n_estimators=self.settings.RF_N_ESTIMATORS,

            max_depth=self.settings.RF_MAX_DEPTH,

            min_samples_split=self.settings.RF_MIN_SAMPLES_SPLIT,

            min_samples_leaf=self.settings.RF_MIN_SAMPLES_LEAF,

            random_state=self.settings.RANDOM_STATE,

            n_jobs=-1,

            class_weight="balanced"

        )

    # --------------------------------------------------

    def train(self, X_train, y_train):

        logger.info("Training Random Forest model...")

        self.model.fit(

            X_train,

            y_train

        )

        logger.info("Training completed.")

    # --------------------------------------------------

    def predict(self, X):

        return self.model.predict(X)

    # --------------------------------------------------

    def predict_proba(self, X):

        return self.model.predict_proba(X)

    # --------------------------------------------------

    def feature_importance(self, feature_names):

        importance = pd.DataFrame(

            {

                "feature": feature_names,

                "importance": self.model.feature_importances_

            }

        )

        importance = importance.sort_values(

            by="importance",

            ascending=False

        )

        return importance.reset_index(drop=True)

    # --------------------------------------------------

    def save(self):

        path = self.settings.MODEL_PATH

        path.parent.mkdir(

            parents=True,

            exist_ok=True

        )

        joblib.dump(

            self.model,

            path

        )

        logger.info(

            "Model saved to %s",

            path

        )

    # --------------------------------------------------

    def load(self):

        path = self.settings.MODEL_PATH

        if not Path(path).exists():

            raise FileNotFoundError(path)

        self.model = joblib.load(path)

        logger.info("Model loaded.")

    # --------------------------------------------------

    @property
    def estimator(self):

        return self.model