"""
Applies Oracle Risk Engine
to every transaction.
"""

import pandas as pd

from risk_engine.oracle_risk import OracleRiskEngine


class RiskGenerator:

    def __init__(self):

        self.engine = OracleRiskEngine()

    def process(self, dataframe):

        dataframe = dataframe.copy()

        oracle_columns = []

        total = len(dataframe)

        print()

        print("Calculating Oracle Risk...")

        print()

        for index, row in dataframe.iterrows():

            oracle_columns.append(

                self.engine.calculate(row)

            )

            if (index + 1) % 10000 == 0:

                print(

                    f"Processed {index+1}/{total}"

                )

        oracle = pd.DataFrame(

            oracle_columns

        )

        dataframe = pd.concat(

            [

                dataframe.reset_index(drop=True),

                oracle.reset_index(drop=True)

            ],

            axis=1

        )

        return dataframe