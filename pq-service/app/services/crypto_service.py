import base64

import oqs

from app.core.config import settings
from app.schemas.crypto import (
    GenerateKeysResponse,
    SignResponse,
    VerifyResponse,
)


class CryptoService:
    """
    Handles ML-DSA key generation,
    digital signing and verification.
    """

    def __init__(self):
        self.algorithm = settings.pqc_algorithm

    # ---------------------------------------------------------
    # Generate Key Pair
    # ---------------------------------------------------------

    def generate_keys(self) -> GenerateKeysResponse:

        with oqs.Signature(self.algorithm) as signer:

            public_key = signer.generate_keypair()

            private_key = signer.export_secret_key()

            return GenerateKeysResponse(

                algorithm=self.algorithm,

                public_key=base64.b64encode(
                    public_key
                ).decode("utf-8"),

                private_key=base64.b64encode(
                    private_key
                ).decode("utf-8"),
            )

    # ---------------------------------------------------------
    # Sign Payload
    # ---------------------------------------------------------

    def sign(
        self,
        payload: str,
        private_key: str,
    ) -> SignResponse:

        secret_key = base64.b64decode(
            private_key
        )

        with oqs.Signature(
            self.algorithm,
            secret_key=secret_key,
        ) as signer:

            signature = signer.sign(
                payload.encode("utf-8")
            )

        return SignResponse(

            algorithm=self.algorithm,

            signature=base64.b64encode(
                signature
            ).decode("utf-8"),
        )
            # ---------------------------------------------------------
    # Verify Signature
    # ---------------------------------------------------------

    def verify(
        self,
        payload: str,
        signature: str,
        public_key: str,
    ) -> VerifyResponse:

        try:

            signature_bytes = base64.b64decode(signature)

            public_key_bytes = base64.b64decode(public_key)

        except Exception as exc:
            raise ValueError(
                f"Invalid Base64 key/signature: {exc}"
            )

        with oqs.Signature(self.algorithm) as verifier:

            valid = verifier.verify(

                payload.encode("utf-8"),

                signature_bytes,

                public_key_bytes,

            )

        return VerifyResponse(

            algorithm=self.algorithm,

            status=(
                "VALID"
                if valid
                else "INVALID"
            )

        )