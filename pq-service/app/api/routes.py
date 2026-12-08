from fastapi import APIRouter
from fastapi import HTTPException
from fastapi import status

from app.schemas.crypto import (
    GenerateKeysResponse,
    SignRequest,
    SignResponse,
    VerifyRequest,
    VerifyResponse,
)

from app.services.crypto_service import CryptoService

router = APIRouter()

crypto_service = CryptoService()


# ---------------------------------------------------------
# Health Check
# ---------------------------------------------------------

@router.get(
    "/health",
    tags=["Health"],
    summary="Health Check"
)
async def health():

    return {
        "status": "healthy",
        "service": "pq-service"
    }


# ---------------------------------------------------------
# Generate Keys
# ---------------------------------------------------------

@router.post(
    "/generate-keys",
    response_model=GenerateKeysResponse,
    tags=["Cryptography"],
    summary="Generate ML-DSA Key Pair"
)
async def generate_keys():

    return crypto_service.generate_keys()


# ---------------------------------------------------------
# Sign Payload
# ---------------------------------------------------------

@router.post(
    "/sign",
    response_model=SignResponse,
    tags=["Cryptography"],
    summary="Sign Payload"
)
async def sign(
    request: SignRequest
):

    try:

        return crypto_service.sign(

            payload=request.payload,

            private_key=request.private_key

        )

    except Exception as exc:

        raise HTTPException(

            status_code=status.HTTP_400_BAD_REQUEST,

            detail=str(exc)

        )


# ---------------------------------------------------------
# Verify Signature
# ---------------------------------------------------------

@router.post(
    "/verify",
    response_model=VerifyResponse,
    tags=["Cryptography"],
    summary="Verify Signature"
)
async def verify(
    request: VerifyRequest
):

    try:

        return crypto_service.verify(

            payload=request.payload,

            signature=request.signature,

            public_key=request.public_key

        )

    except Exception as exc:

        raise HTTPException(

            status_code=status.HTTP_400_BAD_REQUEST,

            detail=str(exc)

        )