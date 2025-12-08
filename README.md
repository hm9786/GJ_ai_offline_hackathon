# 🤖 지역 추천 AI 챗봇

FastAPI + LangGraph + RAG를 활용한 실시간 스트리밍 AI 챗봇 시스템

시연 영상입니다!
https://youtu.be/zpquTZwbmNA?si=eRBJmpeCr9pcLo-a

<div align="center">

![React](https://img.shields.io/badge/React-19.1-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109-009688?logo=fastapi)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python)
![LangChain](https://img.shields.io/badge/LangChain-0.1-1C3C3C)

</div>

---

## 📋 목차

- [프로젝트 소개](#-프로젝트-소개)
- [주요 기능](#-주요-기능)
- [기술 스택](#-기술-스택)
- [시스템 구조](#-시스템-구조)
- [빠른 시작](#-빠른-시작)
- [상세 설정 가이드](#-상세-설정-가이드)
- [API 문서](#-api-문서)
- [프로젝트 구조](#-프로젝트-구조)
- [문제 해결](#-문제-해결)

---

## 🎯 프로젝트 소개

사용자와의 대화를 통해 선호도를 파악하고, RAG(Retrieval-Augmented Generation)와 다양한 외부 API를 활용하여 최적의 지역을 추천하는 AI 챗봇 시스템입니다.

### 핵심 특징

✨ **실시간 스트리밍** - ChatGPT처럼 응답을 실시간으로 표시  
📚 **RAG 시스템** - 문서 기반 지식 검색 및 활용  
🔧 **멀티-툴 에이전트** - LangGraph로 여러 도구를 조합  
🎨 **모던 UI** - Tailwind CSS 기반의 깔끔한 인터페이스  
⚡ **비동기 처리** - 빠르고 효율적인 응답

---

## 🚀 주요 기능

### 1. 실시간 스트리밍 챗봇
- Server-Sent Events (SSE)를 통한 실시간 응답
- 타이핑 효과로 자연스러운 대화 경험
- 로딩 상태 및 에러 처리

### 2. RAG (Retrieval-Augmented Generation)
- 문서 자동 인덱싱 (TXT, PDF, MD)
- 벡터 DB (Chroma) 기반 유사도 검색
- OpenAI Embeddings 활용

### 3. LangGraph 멀티-툴 에이전트
- 부동산 가격 조회
- 교통 정보 제공
- 교육 환경 분석
- 인구통계 데이터
- 주변 시설 검색
- 범죄 통계
- 기후 정보

### 4. 지능형 지역 분석
- 대화 기반 선호도 추출
- 맞춤형 지역 추천 (Top 3)
- 장단점 분석

---

## 🛠️ 기술 스택

### 백엔드
- **FastAPI** - 고성능 Python 웹 프레임워크
- **LangChain** - LLM 애플리케이션 프레임워크
- **LangGraph** - 멀티-에이전트 워크플로우
- **OpenAI GPT-4** - 대규모 언어 모델
- **Chroma** - 벡터 데이터베이스
- **Uvicorn** - ASGI 서버

### 프론트엔드
- **React 19** - UI 라이브러리
- **TypeScript** - 타입 안전성
- **Vite** - 빌드 도구
- **Tailwind CSS** - 유틸리티 CSS
- **Lucide React** - 아이콘

---

## 🏗️ 시스템 구조

```
┌─────────────────────┐
│   Frontend (React)  │
│   localhost:5173    │
└──────────┬──────────┘
           │ HTTP/SSE
           ↓
┌─────────────────────┐
│  Backend (FastAPI)  │
│   localhost:8000    │
└──────────┬──────────┘
           │
           ↓
┌─────────────────────┐
│  LangGraph Agent    │
│  ┌────────────────┐ │
│  │  RAG Search    │ │
│  │  Tool Execute  │ │
│  │  LLM Response  │ │
│  └────────────────┘ │
└─────────────────────┘
```

자세한 아키텍처는 [ARCHITECTURE.md](backend/ARCHITECTURE.md) 참조

---

## ⚡ 빠른 시작

### 사전 준비
- Python 3.9 이상
- Node.js 18 이상
- OpenAI API Key

### 1. 저장소 클론
```bash
git clone <repository-url>
cd OfflineHackaton_frontend
```

### 2. 백엔드 설정 및 실행

**Windows:**
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt

# .env 파일 생성
copy .env.template .env
# .env 파일에 OpenAI API 키 입력

# 서버 실행
python main.py
```

**Mac/Linux:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# .env 파일 생성
cp .env.template .env
# .env 파일에 OpenAI API 키 입력

# 서버 실행
python main.py
```

백엔드가 실행되면: `http://localhost:8000`

### 3. 프론트엔드 설정 및 실행

새 터미널에서:

```bash
cd OfflineHackaton_frontend
npm install
npm run dev
```

프론트엔드가 실행되면: `http://localhost:5173`

---

## 📖 상세 설정 가이드

자세한 설정 방법은 다음 문서를 참조하세요:

- **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - 전체 설정 가이드
- **[backend/README.md](backend/README.md)** - 백엔드 상세 문서
- **[backend/ARCHITECTURE.md](backend/ARCHITECTURE.md)** - 시스템 아키텍처

---

## 📡 API 문서

백엔드 실행 후 다음 주소에서 API 문서 확인:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### 주요 엔드포인트

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/health` | 헬스 체크 |
| POST | `/api/chat` | 일반 챗봇 응답 (JSON) |
| POST | `/api/chat/stream` | 스트리밍 챗봇 (SSE) |
| POST | `/api/analyze` | 지역 분석 및 추천 |

---

## 📁 프로젝트 구조

```
OfflineHackaton_frontend/
├── backend/                    # 백엔드 (FastAPI)
│   ├── main.py                # FastAPI 메인 앱
│   ├── agent.py               # LangGraph 에이전트
│   ├── rag_system.py          # RAG 시스템
│   ├── tools.py               # LangChain 툴
│   ├── requirements.txt       # Python 패키지
│   ├── .env.template          # 환경변수 템플릿
│   ├── documents/             # RAG용 문서
│   ├── chroma_db/             # Vector DB (자동 생성)
│   ├── README.md              # 백엔드 문서
│   ├── ARCHITECTURE.md        # 아키텍처 문서
│   └── test_api.py            # API 테스트 스크립트
│
├── OfflineHackaton_frontend/  # 프론트엔드 (React)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── MainPage.tsx
│   │   │   ├── InfoInputPage.tsx
│   │   │   ├── ChatbotPage.tsx    # 챗봇 페이지
│   │   │   ├── ReportPage.tsx
│   │   │   └── GuidePage.tsx
│   │   ├── components/
│   │   │   └── ui/
│   │   ├── config/
│   │   │   └── api.ts             # API 설정
│   │   ├── types/
│   │   │   └── index.ts           # 타입 정의
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── SETUP_GUIDE.md             # 설정 가이드
└── README.md                  # 이 파일
```

---

## 🧪 테스트

### 백엔드 API 테스트

```bash
cd backend
python test_api.py
```

### curl로 테스트

```bash
# 헬스 체크
curl http://localhost:8000/api/health

# 챗봇 요청
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "강남구에 대해 알려주세요"}
    ]
  }'

# 스트리밍
curl -N -X POST http://localhost:8000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "안녕하세요"}
    ]
  }'
```

---

## 🐛 문제 해결

### 백엔드 연결 오류
```
❌ 백엔드 서버와 연결할 수 없습니다
```

**해결방법:**
1. 백엔드가 실행 중인지 확인: `http://localhost:8000/api/health`
2. 포트 8000이 사용 가능한지 확인
3. `.env` 파일에 OpenAI API 키가 있는지 확인

### OpenAI API 오류
```
❌ openai.AuthenticationError: Invalid API key
```

**해결방법:**
1. `.env` 파일의 API 키 확인
2. [OpenAI 대시보드](https://platform.openai.com/account/usage)에서 크레딧 확인
3. API 키가 활성화되어 있는지 확인

### CORS 오류
```
❌ Access-Control-Allow-Origin
```

**해결방법:**
`backend/main.py`에서 CORS 설정 확인:
```python
allow_origins=["http://localhost:5173", "http://localhost:3000"]
```

### 패키지 설치 오류

**백엔드:**
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

**프론트엔드:**
```bash
rm -rf node_modules package-lock.json
npm install
```

---

## 🔧 커스터마이징

### 1. 문서 추가 (RAG)

`backend/documents/` 폴더에 문서 추가:
```
backend/documents/
├── 서울_강남구.txt
├── 경기_성남_분당구.txt
└── 새로운_지역.txt  ← 추가
```

서버 재시작 시 자동 인덱싱

### 2. 툴 추가

`backend/tools.py`:
```python
@tool
async def your_new_tool(param: str) -> Dict:
    """새로운 툴 설명"""
    # 구현
    return {...}
```

`backend/agent.py`에 등록:
```python
self.tools = [
    search_regional_info,
    your_new_tool,  # ← 추가
    ...
]
```

### 3. LLM 모델 변경

`backend/agent.py`:
```python
self.llm = ChatOpenAI(
    model="gpt-4o-mini",  # ← 변경
    temperature=0.7,
)
```

---

## 📚 참고 자료

- [FastAPI 공식 문서](https://fastapi.tiangolo.com/)
- [LangChain 공식 문서](https://python.langchain.com/)
- [LangGraph 공식 문서](https://langchain-ai.github.io/langgraph/)
- [OpenAI API 문서](https://platform.openai.com/docs/)
- [React 공식 문서](https://react.dev/)

---

## 📝 라이선스

MIT License

---

## 🤝 기여

이슈 및 PR을 환영합니다!

---

## 📞 문제가 있나요?

1. [Issues](../../issues)에 문제를 등록해주세요
2. [SETUP_GUIDE.md](SETUP_GUIDE.md)의 문제 해결 섹션 참조
3. [backend/ARCHITECTURE.md](backend/ARCHITECTURE.md)에서 아키텍처 확인

---

<div align="center">

**즐거운 개발 되세요!** 🚀

Made with ❤️ using FastAPI, LangGraph, and React

</div>

