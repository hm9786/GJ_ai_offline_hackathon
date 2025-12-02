# Regional AI Chatbot Backend

FastAPI + LangGraph + RAG 기반 지역 추천 챗봇 백엔드

## 🚀 주요 기능

- **실시간 스트리밍 챗봇**: Server-Sent Events (SSE)를 통한 실시간 응답
- **RAG (Retrieval-Augmented Generation)**: 문서 기반 지식 검색 및 활용
- **LangGraph 멀티-툴 에이전트**: 여러 외부 API와 도구를 조합한 지능형 응답
- **OpenAI GPT 통합**: GPT-4 또는 GPT-3.5-turbo 활용

## 📋 설치 방법

### 1. 가상환경 생성 및 활성화

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Mac/Linux
python -m venv venv
source venv/bin/activate
```

### 2. 패키지 설치

```bash
pip install -r requirements.txt
```

### 3. 환경변수 설정

`.env.example` 파일을 `.env`로 복사하고 API 키를 설정하세요:

```bash
cp .env.example .env
```

`.env` 파일에 OpenAI API 키를 추가:

```
OPENAI_API_KEY=sk-your-actual-api-key-here
```

### 4. 서버 실행

```bash
# 개발 모드 (자동 리로드)
python main.py

# 또는
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

서버가 실행되면 `http://localhost:8000`에서 접속 가능합니다.

## 📡 API 엔드포인트

### 1. 헬스 체크
```
GET /
GET /api/health
```

### 2. 일반 챗봇 응답 (비스트리밍)
```
POST /api/chat

Request Body:
{
  "messages": [
    {"role": "user", "content": "강남구에 대해 알려주세요"}
  ],
  "user_info": {
    "budget": "15억",
    "family_type": "4인 가족"
  }
}
```

### 3. 실시간 스트리밍 챗봇
```
POST /api/chat/stream

Request Body: (동일)

Response: Server-Sent Events (SSE)
data: {"content": "안", "timestamp": "..."}
data: {"content": "녕", "timestamp": "..."}
data: {"done": true}
```

### 4. 지역 분석
```
POST /api/analyze

Request Body:
{
  "messages": [...대화 내용...],
  "user_info": {...}
}

Response:
{
  "analysis": {
    "user_preferences": {...},
    "recommended_regions": [...]
  }
}
```

## 🗂️ 프로젝트 구조

```
backend/
├── main.py              # FastAPI 메인 애플리케이션
├── agent.py             # LangGraph 에이전트 (RAG + 멀티-툴)
├── rag_system.py        # RAG 시스템 (문서 임베딩 및 검색)
├── tools.py             # LangChain 툴 정의
├── requirements.txt     # Python 패키지 의존성
├── .env.example         # 환경변수 예시
├── .env                 # 실제 환경변수 (gitignore)
├── documents/           # RAG용 문서 저장소
└── chroma_db/          # Vector DB (자동 생성)
```

## 🔧 커스터마이징

### 1. 문서 추가
`documents/` 폴더에 `.txt`, `.pdf`, `.md` 파일을 추가하면 자동으로 RAG 시스템에 인덱싱됩니다.

### 2. 툴 추가
`tools.py`에 새로운 `@tool` 데코레이터 함수를 추가하고, `agent.py`의 `self.tools` 리스트에 등록하세요.

### 3. LLM 모델 변경
`agent.py`의 `ChatOpenAI` 초기화 부분에서 모델을 변경할 수 있습니다:
```python
self.llm = ChatOpenAI(
    model="gpt-4o-mini",  # 또는 "gpt-3.5-turbo", "gpt-4"
    temperature=0.7,
)
```

## 🧪 테스트

### curl로 테스트
```bash
# 일반 챗봇
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "안녕하세요"}]}'

# 스트리밍 챗봇
curl -N http://localhost:8000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "강남구 추천해주세요"}]}'
```

## 🔗 프론트엔드 연동

프론트엔드에서 스트리밍 응답을 받으려면:

```typescript
const response = await fetch('http://localhost:8000/api/chat/stream', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    messages: chatMessages,
    user_info: userInfo
  })
});

const reader = response.body?.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  
  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');
  
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = JSON.parse(line.slice(6));
      if (data.content) {
        // 화면에 표시
        console.log(data.content);
      }
    }
  }
}
```

## 📝 주의사항

1. **API 키 보안**: `.env` 파일을 절대 Git에 커밋하지 마세요
2. **Rate Limiting**: OpenAI API 사용량 제한에 유의하세요
3. **Vector DB**: 첫 실행 시 문서 인덱싱에 시간이 걸릴 수 있습니다
4. **메모리**: 대량의 문서를 처리할 경우 메모리 사용량이 증가할 수 있습니다

## 🐛 문제 해결

### ChromaDB 오류
```bash
pip uninstall chromadb
pip install chromadb==0.4.22
```

### OpenAI API 오류
- API 키가 올바른지 확인
- OpenAI 계정에 크레딧이 있는지 확인
- 네트워크 연결 확인

## 📚 참고 자료

- [FastAPI 공식 문서](https://fastapi.tiangolo.com/)
- [LangChain 공식 문서](https://python.langchain.com/)
- [LangGraph 공식 문서](https://langchain-ai.github.io/langgraph/)
- [OpenAI API 문서](https://platform.openai.com/docs/)

