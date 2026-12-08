from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False,
        extra="ignore"
    )

    host: str = Field(
        default="0.0.0.0",
        alias="HOST"
    )

    port: int = Field(
        default=8001,
        alias="PORT"
    )

    pqc_algorithm: str = Field(
        default="ML-DSA-44",
        alias="PQC_ALGORITHM"
    )

    log_level: str = Field(
        default="INFO",
        alias="LOG_LEVEL"
    )

    environment: str = Field(
        default="development",
        alias="ENVIRONMENT"
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()