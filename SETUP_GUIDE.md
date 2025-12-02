# 🚀 지역 추천 AI 챗봇 설정 가이드

FastAPI 백엔드 + React 프론트엔드 + LangGraph + RAG를 사용한 실시간 AI 챗봇

## 📋 목차

1. [사전 준비](#사전-준비)
2. [백엔드 설정](#백엔드-설정)
3. [프론트엔드 설정](#프론트엔드-설정)
4. [실행 방법](#실행-방법)
5. [문제 해결](#문제-해결)

---

## 🔧 사전 준비

### 필수 설치 항목

1. **Python 3.9 이상**
   - [Python 다운로드](https://www.python.org/downloads/)
   - 설치 시 "Add Python to PATH" 체크

2. **Node.js 18 이상**
   - [Node.js 다운로드](https://nodejs.org/)

3. **OpenAI API 키**
   - [OpenAI 플랫폼](https://platform.openai.com/)에서 가입
   - API Keys 메뉴에서 새 API 키 생성
   - 크레딧이 있는지 확인 (최소 $5 권장)

---

## 🔙 백엔드 설정

### 1️⃣ 백엔드 폴더로 이동

```bash
cd backend
```

### 2️⃣ Python 가상환경 생성 및 활성화

**Windows:**
```powershell
python -m venv venv
venv\Scripts\activate
```

**Mac/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3️⃣ 패키지 설치

```bash
pip install -r requirements.txt
```

설치 시간: 약 2-5분 소요

### 4️⃣ 환경변수 설정

1. `.env.template` 파일을 복사하여 `.env` 파일 생성:

**Windows:**
```powershell
copy .env.template .env
```

**Mac/Linux:**
```bash
cp .env.template .env
```

2. `.env` 파일을 열어서 OpenAI API 키 입력:

```env
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxx
```

### 5️⃣ 백엔드 실행

**자동 실행 (권장):**

Windows:
```powershell
run.bat
```

Mac/Linux:
```bash
chmod +x run.sh
./run.sh
```

**수동 실행:**
```bash
python main.py
```

서버가 정상 실행되면:
```
✅ Chat Agent initialized successfully
INFO:     Uvicorn running on http://0.0.0.0:8000
```

**API 문서 확인:**
- http://localhost:8000/docs (Swagger UI)
- http://localhost:8000/redoc (ReDoc)

---

## 🎨 프론트엔드 설정

### 1️⃣ 프론트엔드 폴더로 이동

새 터미널을 열어서:

```bash
cd OfflineHackaton_frontend
```

### 2️⃣ 패키지 설치

```bash
npm install
```

### 3️⃣ 프론트엔드 실행

```bash
npm run dev
```

실행되면:
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
```

브라우저에서 http://localhost:5173/ 접속

---

## 🚀 실행 방법

### 전체 시스템 실행 순서

1. **백엔드 먼저 실행** (터미널 1)
   ```bash
   cd backend
   venv\Scripts\activate  # Windows
   # source venv/bin/activate  # Mac/Linux
   python main.py
   ```

2. **프론트엔드 실행** (터미널 2)
   ```bash
   cd OfflineHackaton_frontend
   npm run dev
   ```

3. **브라우저에서 접속**
   - http://localhost:5173/

### 시스템 구조

```
프론트엔드 (React)          백엔드 (FastAPI)
http://localhost:5173  -->  http://localhost:8000
                            
                            ↓
                            
                       LangGraph Agent
                            ↓
                    ┌───────┼───────┐
                    ↓       ↓       ↓
                  RAG    Tools   OpenAI
               (문서검색) (API)   (GPT)
```

---

## 🐛 문제 해결

### 백엔드 문제

#### 1. "ModuleNotFoundError: No module named 'xxx'"
```bash
# 가상환경 활성화 확인 후
pip install -r requirements.txt
```

#### 2. "openai.AuthenticationError: Invalid API key"
- `.env` 파일에 올바른 API 키가 있는지 확인
- API 키가 활성화되어 있고 크레딧이 있는지 확인
- [OpenAI 대시보드](https://platform.openai.com/account/usage)에서 확인

#### 3. "Port 8000 already in use"
```bash
# 다른 포트로 실행
uvicorn main:app --port 8001
```

프론트엔드에서도 해당 포트로 변경 필요:
```typescript
// src/pages/ChatbotPage.tsx
fetch('http://localhost:8001/api/chat/stream', ...)
```

#### 4. ChromaDB 오류
```bash
pip uninstall chromadb
pip install chromadb==0.4.22
```

### 프론트엔드 문제

#### 1. "Cannot connect to backend"
- 백엔드가 실행 중인지 확인
- http://localhost:8000/api/health 접속 테스트
- 브라우저 콘솔(F12)에서 CORS 에러 확인

#### 2. CORS 에러
백엔드 `main.py`의 CORS 설정 확인:
```python
allow_origins=["http://localhost:5173", "http://localhost:3000"]
```

#### 3. "npm install" 오류
```bash
# node_modules 삭제 후 재설치
rm -rf node_modules package-lock.json
npm install
```

---

## 📝 테스트

### 백엔드 API 테스트

**curl 사용:**
```bash
# 헬스 체크
curl http://localhost:8000/api/health

# 챗봇 테스트 (일반)
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "강남구에 대해 알려주세요"}
    ]
  }'

# 스트리밍 테스트
curl -N -X POST http://localhost:8000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "안녕하세요"}
    ]
  }'
```

**브라우저에서:**
- http://localhost:8000/docs 접속
- "Try it out" 버튼으로 각 API 테스트

---

## 🔄 개발 팁

### 백엔드 자동 리로드
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 프론트엔드 개발 서버
```bash
npm run dev
```
파일 저장 시 자동으로 브라우저 새로고침

### 로그 확인
- **백엔드**: 터미널에서 실시간 로그 확인
- **프론트엔드**: 브라우저 콘솔(F12) 확인

---

## 📚 추가 자료

### 문서 추가 (RAG)

`backend/documents/` 폴더에 문서 추가:

```
backend/documents/
├── 서울_강남구.txt
├── 경기_성남_분당구.txt
├── 새로운_지역.txt    ← 여기에 추가
└── ...
```

서버 재시작 시 자동으로 벡터 DB에 인덱싱됩니다.

### 툴 추가

`backend/tools.py`에 새 함수 추가:

```python
@tool
async def your_new_tool(param: str) -> Dict:
    """도구 설명"""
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

---

## 💡 주요 기능

✅ **실시간 스트리밍 챗봇** - ChatGPT처럼 한 글자씩 표시  
✅ **RAG (문서 검색)** - 제공된 문서에서 관련 정보 검색  
✅ **LangGraph 에이전트** - 여러 도구를 조합해서 답변  
✅ **멀티-툴 통합** - 부동산, 교통, 교육 등 다양한 정보 제공  
✅ **자동 스크롤** - 새 메시지 추가 시 자동으로 스크롤  
✅ **로딩 상태** - 응답 생성 중 시각적 피드백  

---

## 🎯 다음 단계

1. **실제 API 연동**: `tools.py`의 샘플 데이터를 실제 공공 API로 교체
2. **UI 개선**: 더 많은 인터랙션 요소 추가
3. **세션 관리**: 사용자별 대화 히스토리 저장
4. **배포**: AWS, Google Cloud 등에 배포

---

## 📞 지원

문제가 발생하면:
1. 에러 메시지 전체 복사
2. 어떤 단계에서 발생했는지 확인
3. 위 문제 해결 섹션 참조

즐거운 개발 되세요! 🚀

