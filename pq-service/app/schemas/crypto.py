from pydantic import BaseModel, Field


class GenerateKeysResponse(BaseModel):
    """
    Response returned after generating a PQC key pair.
    """

    algorithm: str

    public_key: str

    private_key: str


class SignRequest(BaseModel):
    """
    Payload signing request.
    """

    payload: str = Field(
        ...,
        min_length=1
    )

    private_key: str = Field(
        ...,
        min_length=1
    )


class SignResponse(BaseModel):
    """
    Signature generation response.
    """

    algorithm: str

    signature: str


class VerifyRequest(BaseModel):
    """
    Signature verification request.
    """

    payload: str = Field(
        ...,
        min_length=1
    )

    signature: str = Field(
        ...,
        min_length=1
    )

    public_key: str = Field(
        ...,
        min_length=1
    )


class VerifyResponse(BaseModel):
    """
    Signature verification response.
    """

    algorithm: str

    status: str = Field(
        ...,
        pattern="^(VALID|INVALID)$"
    )