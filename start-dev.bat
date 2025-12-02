@echo off
echo ================================
echo Regional AI Chatbot
echo Full Stack Development Server
echo ================================
echo.

REM 새 터미널에서 백엔드 실행
echo [1/2] Starting Backend Server...
start "Backend Server" cmd /k "cd backend && venv\Scripts\activate && python main.py"

REM 잠시 대기 (백엔드가 시작되도록)
timeout /t 5 /nobreak > nul

REM 새 터미널에서 프론트엔드 실행
echo [2/2] Starting Frontend Server...
start "Frontend Server" cmd /k "cd OfflineHackaton_frontend && npm run dev"

echo.
echo ================================
echo Servers are starting...
echo.
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:5173
echo ================================
echo.
echo Press any key to stop all servers...
pause > nul

REM 서버 중지
taskkill /FI "WINDOWTITLE eq Backend Server*" /T /F > nul 2>&1
taskkill /FI "WINDOWTITLE eq Frontend Server*" /T /F > nul 2>&1

echo.
echo Servers stopped.

