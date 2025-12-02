"""
LangChain Tools - 외부 API 및 데이터 소스와 연동
"""
from langchain_core.tools import tool
from typing import Dict, List
from dotenv import load_dotenv
load_dotenv()
import httpx
import os

@tool
async def search_regional_info(region_name: str) -> str:
    """
    특정 지역의 종합 정보를 검색합니다.
    
    Args:
        region_name: 검색할 지역명 (예: "서울 강남구", "경기 성남시 분당구")
    
    Returns:
        지역 정보 문자열
    """
    # 실제로는 공공 API나 DB에서 데이터 조회
    # 여기서는 샘플 데이터 반환
    return f"""
{region_name} 지역 정보:
- 인구: 약 50만명
- 주요 특징: 교통 편리, 교육 환경 우수
- 개발 현황: 신규 개발 진행중
"""

@tool
async def get_real_estate_prices(region_name: str) -> Dict:
    """
    특정 지역의 부동산 가격 정보를 조회합니다.
    
    Args:
        region_name: 지역명
    
    Returns:
        부동산 가격 정보 딕셔너리
    """
    # 국토교통부 실거래가 API 연동 가능
    # 여기서는 샘플 데이터
    return {
        "region": region_name,
        "apartment_avg_price": "12억원",
        "officetel_avg_price": "5억원",
        "price_trend": "상승세",
        "monthly_transactions": 150
    }

@tool
async def get_transportation_info(region_name: str) -> Dict:
    """
    특정 지역의 교통 정보를 조회합니다.
    
    Args:
        region_name: 지역명
    
    Returns:
        교통 정보 딕셔너리
    """
    # 공공데이터포털 교통 API 연동 가능
    return {
        "region": region_name,
        "subway_lines": ["2호선", "7호선"],
        "bus_routes": 85,
        "average_commute_time": "40분",
        "parking_availability": "보통"
    }

@tool
async def get_education_info(region_name: str) -> Dict:
    """
    특정 지역의 교육 환경 정보를 조회합니다.
    
    Args:
        region_name: 지역명
    
    Returns:
        교육 정보 딕셔너리
    """
    # 학교알리미 API 등 연동 가능
    return {
        "region": region_name,
        "elementary_schools": 12,
        "middle_schools": 8,
        "high_schools": 6,
        "academies": 150,
        "libraries": 3,
        "education_quality": "상위권"
    }

@tool
async def analyze_demographics(region_name: str) -> Dict:
    """
    특정 지역의 인구통계 정보를 분석합니다.
    
    Args:
        region_name: 지역명
    
    Returns:
        인구통계 정보 딕셔너리
    """
    # 통계청 API 연동 가능
    return {
        "region": region_name,
        "total_population": 520000,
        "age_groups": {
            "0-19": "15%",
            "20-39": "35%",
            "40-59": "35%",
            "60+": "15%"
        },
        "households": 200000,
        "average_household_size": 2.6
    }

@tool
async def search_nearby_facilities(region_name: str, facility_type: str) -> List[Dict]:
    """
    특정 지역 주변의 편의시설을 검색합니다.
    
    Args:
        region_name: 지역명
        facility_type: 시설 유형 (예: "병원", "공원", "쇼핑몰")
    
    Returns:
        시설 정보 리스트
    """
    # 카카오맵 API, 네이버맵 API 등 연동 가능
    return [
        {
            "name": f"{facility_type} A",
            "distance": "500m",
            "rating": 4.5
        },
        {
            "name": f"{facility_type} B",
            "distance": "1.2km",
            "rating": 4.3
        }
    ]

@tool
async def get_crime_statistics(region_name: str) -> Dict:
    """
    특정 지역의 범죄 통계를 조회합니다.
    
    Args:
        region_name: 지역명
    
    Returns:
        범죄 통계 딕셔너리
    """
    # 경찰청 범죄통계 API 연동 가능
    return {
        "region": region_name,
        "safety_grade": "A",
        "crime_rate": "낮음",
        "major_crimes": 12,
        "safety_facilities": {
            "cctv": 850,
            "police_stations": 3
        }
    }

@tool
async def get_weather_climate(region_name: str) -> Dict:
    """
    특정 지역의 기후 정보를 조회합니다.
    
    Args:
        region_name: 지역명
    
    Returns:
        기후 정보 딕셔너리
    """
    # 기상청 API 연동 가능
    return {
        "region": region_name,
        "average_temperature": "13.5°C",
        "precipitation": "1200mm/년",
        "air_quality": "보통",
        "seasonal_characteristics": "사계절 뚜렷함"
    }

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

    import os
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


async def tavily_search(query: str, max_results: int = 5) -> List[Dict]:
    """
    Non-tool async wrapper to call Tavily and return results. Use this when
    you want to call the search programmatically (without LangChain tool
    wrapper behavior).
    """
    try:
        from tavily import TavilyClient
    except Exception:
        return [{
            "title": "Tavily client not installed",
            "url": "",
            "content": "tavily-python 패키지가 설치되어 있지 않습니다. requirements.txt를 확인하세요."
        }]

    import os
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

