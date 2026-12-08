"""
prediction.py

AI Oracle Prediction API.

Receives the canonical transaction feature vector
from the Backend and returns the AI Oracle decision.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.prediction import PredictionRequest
from app.services.explanation_service import (
    get_explanation_service,
)


router = APIRouter(
    prefix="/prediction",
    tags=["Prediction"]
)


@router.post("/")
async def predict(
    request: PredictionRequest
):

    try:

        service = (
            get_explanation_service()
        )

        features = (
            request.model_dump()
        )

        result = service.explain(
            features
        )

        return {
            "success": True,
            "data": result
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )