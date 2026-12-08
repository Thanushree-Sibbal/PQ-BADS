"""
AI Oracle Services Package
"""

"""Oracle services.

The legacy Random Forest is loaded only when explicitly imported; importing
the package must not make it a live inference dependency.
"""

__all__ = ["PredictionService", "get_prediction_service"]


def __getattr__(name: str):
    if name in __all__:
        from app.services.prediction_service import (
            PredictionService,
            get_prediction_service,
        )

        return {
            "PredictionService": PredictionService,
            "get_prediction_service": get_prediction_service,
        }[name]
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")