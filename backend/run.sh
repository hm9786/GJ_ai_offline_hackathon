#!/bin/bash

echo "================================"
echo "Regional AI Chatbot Backend"
echo "================================"
echo ""

# 가상환경 확인
if [ ! -d "venv" ]; then
    echo "[1/3] Creating virtual environment..."
    python3 -m venv venv
else
    echo "[1/3] Virtual environment already exists"
fi

echo ""
echo "[2/3] Activating virtual environment..."
source venv/bin/activate

echo ""
echo "[3/3] Installing dependencies..."
pip install -r requirements.txt

echo ""
echo "================================"
echo "Starting FastAPI server..."
echo "Server will be available at: http://localhost:8000"
echo "API docs: http://localhost:8000/docs"
echo "================================"
echo ""

python main.py

