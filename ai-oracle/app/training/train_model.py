"""
train_model.py

AI Oracle Model Training Pipeline

Responsibilities
----------------
1. Load engineered transaction dataset
2. Load canonical feature contract
3. Validate training features
4. Encode target labels
5. Perform stratified train/test split
6. Fit StandardScaler
7. Train Random Forest
8. Evaluate model
9. Persist model and scaler
10. Persist feature importance

AI Oracle 2.0
"""

from __future__ import annotations

import json

import pandas as pd

from joblib import dump

from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)

from sklearn.model_selection import (
    train_test_split
)

from sklearn.preprocessing import (
    StandardScaler
)

from app.core.config import get_settings

from app.models.random_forest_model import (
    RandomForestModel
)

from app.utils.logger import get_logger


logger = get_logger(__name__)


class ModelTrainer:

    TARGET_COLUMN = "label"

    def __init__(self):

        self.settings = get_settings()

        self.scaler = StandardScaler()

        self.model = RandomForestModel()

        self.feature_columns = (
            self.load_feature_contract()
        )

    # --------------------------------------------------
    # Load Feature Contract
    # --------------------------------------------------

    def load_feature_contract(self):

        path = self.settings.FEATURE_LIST_PATH

        if not path.exists():

            raise FileNotFoundError(

                "Feature contract not found. "
                "Run feature_selection.py first. "
                f"Expected: {path}"

            )

        with open(

            path,

            "r",

            encoding="utf-8"

        ) as fp:

            features = json.load(fp)

        if not isinstance(features, list):

            raise ValueError(

                "Feature contract must contain a JSON list."

            )

        if not features:

            raise ValueError(

                "Feature contract is empty."

            )

        if len(features) != len(set(features)):

            raise ValueError(

                "Duplicate features found in feature contract."

            )

        logger.info(

            "Loaded feature contract with %d features.",

            len(features)

        )

        return features

    # --------------------------------------------------
    # Load Dataset
    # --------------------------------------------------

    def load_dataset(self):

        path = (

            self.settings.DATASET_PATH.parent

            / "transactions_features.csv"

        )

        logger.info(

            "Loading engineered dataset from %s",

            path

        )

        dataframe = pd.read_csv(path)

        logger.info(

            "Loaded %d training samples.",

            len(dataframe)

        )

        return dataframe

    # --------------------------------------------------
    # Validate Dataset
    # --------------------------------------------------

    def validate_dataset(
        self,
        dataframe
    ):

        required = (

            self.feature_columns

            + [self.TARGET_COLUMN]

        )

        missing = [

            column

            for column in required

            if column not in dataframe.columns

        ]

        if missing:

            raise ValueError(

                "Training dataset is missing required columns: "
                f"{missing}"

            )

        duplicate_features = (

            dataframe[
                self.feature_columns
            ]
            .columns
            .duplicated()
            .any()

        )

        if duplicate_features:

            raise ValueError(

                "Duplicate feature columns detected."

            )

        missing_values = (

            dataframe[
                self.feature_columns
            ]
            .isnull()
            .sum()

        )

        missing_values = missing_values[

            missing_values > 0

        ]

        if not missing_values.empty:

            raise ValueError(

                "Missing training feature values detected:\n"
                f"{missing_values.to_dict()}"

            )

        logger.info(

            "Training dataset validation successful."

        )

    # --------------------------------------------------
    # Encode Target
    # --------------------------------------------------

    def encode_target(
        self,
        dataframe
    ):

        dataframe = dataframe.copy()

        mapping = {

            "Normal": 0,

            "Suspicious": 1

        }

        dataframe[
            self.TARGET_COLUMN
        ] = (

            dataframe[
                self.TARGET_COLUMN
            ]
            .map(mapping)

        )

        if dataframe[
            self.TARGET_COLUMN
        ].isnull().any():

            raise ValueError(

                "Invalid labels detected. "
                "Expected Normal or Suspicious."

            )

        dataframe[
            self.TARGET_COLUMN
        ] = (

            dataframe[
                self.TARGET_COLUMN
            ]
            .astype(int)

        )

        return dataframe

    # --------------------------------------------------
    # Split Dataset
    # --------------------------------------------------

    def split_dataset(
        self,
        dataframe
    ):

        X = dataframe[
            self.feature_columns
        ].copy()

        y = dataframe[
            self.TARGET_COLUMN
        ].copy()

        logger.info(

            "Preparing %d features for training.",

            X.shape[1]

        )

        (

            X_train,

            X_test,

            y_train,

            y_test

        ) = train_test_split(

            X,

            y,

            test_size=self.settings.TEST_SIZE,

            stratify=y,

            random_state=self.settings.RANDOM_STATE

        )

        logger.info(

            "Training samples : %d",

            len(X_train)

        )

        logger.info(

            "Testing samples  : %d",

            len(X_test)

        )

        return (

            X_train,

            X_test,

            y_train,

            y_test

        )

    # --------------------------------------------------
    # Scale
    # --------------------------------------------------

    def scale(
        self,
        X_train,
        X_test
    ):

        logger.info(

            "Fitting StandardScaler..."

        )

        X_train_scaled = (

            self.scaler.fit_transform(
                X_train
            )

        )

        X_test_scaled = (

            self.scaler.transform(
                X_test
            )

        )

        self.settings.SCALER_PATH.parent.mkdir(

            parents=True,

            exist_ok=True

        )

        dump(

            self.scaler,

            self.settings.SCALER_PATH

        )

        logger.info(

            "Scaler saved to %s",

            self.settings.SCALER_PATH

        )

        return (

            X_train_scaled,

            X_test_scaled

        )

    # --------------------------------------------------
    # Train
    # --------------------------------------------------

    def train(
        self,
        X_train,
        y_train
    ):

        logger.info(

            "Starting Random Forest training..."

        )

        self.model.train(

            X_train,

            y_train

        )

        self.model.save()

        logger.info(

            "Random Forest training completed."

        )

    # --------------------------------------------------
    # Evaluate
    # --------------------------------------------------

    def evaluate(
        self,
        X_test,
        y_test
    ):

        predictions = self.model.predict(

            X_test

        )

        accuracy = accuracy_score(

            y_test,

            predictions

        )

        report = classification_report(

            y_test,

            predictions,

            output_dict=True,

            zero_division=0

        )

        matrix = confusion_matrix(

            y_test,

            predictions

        )

        logger.info(

            "Accuracy : %.4f",

            accuracy

        )

        return {

            "accuracy": accuracy,

            "classification_report": report,

            "confusion_matrix": matrix

        }

    # --------------------------------------------------
    # Feature Importance
    # --------------------------------------------------

    def save_feature_importance(self):

        importance = (

            self.model.feature_importance(

                self.feature_columns

            )

        )

        output = (

            self.settings.REPORTS_DIR

            / "feature_importance.csv"

        )

        output.parent.mkdir(

            parents=True,

            exist_ok=True

        )

        importance.to_csv(

            output,

            index=False

        )

        logger.info(

            "Feature importance saved to %s",

            output

        )

        return importance

    # --------------------------------------------------
    # Run
    # --------------------------------------------------

    def run(self):

        dataframe = self.load_dataset()

        self.validate_dataset(
            dataframe
        )

        dataframe = self.encode_target(
            dataframe
        )

        (

            X_train,

            X_test,

            y_train,

            y_test

        ) = self.split_dataset(

            dataframe

        )

        (

            X_train_scaled,

            X_test_scaled

        ) = self.scale(

            X_train,

            X_test

        )

        self.train(

            X_train_scaled,

            y_train

        )

        evaluation = self.evaluate(

            X_test_scaled,

            y_test

        )

        importance = (
            self.save_feature_importance()
        )

        return (

            evaluation,

            importance

        )


def main():

    trainer = ModelTrainer()

    evaluation, importance = trainer.run()

    print()
    print("=" * 60)
    print("AI ORACLE MODEL TRAINING COMPLETED")
    print("=" * 60)
    print()

    print(
        f"Features : "
        f"{len(trainer.feature_columns)}"
    )

    print(

        f"Accuracy : "
        f"{evaluation['accuracy']:.4f}"

    )

    print()

    print(
        "Confusion Matrix:"
    )

    print(
        evaluation[
            "confusion_matrix"
        ]
    )

    print()

    print(
        "Top 10 Features:"
    )

    print(

        importance.head(10).to_string(
            index=False
        )

    )

    print()


if __name__ == "__main__":

    main()