# agent.py (수정 완료 버전)

"""
AI 에이전트 - LLM + RAG 통합 챗봇
사용자 질문에 대해 RAG 검색 후 LLM으로 답변 생성
"""

from typing import List, Dict, Optional, AsyncIterator
import os
from dotenv import load_dotenv
import asyncio

# LangChain imports
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder

# ✅ 수정: SimpleRAGSystem import
from simple_rag_system import SimpleRAGSystem
from tools import web_search_tavily, tavily_search

load_dotenv()


class ChatAgent:
    """RAG + LLM 통합 챗봇 에이전트"""
    
    def __init__(self):
        # ✅ 수정: SimpleRAGSystem으로 타입 변경
        self.rag_system: Optional[SimpleRAGSystem] = None
        self.llm: Optional[ChatOpenAI] = None
        self.conversation_history: List[Dict] = []
        
    async def initialize(self):
        """에이전트 초기화"""
        # OpenAI API 키 확인
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY not found in .env file")
        
        # LLM 초기화
        self.llm = ChatOpenAI(
            model="gpt-4o-mini",
            temperature=0.7,
            api_key=api_key,
            streaming=True
        )
        print("✅ LLM initialized (gpt-4o-mini)")
        
        # ✅ 수정: SimpleRAGSystem으로 초기화
        self.rag_system = SimpleRAGSystem()
        await self.rag_system.initialize()
        print("✅ Simple RAG System initialized")
    
    async def get_response(self, messages: List[Dict], user_info: Optional[Dict] = None) -> str:
        """
        일반 챗봇 응답 생성 (비스트리밍)
        """
        if not self.llm or not self.rag_system:
            raise ValueError("Agent not initialized. Call initialize() first.")
        
        user_query = messages[-1]["content"] if messages else ""

        # Optional: LLM-only mode
        llm_only_flag = os.getenv("LLM_ONLY", "false").lower() in ("1", "true", "yes")
        if llm_only_flag:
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
                self.rag_system.search(user_query, k=5), 
                timeout=10.0
            )
            print(f"🔍 RAG 검색 결과: {len(search_results)}개 문서 발견")
            for i, result in enumerate(search_results[:2]):
                print(f"  문서 {i+1}: {result.get('content', '')[:100]}...")
        except asyncio.TimeoutError:
            print("⚠️ RAG search timed out")
            search_results = []
        except Exception as e:
            print(f"⚠️ RAG search failed: {e}")
            search_results = []

        # 컨텍스트 구성
        context = self._format_context(search_results)

        # RAG 결과가 없으면 웹 검색 시도
        if not search_results:
            try:
                print(f"🔎 Tavily 웹검색 시도: '{user_query}'")
                tavily_snippets = await asyncio.wait_for(
                    web_search_tavily.ainvoke({"query": user_query, "max_results": 5}), 
                    timeout=10.0
                )
            except asyncio.TimeoutError:
                print("⚠️ Web augmentation timed out")
                tavily_snippets = None
            except Exception as e:
                print(f"⚠️ Web augmentation failed: {e}")
                tavily_snippets = None

            if isinstance(tavily_snippets, list) and tavily_snippets:
                first = tavily_snippets[0]
                if isinstance(first, dict) and first.get("title") in ["Missing TAVILY_API_KEY", "Tavily client not installed", "검색 오류"]:
                    print(f"⚠️ Tavily tool error: {first.get('content')}")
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
                self.rag_system.search(user_query, k=5), 
                timeout=10.0
            )
            print(f"🔍 RAG 검색 결과 (스트림): {len(search_results)}개 문서 발견")
        except asyncio.TimeoutError:
            print("⚠️ RAG search timed out during streaming")
            search_results = []
        except Exception as e:
            print(f"⚠️ RAG search error during streaming: {e}")
            search_results = []

        context = self._format_context(search_results)

        # RAG 결과 없으면 웹 검색
        if not search_results:
            try:
                print(f"🔎 Tavily 웹검색 시도 (스트림): '{user_query}'")
                tavily_snippets = await asyncio.wait_for(
                    web_search_tavily.ainvoke({"query": user_query, "max_results": 5}), 
                    timeout=10.0
                )
            except asyncio.TimeoutError:
                print("⚠️ Web augmentation timed out during streaming")
                tavily_snippets = None
            except Exception as e:
                print(f"⚠️ Web augmentation failed during streaming: {e}")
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
        search_results = await self.rag_system.search(user_query, k=5)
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
        except:
            return {
                "region": "알 수 없음",
                "score": 0,
                "analysis": response.content
            }
    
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
    
    async def clear_history(self):
        """대화 히스토리 초기화"""
        self.conversation_history = []
