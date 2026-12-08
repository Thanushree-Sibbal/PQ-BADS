"""
prediction_service.py

Enterprise Prediction Service

Responsibilities
----------------
1. Load trained model
2. Load fitted scaler
3. Load feature list
4. Predict anomaly probability
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import pandas as pd

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class PredictionService:

    def __init__(self):

        self.settings = get_settings()

        self.model = None
        self.scaler = None
        self.feature_columns = None

        self.load_artifacts()

    # --------------------------------------------------

    def load_artifacts(self):

        logger.info("Loading trained model...")

        self.model = joblib.load(
            self.settings.MODEL_PATH
        )

        logger.info("Loading scaler...")

        self.scaler = joblib.load(
            self.settings.SCALER_PATH
        )

        logger.info("Loading feature list...")

        with open(

            self.settings.FEATURE_LIST_PATH,

            "r",

            encoding="utf-8"

        ) as fp:

            self.feature_columns = json.load(fp)

        logger.info(

            "Prediction service initialized."

        )

    # --------------------------------------------------

    def preprocess(self, transaction):

        if isinstance(transaction, dict):

            dataframe = pd.DataFrame([transaction])

        elif isinstance(transaction, pd.DataFrame):

            dataframe = transaction.copy()

        else:

            raise TypeError(

                "transaction must be dict or DataFrame"

            )

        missing = [

            feature

            for feature in self.feature_columns

            if feature not in dataframe.columns

        ]

        if missing:

            raise ValueError(

                f"Missing features: {missing}"

            )

        dataframe = dataframe[self.feature_columns]

        scaled = self.scaler.transform(dataframe)

        return scaled

    # --------------------------------------------------

    def predict(self, transaction):

        scaled = self.preprocess(transaction)

        prediction = int(

            self.model.predict(scaled)[0]

        )

        probability = float(

            self.model.predict_proba(scaled)[0][1]

        )

        return {

            "prediction": prediction,

            "probability": probability,

            "label": (

                "Suspicious"

                if prediction == 1

                else "Normal"

            )

        }


_prediction_service = PredictionService()


def get_prediction_service():

    return _prediction_service