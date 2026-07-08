# agent.py

"""
AI 에이전트 - LLM + RAG 통합 챗봇
사용자 질문에 대해 RAG 검색 후 LLM으로 답변 생성
"""

from typing import List, Dict, Optional, AsyncIterator
import asyncio
import logging

# LangChain imports
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage

from simple_rag_system import SimpleRAGSystem
from tools import web_search_tavily
from config import settings

logger = logging.getLogger(__name__)


# ============================================================================
# 결정론적 지역 점수 계산 (LLM 없이도 항상 동작하는 폴백 엔진)
# ============================================================================
#
# regions.json 필드 → 0~100 지표(subscore) 매핑 규칙 (모두 결정론적):
#
#   housing_cost ("7.5억")  : 낮을수록 좋음. affordability = 100-(억-5.0)*18.
#                             주거/생활 지원(education_housing + living_finance)을
#                             40% 가중 반영 → 실제 정착 비용 부담을 표현.
#   jobs   (0~10 척도)      : jobs_raw * 10.
#   education (0~10 척도)   : education_raw * 10 + education_housing 혜택수 * 1.5.
#   culture (0~4 척도)      : culture_raw * 18 + medical_welfare 혜택수 * 3
#                             (문화 + 삶의 질/복지 인프라).
#
# 사용자 가중치(_derive_weights): 기본 1.0 에서 user_info 로 가감.
#   자녀 있음        → education +1.5, housing +0.5 (자녀 교육/주거 중시)
#   구직중           → jobs +2.0,  학생 → jobs +1.0 (소득 기반 마련)
#   저소득(<=200만)  → housing +1.5,  중저소득(<=300만) → housing +0.8
#   고소득(>=400만)  → culture +1.0, housing -0.3 (부담보다 삶의 질)
#   나이 >=45        → culture +0.5,  나이 <=30 → jobs +0.5
#
# 최종 지역 점수 = Σ(weight_metric * metric) / Σ(weight) (0~100 가중평균).
# 동일 입력 → 동일 출력 (난수 없음).

_INCOME_LEVELS = {
    "100만원 미만": 1,
    "100-200만원": 2,
    "200-300만원": 3,
    "300-400만원": 4,
    "400-500만원": 5,
    "500만원 이상": 6,
}

_METRIC_LABELS_KO = {
    "housing": "주거",
    "jobs": "일자리",
    "education": "교육",
    "culture": "문화·복지",
}

_METRIC_REASON_TEMPLATES = {
    "housing": "주거비 부담이 상대적으로 낮고 주거·생활 지원이 많아 정착 초기 비용을 줄이기 유리합니다.",
    "jobs": "일자리 여건이 좋아 이주 후 소득 기반을 마련하기 유리합니다.",
    "education": "교육 환경 점수가 높아 자녀 교육과 정착에 유리합니다.",
    "culture": "문화·복지 인프라가 상대적으로 잘 갖춰져 생활 만족도가 높습니다.",
}


def _clamp_int(value: float, lo: int = 0, hi: int = 100) -> int:
    """실수를 [lo, hi] 범위의 정수로 (반올림 반내림 혼동 방지: 0.5 올림)."""
    v = int(value + 0.5) if value >= 0 else int(value - 0.5)
    return max(lo, min(hi, v))


def _parse_housing_cost(raw) -> float:
    """'7.5억' / '9억' / 7.5 → 억 단위 실수. 파싱 실패시 7.5 기본값."""
    if isinstance(raw, (int, float)):
        return float(raw)
    if not raw:
        return 7.5
    import re
    m = re.search(r"[\d.]+", str(raw))
    return float(m.group()) if m else 7.5


def _income_level(user_info: Optional[Dict]) -> int:
    """monthly_income 문자열 → 1~6 단계. 없으면 3(중간) 기본값."""
    if not user_info:
        return 3
    raw = user_info.get("monthly_income")
    if raw in _INCOME_LEVELS:
        return _INCOME_LEVELS[raw]
    # 숫자(만원)로 들어오는 경우도 방어적으로 처리
    if isinstance(raw, (int, float)):
        v = float(raw)
        if v < 100:
            return 1
        if v < 200:
            return 2
        if v < 300:
            return 3
        if v < 400:
            return 4
        if v < 500:
            return 5
        return 6
    return 3


def _has_children(user_info: Optional[Dict]) -> bool:
    if not user_info:
        return False
    if user_info.get("has_children") is True:
        return True
    if isinstance(user_info.get("children_count"), (int, float)) and user_info["children_count"] > 0:
        return True
    grades = user_info.get("children_grades")
    return bool(isinstance(grades, list) and grades)


def _region_metrics(region: Dict) -> Dict[str, int]:
    """regions.json 한 항목 → {housing, jobs, education, culture} 0~100 정수."""
    benefits = region.get("benefits", {}) or {}
    living_finance = float(benefits.get("living_finance", 0) or 0)
    medical_welfare = float(benefits.get("medical_welfare", 0) or 0)
    education_housing = float(benefits.get("education_housing", 0) or 0)

    cost_eok = _parse_housing_cost(region.get("housing_cost"))
    affordability = 100.0 - (cost_eok - 5.0) * 18.0
    affordability = max(0.0, min(100.0, affordability))
    housing = 0.6 * affordability + 0.4 * min(100.0, (education_housing + living_finance) * 5.0)

    jobs = float(region.get("jobs", 0) or 0) * 10.0
    education = float(region.get("education", 0) or 0) * 10.0 + education_housing * 1.5
    culture = float(region.get("culture", 0) or 0) * 18.0 + medical_welfare * 3.0

    return {
        "housing": _clamp_int(housing),
        "jobs": _clamp_int(jobs),
        "education": _clamp_int(education),
        "culture": _clamp_int(culture),
    }


def _derive_weights(user_info: Optional[Dict]) -> Dict[str, float]:
    """user_info → 4개 지표별 가중치. 규칙은 파일 상단 주석 참고."""
    w = {"housing": 1.0, "jobs": 1.0, "education": 1.0, "culture": 1.0}

    if _has_children(user_info):
        w["education"] += 1.5
        w["housing"] += 0.5

    employment = (user_info or {}).get("employment_status")
    if employment == "구직중":
        w["jobs"] += 2.0
    elif employment == "학생":
        w["jobs"] += 1.0

    level = _income_level(user_info)
    if level <= 2:
        w["housing"] += 1.5
    elif level <= 3:
        w["housing"] += 0.8
    if level >= 5:
        w["culture"] += 1.0
        w["housing"] = max(0.1, w["housing"] - 0.3)

    age = (user_info or {}).get("age")
    if isinstance(age, (int, float)):
        if age >= 45:
            w["culture"] += 0.5
        elif age <= 30:
            w["jobs"] += 0.5

    return w


def compute_region_scores(user_info: Optional[Dict], regions: List[Dict]) -> List[Dict]:
    """결정론적 폴백 엔진.

    각 지역의 0~100 지표를 계산하고 user_info 기반 가중치로 가중평균한 뒤
    점수 내림차순 정렬하여 rank(1..N)를 부여한다. 항상 유효한 결과를 반환.
    """
    weights = _derive_weights(user_info)
    weight_sum = sum(weights.values()) or 1.0

    scored = []
    for region in regions:
        metrics = _region_metrics(region)
        total = sum(weights[m] * metrics[m] for m in metrics) / weight_sum
        # 상위 기여 지표(가중치*값 기준) 정렬 → 템플릿 사유 생성에 사용
        drivers = sorted(metrics.keys(), key=lambda m: weights[m] * metrics[m], reverse=True)
        scored.append({
            "name": region.get("name", "알 수 없음"),
            "score": _clamp_int(total),
            "metrics": metrics,
            "drivers": drivers,
            "benefits": region.get("benefits", {}) or {},
        })

    # 점수 내림차순, 동점시 이름순으로 안정 정렬 (결정론적)
    scored.sort(key=lambda r: (-r["score"], r["name"]))
    for i, r in enumerate(scored, 1):
        r["rank"] = i
    return scored


def _template_reasons(region: Dict, user_info: Optional[Dict]) -> List[str]:
    """상위 기여 지표 2개 + 혜택 수치로 결정론적 한국어 사유 2줄 생성."""
    drivers = region.get("drivers") or ["education", "housing"]
    top = drivers[0]
    second = drivers[1] if len(drivers) > 1 else "housing"

    reason1 = _METRIC_REASON_TEMPLATES.get(top, "종합 여건이 우수합니다.")
    # 자녀가 있고 교육이 최상위 동인이면 문구를 자녀 중심으로 강조
    if top == "education" and _has_children(user_info):
        reason1 = "교육 환경 점수가 높아 자녀 정착에 특히 유리합니다."

    benefits = region.get("benefits", {}) or {}
    lf = benefits.get("living_finance", 0)
    mw = benefits.get("medical_welfare", 0)
    eh = benefits.get("education_housing", 0)
    reason2 = (
        f"생활/금융 {lf}개, 교육/주거 {eh}개, 의료/복지 {mw}개 지원으로 "
        f"{_METRIC_LABELS_KO.get(second, '생활')} 부담을 실질적으로 줄일 수 있습니다."
    )
    return [reason1, reason2]


def _persona_summary_fallback(user_info: Optional[Dict]) -> str:
    """user_info 요약 1~2문장 (LLM 없이)."""
    if not user_info:
        return "입력하신 조건을 반영해 전라남도 여수·순천·광양 3개 지역을 비교 분석했습니다."

    parts = []
    age = user_info.get("age")
    if isinstance(age, (int, float)):
        parts.append(f"{int(age)}세")
    if user_info.get("employment_status"):
        parts.append(str(user_info["employment_status"]))
    if user_info.get("marital_status"):
        parts.append(str(user_info["marital_status"]))
    if _has_children(user_info):
        cnt = user_info.get("children_count")
        grades = user_info.get("children_grades")
        if isinstance(grades, list) and grades:
            parts.append(f"자녀 {len(grades)}명({'·'.join(str(g) for g in grades)})")
        elif isinstance(cnt, (int, float)) and cnt > 0:
            parts.append(f"자녀 {int(cnt)}명")
        else:
            parts.append("자녀 있음")
    if user_info.get("monthly_income"):
        parts.append(f"월소득 {user_info['monthly_income']}")

    profile = ", ".join(parts) if parts else "입력하신 조건"

    emphases = []
    if _has_children(user_info):
        emphases.append("교육")
    if _income_level(user_info) <= 3:
        emphases.append("주거·생활비")
    if user_info.get("employment_status") in ("구직중", "학생"):
        emphases.append("일자리")
    emphasis_text = "·".join(dict.fromkeys(emphases)) or "종합 정착 여건"

    return f"{profile} 조건을 반영해 {emphasis_text} 지원을 우선 고려하여 지역을 분석했습니다."


class ChatAgent:
    """RAG + LLM 통합 챗봇 에이전트"""

    def __init__(self):
        self.rag_system: Optional[SimpleRAGSystem] = None
        self.llm: Optional[ChatOpenAI] = None

    async def initialize(self):
        """에이전트 초기화

        OPENAI_API_KEY 가 없어도 앱이 죽지 않도록 한다. 키가 없으면 LLM 은
        비활성(None)으로 두고 RAG 시스템만 초기화한다. 이 경우 /api/analyze 는
        결정론적 폴백 리포트로 정상 동작하며, LLM 이 필요한 챗봇 엔드포인트만
        런타임에 오류를 반환한다.
        """
        # OpenAI API 키 확인 (없으면 LLM 비활성)
        api_key = settings.OPENAI_API_KEY
        if api_key:
            self.llm = ChatOpenAI(
                model=settings.OPENAI_MODEL,
                temperature=settings.OPENAI_TEMPERATURE,
                api_key=api_key,
                streaming=True
            )
            logger.info(f"✅ LLM initialized ({settings.OPENAI_MODEL})")
        else:
            self.llm = None
            logger.warning(
                "⚠️ OPENAI_API_KEY not set — LLM disabled. "
                "/api/analyze will use the deterministic fallback; chat endpoints require a key."
            )

        # SimpleRAGSystem 초기화 (키 유무와 무관하게 항상 초기화)
        self.rag_system = SimpleRAGSystem()
        await self.rag_system.initialize()
        logger.info("✅ Simple RAG System initialized")

    async def get_response(self, messages: List[Dict], user_info: Optional[Dict] = None) -> str:
        """
        일반 챗봇 응답 생성 (비스트리밍)
        """
        if not self.llm or not self.rag_system:
            raise ValueError("Agent not initialized. Call initialize() first.")

        user_query = messages[-1]["content"] if messages else ""

        # Optional: LLM-only mode
        if settings.LLM_ONLY:
            system_prompt = self._build_system_prompt_no_rag(user_info)
            chat_messages = [SystemMessage(content=system_prompt)]
            for msg in messages[:-1]:
                if msg["role"] == "user":
                    chat_messages.append(HumanMessage(content=msg["content"]))
                elif msg["role"] == "assistant":
                    chat_messages.append(AIMessage(content=msg["content"]))
            chat_messages.append(HumanMessage(content=user_query))
            response = await self.llm.ainvoke(chat_messages)
            return response.content

        # RAG 검색 (키워드 기반)
        try:
            search_results = await asyncio.wait_for(
                self.rag_system.search(user_query, k=settings.RAG_TOP_K),
                timeout=settings.RAG_TIMEOUT
            )
            logger.info(f"🔍 RAG 검색 결과: {len(search_results)}개 문서 발견")
            for i, result in enumerate(search_results[:2]):
                logger.info(f"  문서 {i+1}: {result.get('content', '')[:100]}...")
        except asyncio.TimeoutError:
            logger.warning("⚠️ RAG search timed out")
            search_results = []
        except Exception as e:
            logger.warning(f"⚠️ RAG search failed: {e}")
            search_results = []

        # 컨텍스트 구성
        context = self._format_context(search_results)

        # RAG 결과가 없으면 웹 검색 시도
        if not search_results:
            try:
                logger.info(f"🔎 Tavily 웹검색 시도: '{user_query}'")
                tavily_snippets = await asyncio.wait_for(
                    web_search_tavily.ainvoke({"query": user_query, "max_results": 5}),
                    timeout=settings.RAG_TIMEOUT
                )
            except asyncio.TimeoutError:
                logger.warning("⚠️ Web augmentation timed out")
                tavily_snippets = None
            except Exception as e:
                logger.warning(f"⚠️ Web augmentation failed: {e}")
                tavily_snippets = None

            if isinstance(tavily_snippets, list) and tavily_snippets:
                first = tavily_snippets[0]
                if isinstance(first, dict) and first.get("title") in ["Missing TAVILY_API_KEY", "Tavily client not installed", "검색 오류"]:
                    logger.warning(f"⚠️ Tavily tool error: {first.get('content')}")
                    system_prompt = self._build_system_prompt_no_rag(user_info)
                else:
                    web_context = "\n\n".join([
                        f"[웹] {item.get('title','')}: {item.get('content','')[:500]} (출처: {item.get('url','')})"
                        for item in tavily_snippets
                    ])
                    context = (context + "\n\n" + web_context).strip()
                    system_prompt = self._build_system_prompt(context, user_info)
            else:
                system_prompt = self._build_system_prompt_no_rag(user_info)
        else:
            system_prompt = self._build_system_prompt(context, user_info)

        # 메시지 구성
        chat_messages = [SystemMessage(content=system_prompt)]

        for msg in messages[:-1]:
            if msg["role"] == "user":
                chat_messages.append(HumanMessage(content=msg["content"]))
            elif msg["role"] == "assistant":
                chat_messages.append(AIMessage(content=msg["content"]))

        chat_messages.append(HumanMessage(content=user_query))

        # LLM 호출
        response = await self.llm.ainvoke(chat_messages)

        return response.content

    async def stream_response(self, messages: List[Dict], user_info: Optional[Dict] = None) -> AsyncIterator[str]:
        """스트리밍 챗봇 응답 생성"""
        if not self.llm or not self.rag_system:
            raise ValueError("Agent not initialized")

        user_query = messages[-1]["content"] if messages else ""

        # RAG 검색
        try:
            search_results = await asyncio.wait_for(
                self.rag_system.search(user_query, k=settings.RAG_TOP_K),
                timeout=settings.RAG_TIMEOUT
            )
            logger.info(f"🔍 RAG 검색 결과 (스트림): {len(search_results)}개 문서 발견")
        except asyncio.TimeoutError:
            logger.warning("⚠️ RAG search timed out during streaming")
            search_results = []
        except Exception as e:
            logger.warning(f"⚠️ RAG search error during streaming: {e}")
            search_results = []

        context = self._format_context(search_results)

        # RAG 결과 없으면 웹 검색
        if not search_results:
            try:
                logger.info(f"🔎 Tavily 웹검색 시도 (스트림): '{user_query}'")
                tavily_snippets = await asyncio.wait_for(
                    web_search_tavily.ainvoke({"query": user_query, "max_results": 5}),
                    timeout=settings.RAG_TIMEOUT
                )
            except asyncio.TimeoutError:
                logger.warning("⚠️ Web augmentation timed out during streaming")
                tavily_snippets = None
            except Exception as e:
                logger.warning(f"⚠️ Web augmentation failed during streaming: {e}")
                tavily_snippets = None

            if isinstance(tavily_snippets, list) and tavily_snippets:
                first = tavily_snippets[0]
                if isinstance(first, dict) and first.get("title") in ["Missing TAVILY_API_KEY", "Tavily client not installed", "검색 오류"]:
                    system_prompt = self._build_system_prompt_no_rag(user_info)
                else:
                    web_context = "\n\n".join([
                        f"[웹] {item.get('title','')}: {item.get('content','')[:500]} (출처: {item.get('url','')})"
                        for item in tavily_snippets
                    ])
                    context = (context + "\n\n" + web_context).strip()
                    system_prompt = self._build_system_prompt(context, user_info)
            else:
                system_prompt = self._build_system_prompt_no_rag(user_info)
        else:
            system_prompt = self._build_system_prompt(context, user_info)

        # 메시지 구성
        chat_messages = [SystemMessage(content=system_prompt)]
        for msg in messages[:-1]:
            if msg["role"] == "user":
                chat_messages.append(HumanMessage(content=msg["content"]))
            elif msg["role"] == "assistant":
                chat_messages.append(AIMessage(content=msg["content"]))

        chat_messages.append(HumanMessage(content=user_query))

        # 스트리밍 호출
        async for chunk in self.llm.astream(chat_messages):
            if hasattr(chunk, 'content') and chunk.content:
                yield chunk.content

    async def analyze_region(self, messages: List[Dict], user_info: Optional[Dict] = None) -> Dict:
        """지역 분석 수행 (구조화된 응답)"""
        if not self.llm or not self.rag_system:
            raise ValueError("Agent not initialized")

        user_query = messages[-1]["content"] if messages else ""

        # RAG 검색
        search_results = await self.rag_system.search(user_query, k=settings.RAG_TOP_K)
        context = self._format_context(search_results)

        # 분석용 프롬프트
        analysis_prompt = f"""
당신은 지역 전문 분석가입니다. 다음 정보를 바탕으로 지역을 분석하세요.

사용자 질문: {user_query}

관련 지역 정보:
{context}

다음 형식으로 JSON 응답하세요:
{{
    "region": "지역명",
    "score": 점수(0-100),
    "pros": ["장점1", "장점2", "장점3"],
    "cons": ["단점1", "단점2"],
    "recommendation": "종합 추천 의견",
    "key_factors": {{
        "education": 점수,
        "transportation": 점수,
        "cost_of_living": 점수,
        "infrastructure": 점수
    }}
}}
"""

        messages = [
            SystemMessage(content="You are a regional analysis expert. Always respond in valid JSON format."),
            HumanMessage(content=analysis_prompt)
        ]

        response = await self.llm.ainvoke(messages)

        # JSON 파싱 시도
        try:
            import json
            analysis = json.loads(response.content)
            return analysis
        except Exception:
            return {
                "region": "알 수 없음",
                "score": 0,
                "analysis": response.content
            }

    async def analyze_personalized(self, user_info: Optional[Dict] = None) -> Dict:
        """개인화 지역 추천 리포트 생성 (프론트엔드 계약 준수).

        1) compute_region_scores 로 결정론적 점수/지표를 먼저 계산 (항상 성공).
        2) OPENAI_API_KEY 가 있고 LLM 호출이 성공하면 persona_summary 와
           지역별 reasons 를 LLM 으로 보강 (방어적 파싱).
        3) LLM 이 없거나 실패/파싱불가 시 템플릿 기반 한국어 사유로 폴백.
        절대 예외를 전파하지 않는다 (항상 유효한 리포트 반환).
        """
        from datetime import datetime

        regions = []
        if self.rag_system and getattr(self.rag_system, "regions", None):
            regions = self.rag_system.regions
        # rag_system 이 비어 있으면 빈 리스트 → 빈 리포트 (500 방지)

        ranked = compute_region_scores(user_info, regions)
        top = ranked[:3]

        # --- 결정론적 폴백 (항상 준비) ---
        persona_summary = _persona_summary_fallback(user_info)
        reasons_by_region = {r["name"]: _template_reasons(r, user_info) for r in top}

        # --- LLM 보강 (있을 때만, 실패해도 폴백 유지) ---
        if self.llm and top:
            try:
                context = ""
                if self.rag_system:
                    try:
                        query = "여수 순천 광양 지원 정책 추천 이유 교육 주거 일자리"
                        search_results = await asyncio.wait_for(
                            self.rag_system.search(query, k=settings.RAG_TOP_K),
                            timeout=settings.RAG_TIMEOUT,
                        )
                        context = self._format_context(search_results)
                    except Exception as e:
                        logger.warning(f"⚠️ analyze RAG search failed: {e}")

                scores_desc = "\n".join(
                    f"- {r['name']}(점수 {r['score']}): 주거 {r['metrics']['housing']}, "
                    f"일자리 {r['metrics']['jobs']}, 교육 {r['metrics']['education']}, "
                    f"문화·복지 {r['metrics']['culture']}"
                    for r in top
                )
                names = [r["name"] for r in top]
                prompt = f"""당신은 전라남도 이주 지원 지역 분석가입니다.
아래 '계산된 점수'와 '정책 참고자료'만 근거로, 사용자에게 각 지역을 추천하는 이유를 작성하세요.
점수를 왜곡하지 말고, 높은 지표를 근거로 삼으세요.

[사용자 정보]
{user_info or '입력 없음'}

[계산된 점수 (높은 순)]
{scores_desc}

[정책 참고자료]
{context or '참고자료 없음'}

반드시 아래 JSON 형식으로만, 다른 텍스트 없이 응답하세요:
{{
  "persona_summary": "사용자 조건을 1~2문장으로 요약",
  "regions": {{
    {", ".join(f'"{n}": ["짧은 한국어 이유1", "짧은 한국어 이유2"]' for n in names)}
  }}
}}
각 이유는 40자 이내의 자연스러운 한국어 한 문장입니다."""

                response = await asyncio.wait_for(
                    self.llm.ainvoke([
                        SystemMessage(content="You are a regional analysis expert. Respond only with valid JSON."),
                        HumanMessage(content=prompt),
                    ]),
                    timeout=settings.RAG_TIMEOUT + 20.0,
                )
                parsed = self._parse_llm_json(response.content)
                if isinstance(parsed, dict):
                    ps = parsed.get("persona_summary")
                    if isinstance(ps, str) and ps.strip():
                        persona_summary = ps.strip()
                    llm_regions = parsed.get("regions")
                    if isinstance(llm_regions, dict):
                        for r in top:
                            rs = llm_regions.get(r["name"])
                            if isinstance(rs, list):
                                clean = [str(x).strip() for x in rs if str(x).strip()][:2]
                                if len(clean) >= 2:
                                    reasons_by_region[r["name"]] = clean
                logger.info("✅ analyze LLM enrichment applied")
            except Exception as e:
                logger.warning(f"⚠️ analyze LLM enrichment failed, using deterministic fallback: {e}")

        # --- 계약 형식으로 조립 ---
        result_regions = []
        for r in top:
            result_regions.append({
                "name": r["name"],
                "rank": r["rank"],
                "score": r["score"],
                "reasons": reasons_by_region.get(r["name"], _template_reasons(r, user_info)),
                "metrics": r["metrics"],
            })

        return {
            "persona_summary": persona_summary,
            "top_pick": top[0]["name"] if top else "",
            "generated_at": datetime.now().isoformat(),
            "regions": result_regions,
        }

    @staticmethod
    def _parse_llm_json(text: str):
        """LLM 응답에서 JSON 을 방어적으로 추출/파싱. 실패시 None."""
        import json
        import re
        if not text:
            return None
        s = text.strip()
        # ```json ... ``` 코드펜스 제거
        if s.startswith("```"):
            s = re.sub(r"^```[a-zA-Z]*\n?", "", s)
            s = re.sub(r"\n?```$", "", s).strip()
        try:
            return json.loads(s)
        except Exception:
            pass
        # 본문 중 첫 { ... 마지막 } 구간 추출 재시도
        start = s.find("{")
        end = s.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                return json.loads(s[start:end + 1])
            except Exception:
                return None
        return None

    def _format_context(self, search_results: List[Dict]) -> str:
        """RAG 검색 결과를 컨텍스트 문자열로 포맷팅"""
        if not search_results:
            return "관련 정보를 찾지 못했습니다."

        context_parts = []
        for i, result in enumerate(search_results, 1):
            content = result.get("content", "")
            source = result.get("metadata", {}).get("source", "unknown")

            context_parts.append(f"[문서 {i}] (출처: {source})\n{content}\n")

        return "\n".join(context_parts)

    def _build_system_prompt(self, context: str, user_info: Optional[Dict] = None) -> str:
        """시스템 프롬프트 생성"""
        base_prompt = f"""당신은 전라남도 지역 이주 지원 전문 AI 어시스턴트입니다.

**전문 분야**:
- 전라남도 여수시, 순천시, 광양시 지역 정책 및 지원사업
- 자녀 교육비, 주거비, 생활비, 의료/복지 지원 정책
- 다자녀 가정, 중년 부모 대상 맞춤형 지원 방안
- 신혼부부·다자녀가정 보금자리, 학자금 지원, 건강검진 등

**보유 정보**:
{context}

**답변 방식**:
1. 제공된 보고서 데이터를 우선적으로 활용하여 답변
2. 구체적인 지원액, 신청기한, 자격요건, 연락처 등 실용적 정보 제공
3. 여수시(1위), 순천시(2위), 광양시(3위) 순위와 근거 설명
4. 사용자 상황(나이, 자녀, 소득)에 맞는 맞춤형 추천
5. 신청 절차, D-Day 캘린더, 필요 서류 등 실행 가능한 가이드 제공
6. 정보가 부족하면 "보고서에 포함되지 않은 정보입니다" 명시
7. 친근하고 실용적인 한국어로 답변
"""

        # 사용자 정보 추가
        if user_info:
            user_context = f"\n**사용자 정보**:\n"
            if "age" in user_info:
                user_context += f"- 나이: {user_info['age']}세\n"
            if "family_type" in user_info:
                user_context += f"- 가족 형태: {user_info['family_type']}\n"
            if "budget" in user_info:
                user_context += f"- 예산: {user_info['budget']}\n"

            base_prompt += user_context

        return base_prompt

    def _build_system_prompt_no_rag(self, user_info: Optional[Dict] = None) -> str:
        """RAG 결과가 없을 때 사용하는 시스템 프롬프트"""
        base_prompt = f"""당신은 지역 정보 전문 AI 어시스턴트입니다.

**역할(검색 결과 없음 시 LLM 모드)**:
- 제공된 문서가 없으므로, 당신의 일반적인 지식과 상식에 근거해 사용자 질문에 답하십시오.
- 불확실하거나 최신성이 필요한 정보는 솔직하게 '확인 필요'라고 표시하십시오.
- 가능한 경우 출처(예: 홈페이지, 교육청 등)를 확인하라고 권장하십시오.
- 한국어로 자연스럽고 친절하게 답변하십시오.

**사용자 정보**:
{'' if not user_info else user_info}
"""
        return base_prompt
