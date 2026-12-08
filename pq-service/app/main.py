from fastapi import FastAPI

from app.api.routes import router
from app.core.config import settings

app = FastAPI(
    title="Post Quantum Cryptography Service",
    version="1.0.0",
    description=(
        "Microservice responsible for "
        "Post-Quantum ML-DSA key generation, "
        "digital signing and signature verification."
    ),
)

app.include_router(router)


@app.get("/", tags=["Root"])
async def root():

    return {
        "service": "Post Quantum Cryptography Service",
        "algorithm": settings.pqc_algorithm,
        "version": app.version,
        "status": "running"
    }