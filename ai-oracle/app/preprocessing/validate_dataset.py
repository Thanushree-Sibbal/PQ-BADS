"""
validate_dataset.py

Enterprise Dataset Validator

Validates the blockchain transaction dataset before
feature engineering and model training.

Dataset Contract Version : 1.0
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class DatasetValidator:

    REQUIRED_COLUMNS = [

        "transactionId",
        "senderWallet",
        "receiverWallet",
        "amount",
        "timestamp",
        "blockNumber",
        "gasUsed",
        "gasPrice",

        "senderWalletAge",
        "receiverWalletAge",

        "senderTransactionCount",
        "receiverTransactionCount",

        "walletRiskScore",

        "senderBlocked",
        "receiverBlocked",

        "pqVerified",

        "rapidTransactionCount",

        "averageTransactionAmount24h",

        "deviationFromAverage",

        "unusualTime",

        "smartContractInteraction",

        "newReceiver",

        "geoRiskScore",

        "deviceRiskScore",

        "anomalyReason",

        "label",

        "amountRisk",

        "frequencyRisk",

        "walletAgeRisk",

        "pqRisk",

        "blockedRisk",

        "deviceRisk",

        "geoRisk",

        "nightRisk",

        "deviationRisk",

        "oracleRiskScore",

        "oracleDecision",

        "oracleConfidence",

        "oracleReasons"

    ]

    VALID_LABELS = {

        "Normal",

        "Suspicious"

    }

    VALID_DECISIONS = {

        "APPROVED",

        "REVIEW",

        "QUARANTINED",

        "REJECTED"

    }

    DECISION_LABEL_MAP = {

        "APPROVED": "Normal",

        "REVIEW": "Suspicious",

        "QUARANTINED": "Suspicious",

        "REJECTED": "Suspicious"

    }

    def __init__(self):

        self.settings = get_settings()

        self.report = {}

    # --------------------------------------------------

    def load_dataset(self):

        path = self.settings.DATASET_PATH

        if not path.exists():

            raise FileNotFoundError(path)

        logger.info("Loading dataset...")

        dataframe = pd.read_csv(path)

        logger.info("Dataset loaded.")

        return dataframe

    # --------------------------------------------------

    def validate_columns(self, dataframe):

        missing = [

            column

            for column in self.REQUIRED_COLUMNS

            if column not in dataframe.columns

        ]

        if missing:

            raise ValueError(

                f"Missing Columns:\n{missing}"

            )

        logger.info("Required columns validated.")

    # --------------------------------------------------

    def validate_duplicates(self, dataframe):

        duplicates = dataframe.duplicated(

            subset="transactionId"

        ).sum()

        self.report["duplicateTransactions"] = int(

            duplicates

        )

        logger.info(

            "Duplicate Transactions: %d",

            duplicates

        )

    # --------------------------------------------------

    def validate_missing(self, dataframe):

        missing = (

            dataframe

            .isna()

            .sum()

            .to_dict()

        )

        self.report["missingValues"] = missing

        logger.info("Missing value analysis completed.")

    # --------------------------------------------------

    def validate_labels(self, dataframe):

        invalid = dataframe.loc[

            ~dataframe["label"]

            .isin(self.VALID_LABELS)

        ]

        if not invalid.empty:

            raise ValueError(

                "Invalid labels detected."

            )

        logger.info("Labels validated.")

    # --------------------------------------------------

    def validate_decisions(self, dataframe):

        invalid = dataframe.loc[

            ~dataframe["oracleDecision"]

            .isin(self.VALID_DECISIONS)

        ]

        if not invalid.empty:

            raise ValueError(

                "Invalid oracle decisions."

            )

        logger.info("Oracle decisions validated.")

    # --------------------------------------------------

    def validate_decision_consistency(self, dataframe):

        expected = dataframe["oracleDecision"].map(

            self.DECISION_LABEL_MAP

        )

        inconsistent = dataframe.loc[

            dataframe["label"] != expected

        ]

        self.report["decisionLabelMismatch"] = int(

            len(inconsistent)

        )

        if not inconsistent.empty:

            logger.warning(

                "%d decision-label mismatches found.",

                len(inconsistent)

            )

        else:

            logger.info(

                "Decision-label consistency validated."

            )

    # --------------------------------------------------

    def dataset_statistics(self, dataframe):

        self.report["rows"] = len(dataframe)

        self.report["columns"] = len(dataframe.columns)

        self.report["memoryMB"] = round(

            dataframe.memory_usage(

                deep=True

            ).sum()

            / 1024

            / 1024,

            2

        )

        self.report["labelDistribution"] = (

            dataframe["label"]

            .value_counts()

            .to_dict()

        )

        self.report["oracleDecisionDistribution"] = (

            dataframe["oracleDecision"]

            .value_counts()

            .to_dict()

        )

    # --------------------------------------------------

    def save_report(self):

        path = self.settings.DATASET_REPORT_PATH

        path.parent.mkdir(

            parents=True,

            exist_ok=True

        )

        with open(

            path,

            "w",

            encoding="utf-8"

        ) as fp:

            json.dump(

                self.report,

                fp,

                indent=4

            )

        logger.info(

            "Validation report saved."

        )

    # --------------------------------------------------

    def validate(self):

        dataframe = self.load_dataset()

        self.validate_columns(dataframe)

        self.validate_duplicates(dataframe)

        self.validate_missing(dataframe)

        self.validate_labels(dataframe)

        self.validate_decisions(dataframe)

        self.validate_decision_consistency(dataframe)

        self.dataset_statistics(dataframe)

        self.save_report()

        logger.info(

            "Dataset validation completed successfully."

        )

        return dataframe


def main():

    validator = DatasetValidator()

    dataframe = validator.validate()

    print("\n" + "=" * 60)

    print("DATASET VALIDATED SUCCESSFULLY")

    print("=" * 60)

    print(f"Rows    : {len(dataframe)}")

    print(f"Columns : {len(dataframe.columns)}")

    print("Validation report generated.")


if __name__ == "__main__":

    main()