# 🚀 빠른 시작 가이드

5분 안에 챗봇을 실행하세요!

---

## 📦 1단계: 사전 준비

### 필수 설치
- ✅ Python 3.9+ ([다운로드](https://www.python.org/downloads/))
- ✅ Node.js 18+ ([다운로드](https://nodejs.org/))
- ✅ OpenAI API Key ([발급받기](https://platform.openai.com/api-keys))

---

## ⚙️ 2단계: 백엔드 설정 (2분)

### Windows
```powershell
# 1. 백엔드 폴더로 이동
cd backend

# 2. 가상환경 생성 및 활성화
python -m venv venv
venv\Scripts\activate

# 3. 패키지 설치
pip install -r requirements.txt

# 4. 환경변수 설정
copy .env.template .env
# .env 파일을 열어서 OPENAI_API_KEY를 입력하세요!

# 5. 서버 실행
python main.py
```

### Mac/Linux
```bash
# 1. 백엔드 폴더로 이동
cd backend

# 2. 가상환경 생성 및 활성화
python3 -m venv venv
source venv/bin/activate

# 3. 패키지 설치
pip install -r requirements.txt

# 4. 환경변수 설정
cp .env.template .env
# .env 파일을 열어서 OPENAI_API_KEY를 입력하세요!

# 5. 서버 실행
python main.py
```

**✅ 백엔드 실행 확인:**
- 브라우저에서 http://localhost:8000/api/health 접속
- `{"status": "healthy", ...}` 메시지가 보이면 성공!

---

## 🎨 3단계: 프론트엔드 설정 (2분)

**새 터미널을 열어서:**

```bash
# 1. 프론트엔드 폴더로 이동
cd OfflineHackaton_frontend

# 2. 패키지 설치
npm install

# 3. 개발 서버 실행
npm run dev
```

**✅ 프론트엔드 실행 확인:**
- 브라우저에서 http://localhost:5173/ 접속
- 챗봇 페이지가 보이면 성공!

---

## 🎉 4단계: 챗봇 테스트

1. 메인 페이지에서 "시작하기" 클릭
2. 정보 입력 페이지에서 기본 정보 입력
3. 챗봇 페이지에서 대화 시작!

**테스트 질문 예시:**
- "안녕하세요! 강남구에 대해 알려주세요."
- "서울에서 교육 환경이 좋은 지역을 추천해주세요."
- "분당구의 장단점이 뭔가요?"

---

## 🔧 자동 실행 (선택사항)

### Windows
```powershell
start-dev.bat
```

### Mac/Linux
```bash
chmod +x start-dev.sh
./start-dev.sh
```

이 스크립트는 백엔드와 프론트엔드를 자동으로 실행합니다!

---

## ❌ 문제가 발생했나요?

### 백엔드가 실행되지 않음
```
❌ ModuleNotFoundError: No module named 'xxx'
```
**해결:** 가상환경을 활성화했는지 확인하고 다시 설치
```bash
pip install -r requirements.txt
```

### OpenAI API 오류
```
❌ openai.AuthenticationError
```
**해결:** `.env` 파일에 올바른 API 키를 입력했는지 확인

### 프론트엔드가 백엔드에 연결 안됨
```
❌ 백엔드 서버와 연결할 수 없습니다
```
**해결:** 
1. 백엔드가 실행 중인지 확인 (http://localhost:8000/api/health)
2. 두 서버가 다른 터미널에서 실행 중인지 확인

### 포트가 이미 사용 중
```
❌ Port 8000 already in use
```
**해결:**
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID [PID번호] /F

# Mac/Linux
lsof -i :8000
kill -9 [PID번호]
```

---

## 📚 다음 단계

✅ 챗봇이 정상 작동하면:
1. [README.md](README.md) - 전체 기능 확인
2. [SETUP_GUIDE.md](SETUP_GUIDE.md) - 상세 설정
3. [backend/ARCHITECTURE.md](backend/ARCHITECTURE.md) - 아키텍처 이해
4. 문서 추가해서 RAG 테스트 (`backend/documents/`)
5. 커스터마이징 시작!

---

## 🎯 체크리스트

실행 전에 확인하세요:

- [ ] Python 3.9+ 설치됨
- [ ] Node.js 18+ 설치됨
- [ ] OpenAI API Key 발급받음
- [ ] 백엔드 가상환경 생성 및 활성화
- [ ] 백엔드 패키지 설치 완료
- [ ] `.env` 파일에 API 키 입력
- [ ] 백엔드 서버 실행 중 (http://localhost:8000)
- [ ] 프론트엔드 패키지 설치 완료
- [ ] 프론트엔드 서버 실행 중 (http://localhost:5173)
- [ ] 챗봇 테스트 완료!

---

**즐거운 코딩 되세요!** 🎉

