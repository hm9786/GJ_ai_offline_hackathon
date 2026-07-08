"""
LangChain Tools - 외부 API 및 데이터 소스와 연동

현재 실제로 사용되는 툴은 Tavily 웹검색(web_search_tavily) 하나뿐이다.
(이전에 있던 8개의 하드코딩 지역정보 스텁 툴과 중복 Tavily 래퍼는 제거함)
"""
from langchain_core.tools import tool
from typing import Dict, List
import os


# ================= Tavily 웹검색 툴 =================
@tool
async def web_search_tavily(query: str, max_results: int = 5) -> List[Dict]:
    """
    Tavily 웹검색으로 최신/외부 정보를 조회합니다.

    Args:
        query: 검색 질의어
        max_results: 최대 결과 수 (기본 5)

    Returns:
        [{"title": str, "url": str, "content": str}] 리스트
    """
    try:
        from tavily import TavilyClient
    except Exception:
        return [{
            "title": "Tavily client not installed",
            "url": "",
            "content": "tavily-python 패키지가 설치되어 있지 않습니다. requirements.txt를 확인하세요."
        }]

    api_key = os.getenv("TAVILY_API_KEY")
    if not api_key:
        return [{
            "title": "Missing TAVILY_API_KEY",
            "url": "",
            "content": ".env에 TAVILY_API_KEY를 설정해주세요."
        }]

    client = TavilyClient(api_key=api_key)
    try:
        res = client.search(query=query, max_results=max_results)
        results = []
        for item in res.get("results", [])[:max_results]:
            results.append({
                "title": item.get("title", ""),
                "url": item.get("url", ""),
                "content": item.get("content", "")
            })
        if not results:
            return [{"title": "검색 결과 없음", "url": "", "content": "해당 질의에 대한 웹 검색 결과가 없습니다."}]
        return results
    except Exception as e:
        return [{"title": "검색 오류", "url": "", "content": str(e)}]
