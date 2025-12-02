#!/bin/bash

echo "================================"
echo "Regional AI Chatbot"
echo "Full Stack Development Server"
echo "================================"
echo ""

# 백엔드 실행 (백그라운드)
echo "[1/2] Starting Backend Server..."
cd backend
source venv/bin/activate
python main.py &
BACKEND_PID=$!
cd ..

# 잠시 대기
sleep 5

# 프론트엔드 실행 (백그라운드)
echo "[2/2] Starting Frontend Server..."
cd OfflineHackaton_frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "================================"
echo "Servers are running!"
echo ""
echo "Backend:  http://localhost:8000"
echo "Frontend: http://localhost:5173"
echo "================================"
echo ""
echo "Press Ctrl+C to stop all servers..."

# Ctrl+C 핸들러
trap "echo ''; echo 'Stopping servers...'; kill $BACKEND_PID $FRONTEND_PID; exit" INT

# 대기
wait

