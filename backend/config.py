# config.py

"""
중앙 설정 모듈 (환경변수 기반)

pydantic-settings가 의존성에 없으므로 표준 라이브러리 dataclass +
os.getenv 로 구현한다. 모든 기본값은 리팩터링 이전 하드코딩 값과 동일하다.
"""
from dataclasses import dataclass, field
from typing import List
import os

from dotenv import load_dotenv

# import 시점에 값을 읽으므로 .env 를 먼저 로드해 둔다 (import 순서와 무관하게 동작)
load_dotenv()


# 현재 소스에 하드코딩되어 있던 CORS 허용 오리진 4개 (기본값)
_DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]


def _get_bool(name: str, default: bool) -> bool:
    """환경변수를 불리언으로 파싱 (기존 LLM_ONLY 판정 규칙과 동일)."""
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


def _get_list(name: str, default: List[str]) -> List[str]:
    """콤마로 구분된 환경변수를 리스트로 파싱."""
    raw = os.getenv(name)
    if not raw:
        return list(default)
    return [item.strip() for item in raw.split(",") if item.strip()]


def _get_float(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return float(raw)
    except ValueError:
        return default


def _get_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return int(raw)
    except ValueError:
        return default


@dataclass
class Settings:
    """앱 전역 설정. 모듈 로드시 환경변수에서 값을 읽는다."""

    # API 키
    OPENAI_API_KEY: str = field(default_factory=lambda: os.getenv("OPENAI_API_KEY", ""))
    TAVILY_API_KEY: str = field(default_factory=lambda: os.getenv("TAVILY_API_KEY", ""))

    # LLM 설정
    LLM_ONLY: bool = field(default_factory=lambda: _get_bool("LLM_ONLY", False))
    OPENAI_MODEL: str = field(default_factory=lambda: os.getenv("OPENAI_MODEL", "gpt-4o-mini"))
    OPENAI_TEMPERATURE: float = field(default_factory=lambda: _get_float("OPENAI_TEMPERATURE", 0.7))
    EMBEDDING_MODEL: str = field(default_factory=lambda: os.getenv("EMBEDDING_MODEL", "text-embedding-3-small"))

    # 서버 설정
    HOST: str = field(default_factory=lambda: os.getenv("HOST", "0.0.0.0"))
    PORT: int = field(default_factory=lambda: _get_int("PORT", 8000))
    RELOAD: bool = field(default_factory=lambda: _get_bool("RELOAD", True))
    CORS_ORIGINS: List[str] = field(default_factory=lambda: _get_list("CORS_ORIGINS", _DEFAULT_CORS_ORIGINS))

    # 데이터/문서 경로
    DATA_DIR: str = field(default_factory=lambda: os.getenv("DATA_DIR", "./data"))
    DOCUMENTS_DIR: str = field(default_factory=lambda: os.getenv("DOCUMENTS_DIR", "./documents"))

    # RAG 검색 설정
    RAG_TOP_K: int = field(default_factory=lambda: _get_int("RAG_TOP_K", 5))
    RAG_TIMEOUT: float = field(default_factory=lambda: _get_float("RAG_TIMEOUT", 10.0))


# 전역 싱글턴 설정 인스턴스
settings = Settings()
