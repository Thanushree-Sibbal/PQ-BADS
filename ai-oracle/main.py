from fastapi import FastAPI

from app.api.prediction import router

app = FastAPI(

    title="AI Oracle",

    version="2.0.0"

)

app.include_router(router)


@app.get("/")

def health():

    return {

        "status": "running",

        "service": "AI Oracle"

    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "AI Oracle",
        "version": app.version,
    }
