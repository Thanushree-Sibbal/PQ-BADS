"""
clean_dataset.py

Enterprise Dataset Cleaning Engine

Responsibilities
----------------
1. Remove duplicate transactions
2. Handle missing values
3. Normalize boolean columns
4. Convert timestamps
5. Validate numeric ranges
6. Remove impossible values
7. Save cleaned dataset

AI Oracle 2.0
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class DatasetCleaner:

    BOOLEAN_COLUMNS = [

        "senderBlocked",

        "receiverBlocked",

        "pqVerified",

        "unusualTime",

        "smartContractInteraction",

        "newReceiver"

    ]

    INTEGER_COLUMNS = [

        "senderWalletAge",

        "receiverWalletAge",

        "senderTransactionCount",

        "receiverTransactionCount",

        "rapidTransactionCount",

        "walletRiskScore",

        "geoRiskScore",

        "deviceRiskScore"

    ]

    NUMERIC_COLUMNS = [

        "amount",

        "averageTransactionAmount24h",

        "deviationFromAverage",

        "gasUsed",

        "gasPrice",

        "blockNumber"

    ]

    def __init__(self):

        self.settings = get_settings()

    # --------------------------------------------------

    def load(self):

        logger.info("Loading dataset...")

        dataframe = pd.read_csv(

            self.settings.DATASET_PATH

        )

        logger.info(

            "Dataset loaded successfully."

        )

        return dataframe

    # --------------------------------------------------

    def remove_duplicates(self, dataframe):

        before = len(dataframe)

        dataframe = dataframe.drop_duplicates(

            subset="transactionId"

        )

        after = len(dataframe)

        logger.info(

            "Removed %d duplicate rows.",

            before - after

        )

        return dataframe

    # --------------------------------------------------

    def fill_missing(self, dataframe):

        logger.info("Handling missing values.")

        for column in dataframe.columns:

        # Boolean columns
            if column in self.BOOLEAN_COLUMNS:

                dataframe[column] = (
                dataframe[column]
                .fillna(False)
                .astype(bool)
            )

        # Numeric columns
            elif pd.api.types.is_numeric_dtype(dataframe[column]):

                dataframe[column] = dataframe[column].fillna(
                dataframe[column].median()
            )

        # Datetime column
            elif column == "timestamp":

                dataframe[column] = dataframe[column].fillna(
                pd.Timestamp.now()
            )

        # Everything else (strings/categories)
            else:

                dataframe[column] = dataframe[column].fillna(
                "Unknown"
            )
        return dataframe

    # --------------------------------------------------

    def normalize_booleans(self, dataframe):

        logger.info(

            "Normalizing boolean columns."

        )

        for column in self.BOOLEAN_COLUMNS:

            dataframe[column] = (

                dataframe[column]

                .astype(bool)

                .astype(int)

            )

        return dataframe

    # --------------------------------------------------

    def normalize_timestamp(self, dataframe):

        logger.info(

            "Converting timestamps."

        )

        dataframe["timestamp"] = pd.to_datetime(

            dataframe["timestamp"],

            errors="coerce"

        )

        dataframe = dataframe.dropna(

            subset=["timestamp"]

        )

        return dataframe

    # --------------------------------------------------

    def clip_numeric_ranges(self, dataframe):

        logger.info(

            "Validating numeric ranges."

        )

        dataframe["walletRiskScore"] = dataframe[

            "walletRiskScore"

        ].clip(

            lower=0,

            upper=1000

        )

        dataframe["geoRiskScore"] = dataframe[

            "geoRiskScore"

        ].clip(

            lower=0,

            upper=100

        )

        dataframe["deviceRiskScore"] = dataframe[

            "deviceRiskScore"

        ].clip(

            lower=0,

            upper=100

        )

        dataframe["amount"] = dataframe[

            "amount"

        ].clip(

            lower=0

        )

        dataframe["gasUsed"] = dataframe[

            "gasUsed"

        ].clip(

            lower=0

        )

        dataframe["gasPrice"] = dataframe[

            "gasPrice"

        ].clip(

            lower=0

        )

        dataframe["senderWalletAge"] = dataframe[

            "senderWalletAge"

        ].clip(

            lower=0

        )

        dataframe["receiverWalletAge"] = dataframe[

            "receiverWalletAge"

        ].clip(

            lower=0

        )

        return dataframe

    # --------------------------------------------------

    def convert_numeric_types(self, dataframe):

        logger.info(

            "Converting numeric columns."

        )

        for column in self.INTEGER_COLUMNS:

            dataframe[column] = dataframe[column].astype(int)

        for column in self.NUMERIC_COLUMNS:

            dataframe[column] = dataframe[column].astype(float)

        return dataframe

    # --------------------------------------------------

    def save(self, dataframe):

        cleaned_path = (

            self.settings.DATASET_PATH.parent

            / "transactions_cleaned.csv"

        )

        dataframe.to_csv(

            cleaned_path,

            index=False

        )

        logger.info(

            "Cleaned dataset saved."

        )

        return cleaned_path

    # --------------------------------------------------

    def clean(self):

        dataframe = self.load()

        dataframe = self.remove_duplicates(

            dataframe

        )

        dataframe = self.fill_missing(

            dataframe

        )

        dataframe = self.normalize_booleans(

            dataframe

        )

        dataframe = self.normalize_timestamp(

            dataframe

        )

        dataframe = self.clip_numeric_ranges(

            dataframe

        )

        dataframe = self.convert_numeric_types(

            dataframe

        )

        output = self.save(

            dataframe

        )

        logger.info(

            "Dataset cleaning completed."

        )

        return dataframe, output


def main():

    cleaner = DatasetCleaner()

    dataframe, output = cleaner.clean()

    print()

    print("=" * 60)

    print("DATASET CLEANED SUCCESSFULLY")

    print("=" * 60)

    print()

    print(f"Rows      : {len(dataframe)}")

    print(f"Columns   : {len(dataframe.columns)}")

    print(f"Saved To  : {output}")

    print()


if __name__ == "__main__":

    main()