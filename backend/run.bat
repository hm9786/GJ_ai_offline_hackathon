@echo off
echo ================================
echo Regional AI Chatbot Backend
echo ================================
echo.

REM 가상환경 확인
if not exist "venv\Scripts\activate.bat" (
    echo [1/3] Creating virtual environment...
    python -m venv venv
) else (
    echo [1/3] Virtual environment already exists
)

echo.
echo [2/3] Activating virtual environment...
call venv\Scripts\activate.bat

echo.
echo [3/3] Installing dependencies...
pip install -r requirements.txt

echo.
echo ================================
echo Starting FastAPI server...
echo Server will be available at: http://localhost:8000
echo API docs: http://localhost:8000/docs
echo ================================
echo.

python main.py

