# simple_rag_system.py (데이터 외부화 버전 - JSON 데이터 파일 로드)

"""
간단한 RAG 시스템 (벡터 DB 없이 Few-shot 프롬프트 방식)
전라남도 정책 데이터를 data/ 디렉터리의 JSON 파일에서 로드하여 제공한다.

이전 버전은 정책/페르소나/지역 데이터를 소스 코드에 하드코딩했으나,
이제는 다음 파일에서 로드한다:
- data/policies.json  : 정책 문서 (search() 가 사용하는 핵심 데이터)
- data/persona.json   : 대상자 페르소나 (참고용)
- data/regions.json   : 지역 랭킹 (참고용)
- data/keywords.json  : 검색 키워드/가중치 설정
"""
from typing import List, Dict, Optional
import os
import json
import logging

from config import settings

logger = logging.getLogger(__name__)


class SimpleRAGSystem:
    """벡터 DB 없이 Few-shot 프롬프트로 동작하는 간단한 RAG"""

    def __init__(self, data_dir: Optional[str] = None):
        self.data_dir = data_dir if data_dir is not None else settings.DATA_DIR
        # 정책 데이터: {문서ID: 마크다운 본문} 형태 (기존 동작과 동일)
        self.policy_data: Dict[str, str] = self._load_hardcoded_policies()
        # 참고용 데이터 (검색 로직에는 사용하지 않음)
        self.persona: Dict = self._load_json("persona.json", default={})
        self.regions: List[Dict] = self._load_json("regions.json", default=[])
        # 검색 키워드/가중치 설정
        search_config = self._load_json("keywords.json", default={})
        self._keywords: List[str] = search_config.get("keywords", [])
        self._kw_multiplier: int = search_config.get("keyword_score_multiplier", 2)
        self._bonuses: List[Dict] = search_config.get("bonuses", [])

    async def initialize(self):
        """초기화 (벡터 DB 없음)"""
        print("✅ Simple RAG System initialized (No Vector DB)")
        print(f"📚 Loaded {len(self.policy_data)} policy documents")

    def _load_json(self, filename: str, default):
        """data 디렉터리의 JSON 파일 로드. 실패시 경고 로그 후 기본값 반환."""
        path = os.path.join(self.data_dir, filename)
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except FileNotFoundError:
            logger.warning(f"데이터 파일을 찾을 수 없습니다: {path} (기본값 사용)")
            return default
        except (json.JSONDecodeError, OSError) as e:
            logger.warning(f"데이터 파일 로드 실패: {path} ({e}) (기본값 사용)")
            return default

    def _load_hardcoded_policies(self) -> Dict[str, str]:
        """정책 데이터를 data/policies.json 에서 로드한다.

        반환 형태는 기존과 동일한 Dict[문서ID, 본문문자열]. 파일이 없거나
        손상된 경우 빈 dict 를 반환해 앱이 죽지 않도록 한다.
        """
        data = self._load_json("policies.json", default={})
        # policies.json 스키마: {"policies": [{"id": ..., "content": ..., ...}, ...]}
        policies = data.get("policies", []) if isinstance(data, dict) else []
        result: Dict[str, str] = {}
        for item in policies:
            doc_id = item.get("id")
            content = item.get("content", "")
            if doc_id:
                result[doc_id] = content
        if not result:
            logger.warning("로드된 정책 문서가 없습니다. 검색 결과가 비어 있을 수 있습니다.")
        return result

    async def search(self, query: str, k: int = 3) -> List[Dict]:
        """키워드 기반 간단한 검색 (벡터 DB 대신)"""
        results = []
        query_lower = query.lower()

        # 각 문서에서 키워드 포함 여부 확인
        for doc_name, content in self.policy_data.items():
            score = 0
            content_lower = content.lower()

            # 키워드 점수 계산 (keywords.json 의 설정 사용)
            for keyword in self._keywords:
                if keyword in query_lower:
                    score += content_lower.count(keyword) * self._kw_multiplier

            # 질문 유형별 가중치 (keywords.json 의 bonuses 설정 사용)
            for bonus in self._bonuses:
                if any(q in query_lower for q in bonus.get("query_any", [])):
                    target = bonus.get("target")
                    needle = bonus.get("contains", "")
                    if target == "content":
                        if needle in content_lower:
                            score += bonus.get("score", 0)
                    elif target == "doc_id":
                        if needle in doc_name:
                            score += bonus.get("score", 0)

            if score > 0:
                results.append({
                    "content": content,
                    "metadata": {"source": doc_name},
                    "score": score
                })

        # 점수 높은 순으로 정렬
        results.sort(key=lambda x: x["score"], reverse=True)

        return results[:k]

    async def add_document(self, content: str, metadata: Dict = None):
        """새 문서 추가 (메모리에만 저장)"""
        doc_name = metadata.get("source", f"doc_{len(self.policy_data)}")
        self.policy_data[doc_name] = content
        print(f"✅ Added new document: {doc_name}")
