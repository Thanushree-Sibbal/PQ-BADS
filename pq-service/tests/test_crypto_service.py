from app.services.crypto_service import CryptoService


def test_ml_dsa_keys_sign_and_verify():
    service = CryptoService()
    keys = service.generate_keys()
    signature = service.sign(
        payload="synthetic transaction authorization",
        private_key=keys.private_key,
    )
    result = service.verify(
        payload="synthetic transaction authorization",
        signature=signature.signature,
        public_key=keys.public_key,
    )

    assert keys.algorithm == service.algorithm
    assert result.status == "VALID"


def test_ml_dsa_rejects_a_tampered_payload():
    service = CryptoService()
    keys = service.generate_keys()
    signature = service.sign(
        payload="original synthetic payload",
        private_key=keys.private_key,
    )
    result = service.verify(
        payload="tampered synthetic payload",
        signature=signature.signature,
        public_key=keys.public_key,
    )

    assert result.status == "INVALID"
