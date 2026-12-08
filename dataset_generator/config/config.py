"""
Global configuration for dataset generation.
"""

from pathlib import Path

# ---------------------------------------------------
# Output
# ---------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

OUTPUT_DIR = BASE_DIR / "output"

OUTPUT_DIR.mkdir(exist_ok=True)

# ---------------------------------------------------
# Dataset Size
# ---------------------------------------------------

TOTAL_WALLETS = 1000

TOTAL_TRANSACTIONS = 100000

ANOMALY_PERCENTAGE = 0.15

# ---------------------------------------------------
# Wallet Types
# ---------------------------------------------------

WALLET_TYPES = [

    "Individual",

    "Merchant",

    "Exchange",

    "Whale",

    "Miner",

    "Smart Contract",

    "Bot",

    "Dormant",

    "Scammer",

    "Mixer"

]

# ---------------------------------------------------
# Countries
# ---------------------------------------------------

COUNTRIES = [

    "USA",

    "India",

    "Germany",

    "Singapore",

    "Japan",

    "Canada",

    "Australia",

    "UK",

    "Brazil",

    "UAE"

]