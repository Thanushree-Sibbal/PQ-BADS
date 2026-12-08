"""
Generate realistic blockchain timestamps.
"""

import random
from datetime import datetime, timedelta


class TimestampGenerator:

    def random_timestamp(self):

        start = datetime(2025, 1, 1)

        end = datetime(2025, 12, 31, 23, 59)

        difference = end - start

        seconds = random.randint(
            0,
            int(difference.total_seconds())
        )

        return start + timedelta(seconds=seconds)