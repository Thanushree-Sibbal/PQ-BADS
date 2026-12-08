import logging
import sys

from app.core.config import settings


def _create_logger() -> logging.Logger:
    """
    Configure and return the application logger.
    """

    logger = logging.getLogger("pq-service")

    if logger.handlers:
        return logger

    level = getattr(
        logging,
        settings.log_level.upper(),
        logging.INFO
    )

    logger.setLevel(level)

    formatter = logging.Formatter(
        fmt=(
            "%(asctime)s | "
            "%(levelname)-8s | "
            "%(name)s | "
            "%(message)s"
        ),
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(formatter)

    logger.addHandler(console_handler)

    logger.propagate = False

    return logger


logger = _create_logger()