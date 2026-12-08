import secrets
import hashlib
import random

from config.config import WALLET_TYPES
from config.config import COUNTRIES


def generate_wallet_address():
    """
    Generates a realistic Ethereum wallet.
    """

    return "0x" + secrets.token_hex(20)


def generate_wallet_type():
    """
    Returns a realistic wallet profile.
    """

    return random.choices(

        WALLET_TYPES,

        weights=[

            45,
            15,
            8,
            5,
            5,
            5,
            6,
            4,
            4,
            3

        ]

    )[0]


def generate_country():

    return random.choice(COUNTRIES)


def fake_pq_public_key():

    return hashlib.sha512(

        secrets.token_bytes(64)

    ).hexdigest()


def fake_pq_private_key():

    return hashlib.sha512(

        secrets.token_bytes(64)

    ).hexdigest()