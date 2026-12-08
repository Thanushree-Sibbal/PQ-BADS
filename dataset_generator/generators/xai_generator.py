import pandas as pd

from xai.reason_generator import ReasonGenerator


class XAIGenerator:

    def __init__(self):

        self.generator = ReasonGenerator()

    def process(self, dataframe):

        dataframe = dataframe.copy()

        reasons = []

        total = len(dataframe)

        print()

        print("Generating Explainable AI...")

        print()

        for index, row in dataframe.iterrows():

            reasons.append(

                self.generator.generate(row)

            )

            if (index + 1) % 10000 == 0:

                print(

                    f"Processed {index+1}/{total}"

                )

        dataframe["oracleReasons"] = reasons

        return dataframe