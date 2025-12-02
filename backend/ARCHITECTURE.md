# 🏗️ 시스템 아키텍처

## 전체 구조

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React)                        │
│  - ChatbotPage.tsx: 실시간 스트리밍 UI                      │
│  - SSE (Server-Sent Events)로 백엔드 연결                   │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/SSE
                     ↓
┌─────────────────────────────────────────────────────────────┐
│                    Backend (FastAPI)                         │
│  main.py: REST API 엔드포인트                               │
│    - POST /api/chat          (비스트리밍)                   │
│    - POST /api/chat/stream   (스트리밍)                     │
│    - POST /api/analyze       (지역 분석)                    │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ↓
┌─────────────────────────────────────────────────────────────┐
│                  Agent (LangGraph)                           │
│  agent.py: 멀티-툴 AI 에이전트                              │
│                                                              │
│  ┌──────────────────────────────────────────────────┐      │
│  │         LangGraph Workflow                        │      │
│  │                                                   │      │
│  │  [RAG Search] → [Tool Execution] → [LLM Response]│      │
│  │       ↓               ↓                 ↓        │      │
│  │  문서 검색      외부 API 호출     GPT 응답 생성  │      │
│  └──────────────────────────────────────────────────┘      │
│                                                              │
└───┬──────────────────┬───────────────────┬─────────────────┘
    │                  │                   │
    ↓                  ↓                   ↓
┌─────────┐    ┌──────────────┐    ┌─────────────┐
│   RAG   │    │    Tools     │    │   OpenAI    │
│ System  │    │   (API연동)  │    │   GPT API   │
└─────────┘    └──────────────┘    └─────────────┘
    │
    ↓
┌─────────┐
│ Chroma  │
│Vector DB│
└─────────┘
```

---

## 🔧 주요 컴포넌트

### 1. **main.py** - FastAPI 애플리케이션

**역할:**
- HTTP 엔드포인트 제공
- CORS 설정
- 요청/응답 처리
- 스트리밍 응답 관리

**주요 엔드포인트:**

```python
POST /api/chat          # 일반 챗봇 응답 (JSON)
POST /api/chat/stream   # 실시간 스트리밍 (SSE)
POST /api/analyze       # 지역 분석 및 추천
GET  /api/health        # 헬스 체크
```

**스트리밍 처리:**
- Server-Sent Events (SSE) 사용
- `StreamingResponse`로 실시간 데이터 전송
- 프론트엔드에서 `EventSource` 또는 `fetch` 사용

---

### 2. **agent.py** - LangGraph 에이전트

**역할:**
- 대화 관리
- RAG + 툴 + LLM 통합
- 워크플로우 오케스트레이션

**LangGraph 워크플로우:**

```python
┌─────────────┐
│  User Query │
└──────┬──────┘
       │
       ↓
┌─────────────┐
│ RAG Search  │  ← 관련 문서 검색
└──────┬──────┘
       │
       ↓
┌─────────────┐
│Tool Execute │  ← 외부 API 호출 (부동산, 교통 등)
└──────┬──────┘
       │
       ↓
┌─────────────┐
│LLM Response │  ← GPT가 최종 답변 생성
└──────┬──────┘
       │
       ↓
┌─────────────┐
│   Output    │
└─────────────┘
```

**State 관리:**
```python
class AgentState(TypedDict):
    messages: List[Any]        # 대화 히스토리
    user_info: Dict[str, Any]  # 사용자 정보
    context: str               # RAG에서 검색된 컨텍스트
    next_action: str          # 다음 액션
```

---

### 3. **rag_system.py** - RAG (검색 증강 생성)

**역할:**
- 문서 로딩 및 임베딩
- 벡터 DB 관리
- 유사도 검색

**프로세스:**

```
1. 문서 로드 (documents/*.txt)
   ↓
2. 청크 분할 (1000자 단위)
   ↓
3. OpenAI Embeddings
   ↓
4. Chroma Vector DB 저장
   ↓
5. 사용자 질문 → 임베딩 → 유사도 검색
   ↓
6. 관련 문서 반환 (Top-K)
```

**지원 포맷:**
- `.txt` - 텍스트 파일
- `.pdf` - PDF 문서
- `.md` - 마크다운

---

### 4. **tools.py** - LangChain 툴

**역할:**
- 외부 API 연동
- 데이터 소스 접근
- 기능별 모듈화

**제공되는 툴:**

| 툴 이름 | 설명 | 연동 가능 API |
|--------|------|--------------|
| `search_regional_info` | 지역 종합 정보 | 행정안전부 API |
| `get_real_estate_prices` | 부동산 가격 | 국토교통부 실거래가 API |
| `get_transportation_info` | 교통 정보 | 공공데이터포털 교통 API |
| `get_education_info` | 교육 환경 | 학교알리미 API |
| `analyze_demographics` | 인구통계 | 통계청 API |
| `search_nearby_facilities` | 주변 시설 | 카카오맵/네이버맵 API |
| `get_crime_statistics` | 범죄 통계 | 경찰청 API |
| `get_weather_climate` | 기후 정보 | 기상청 API |

**툴 추가 방법:**

```python
from langchain_core.tools import tool

@tool
async def your_new_tool(param: str) -> Dict:
    """
    툴 설명 (이 내용이 GPT에게 전달됨)
    
    Args:
        param: 파라미터 설명
    
    Returns:
        결과 설명
    """
    # API 호출 또는 데이터 처리
    result = await some_api_call(param)
    return result
```

---

## 🔄 데이터 흐름

### 일반 챗봇 요청

```
1. 프론트엔드: 사용자 메시지 전송
   ↓
2. FastAPI: POST /api/chat 수신
   ↓
3. Agent: get_response() 호출
   ↓
4. RAG: 관련 문서 검색
   ↓
5. Tools: 필요시 외부 API 호출
   ↓
6. LLM: 컨텍스트 + 툴 결과로 답변 생성
   ↓
7. FastAPI: JSON 응답 반환
   ↓
8. 프론트엔드: 메시지 표시
```

### 스트리밍 챗봇 요청

```
1. 프론트엔드: 스트리밍 요청
   ↓
2. FastAPI: POST /api/chat/stream (SSE)
   ↓
3. Agent: stream_response() 호출
   ↓
4. LLM: 스트리밍 모드로 응답 생성
   │
   ├→ 청크1 → SSE → 프론트엔드 (표시)
   ├→ 청크2 → SSE → 프론트엔드 (추가)
   ├→ 청크3 → SSE → 프론트엔드 (추가)
   │  ...
   └→ done  → SSE → 프론트엔드 (완료)
```

---

## 🎛️ 설정 및 커스터마이징

### LLM 모델 변경

**agent.py:**
```python
self.llm = ChatOpenAI(
    model="gpt-4o-mini",      # ← 여기 변경
    temperature=0.7,         # 창의성 (0.0 ~ 2.0)
    streaming=True,
    api_key=os.getenv("OPENAI_API_KEY")
)
```

**모델 옵션:**
- `gpt-4o-mini` - 빠르고 저렴 (권장)
- `gpt-3.5-turbo` - 빠르고 저렴
- `gpt-4` - 높은 품질, 느림
- `gpt-4-turbo` - 균형

### RAG 설정 조정

**rag_system.py:**
```python
self.text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,      # 청크 크기
    chunk_overlap=200,    # 청크 오버랩
    length_function=len,
)

# 검색 시
results = await self.search(query, k=3)  # Top-K 개수
```

### 시스템 프롬프트 수정

**agent.py - _llm_response_node():**
```python
system_prompt = f"""당신은 한국의 지역 정보를 제공하는 AI 상담 에이전트입니다.
사용자의 선호도와 요구사항을 파악하여 최적의 지역을 추천합니다.

{context}  # RAG 컨텍스트

답변 시 주의사항:
1. 친절하고 전문적인 톤을 유지하세요
2. 구체적이고 실용적인 정보를 제공하세요
...
"""
```

---

## 🔌 외부 API 연동

### 공공데이터포털 API 예시

```python
@tool
async def get_real_estate_prices(region_name: str) -> Dict:
    """국토교통부 실거래가 API 연동"""
    
    SERVICE_KEY = os.getenv("REAL_ESTATE_API_KEY")
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            "https://api.odcloud.kr/api/.../실거래가",
            params={
                "serviceKey": SERVICE_KEY,
                "region": region_name,
                "pageNo": 1,
                "numOfRows": 10
            }
        )
        data = response.json()
        
        # 데이터 가공
        avg_price = calculate_average(data["items"])
        
        return {
            "region": region_name,
            "average_price": avg_price,
            "data": data["items"][:5]
        }
```

### 환경변수 추가

**.env:**
```env
OPENAI_API_KEY=sk-...
REAL_ESTATE_API_KEY=your_key_here
KAKAO_API_KEY=your_key_here
```

---

## 📊 성능 최적화

### 1. 벡터 DB 캐싱
- Chroma DB는 디스크에 영구 저장
- 서버 재시작 시 인덱싱 불필요

### 2. 비동기 처리
- 모든 I/O 작업은 `async/await` 사용
- 동시성 향상

### 3. 스트리밍 응답
- SSE로 첫 토큰까지 시간 단축 (TTFT)
- 사용자 경험 개선

### 4. 캐싱 전략 (추가 구현 가능)
```python
from functools import lru_cache

@lru_cache(maxsize=100)
def get_cached_data(key: str):
    # 자주 조회되는 데이터 캐싱
    pass
```

---

## 🧪 테스트

### 단위 테스트 예시

**test_rag.py:**
```python
import pytest
from rag_system import RAGSystem

@pytest.mark.asyncio
async def test_rag_search():
    rag = RAGSystem()
    await rag.initialize()
    
    results = await rag.search("강남구 교통", k=3)
    
    assert len(results) > 0
    assert "content" in results[0]
```

### API 테스트

```bash
# 제공된 테스트 스크립트 사용
python test_api.py
```

---

## 🚀 배포

### Docker 배포 (예시)

**Dockerfile:**
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    volumes:
      - ./backend/documents:/app/documents
      - ./backend/chroma_db:/app/chroma_db
```

---

## 📝 로깅

### 로그 추가

```python
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@app.post("/api/chat")
async def chat(request: ChatRequest):
    logger.info(f"Chat request: {len(request.messages)} messages")
    # ...
    logger.info("Response generated successfully")
```

---

## 🔒 보안 고려사항

1. **API 키 관리**
   - `.env` 파일 사용
   - 절대 Git에 커밋하지 않기

2. **Rate Limiting**
   ```python
   from slowapi import Limiter
   
   limiter = Limiter(key_func=get_remote_address)
   
   @app.post("/api/chat")
   @limiter.limit("10/minute")
   async def chat(...):
       ...
   ```

3. **입력 검증**
   - Pydantic 모델로 자동 검증
   - 추가 비즈니스 로직 검증

---

## 📚 참고 자료

- [FastAPI 공식 문서](https://fastapi.tiangolo.com/)
- [LangChain 공식 문서](https://python.langchain.com/)
- [LangGraph 공식 문서](https://langchain-ai.github.io/langgraph/)
- [OpenAI API 문서](https://platform.openai.com/docs/)
- [Chroma DB 문서](https://docs.trychroma.com/)

