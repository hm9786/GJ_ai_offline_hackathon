# main.py

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional, AsyncIterator
import asyncio
import json
import logging
from datetime import datetime
import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv

# .env 파일 로드
load_dotenv()

from agent import ChatAgent
from document_manager import DocumentManager
from config import settings

# 로깅 설정
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 전역 인스턴스
chat_agent = None
document_manager = None


# ✅ Lifespan 이벤트 (최신 방식)
@asynccontextmanager
async def lifespan(app: FastAPI):
    """앱 시작/종료 이벤트"""
    global chat_agent, document_manager
    
    # Startup
    logger.info("🚀 Starting up...")

    try:
        # 에이전트 초기화
        chat_agent = ChatAgent()
        await chat_agent.initialize()
        logger.info("✅ Chat Agent initialized successfully")

        # 문서 관리자 초기화
        document_manager = DocumentManager()
        await document_manager.initialize(chat_agent.rag_system)
        logger.info("✅ Document Manager initialized successfully")
    except Exception as e:
        logger.error(f"❌ Initialization failed: {e}")
        raise

    yield

    # Shutdown
    logger.info("🔄 Shutting down...")
    if document_manager:
        document_manager.stop_watching()


# ✅ FastAPI 앱 생성
app = FastAPI(
    title="Regional AI Chatbot API",
    lifespan=lifespan
)

# CORS 설정

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]  # ⭐ 추가
)


# Pydantic 모델
class Message(BaseModel):
    role: str
    content: str
    timestamp: Optional[str] = None


class ChatRequest(BaseModel):
    messages: List[Message] = []
    user_info: Optional[dict] = None


class ChatResponse(BaseModel):
    response: str
    timestamp: str


class DocumentRequest(BaseModel):
    filename: str
    content: str
    metadata: Optional[dict] = None


class DocumentResponse(BaseModel):
    success: bool
    message: str
    filename: Optional[str] = None


@app.get("/")
async def root():
    """헬스 체크"""
    return {
        "status": "healthy",
        "service": "Regional AI Chatbot",
        "timestamp": datetime.now().isoformat()
    }


@app.post("/api/chat")
async def chat(request: ChatRequest):
    """일반 챗봇 응답 (비스트리밍)"""
    try:
        if not chat_agent:
            raise HTTPException(status_code=500, detail="Agent not initialized")
        
        messages = [{"role": msg.role, "content": msg.content} for msg in request.messages]
        response = await chat_agent.get_response(messages, request.user_info)
        
        return ChatResponse(
            response=response,
            timestamp=datetime.now().isoformat()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat/stream")
async def chat_stream(request: ChatRequest):
    """실시간 스트리밍 챗봇 응답"""
    
    async def generate() -> AsyncIterator[str]:
        try:
            if not chat_agent:
                yield f"data: {json.dumps({'error': 'Agent not initialized'})}\n\n"
                return
            
            messages = [{"role": msg.role, "content": msg.content} for msg in request.messages]
            
            async for chunk in chat_agent.stream_response(messages, request.user_info):
                data = {
                    "content": chunk,
                    "timestamp": datetime.now().isoformat()
                }
                yield f"data: {json.dumps(data)}\n\n"
                await asyncio.sleep(0.01)
            
            yield f"data: {json.dumps({'done': True})}\n\n"
            
        except Exception as e:
            error_data = {
                "error": str(e),
                "timestamp": datetime.now().isoformat()
            }
            yield f"data: {json.dumps(error_data)}\n\n"
    
    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


@app.post("/api/analyze")
async def analyze_region(request: ChatRequest):
    """개인화 지역 추천 리포트 생성.

    user_info(설문 입력) + 지역 데이터로 결정론적 점수를 계산하고,
    OPENAI_API_KEY 가 있으면 LLM 으로 사유를 보강한다. 키가 없어도
    폴백 리포트를 반환하므로 500 을 내지 않는다.
    """
    try:
        if not chat_agent:
            raise HTTPException(status_code=500, detail="Agent not initialized")

        analysis_result = await chat_agent.analyze_personalized(request.user_info)

        return {
            "analysis": analysis_result,
            "timestamp": datetime.now().isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/health")
async def health_check():
    """상세 헬스 체크"""
    return {
        "status": "healthy",
        "agent_ready": chat_agent is not None,
        "document_manager_ready": document_manager is not None,
        "timestamp": datetime.now().isoformat()
    }


# ==================== 문서 관리 API ====================

@app.get("/api/documents")
async def list_documents():
    """문서 목록 조회"""
    try:
        if not document_manager:
            raise HTTPException(status_code=500, detail="Document manager not initialized")
        
        documents = document_manager.list_documents()
        return {
            "documents": documents,
            "count": len(documents),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/documents")
async def add_document(request: DocumentRequest):
    """새 문서 추가"""
    try:
        if not document_manager:
            raise HTTPException(status_code=500, detail="Document manager not initialized")
        
        success = await document_manager.add_document(
            request.filename, 
            request.content, 
            request.metadata
        )
        
        if success:
            return DocumentResponse(
                success=True,
                message="문서가 성공적으로 추가되었습니다.",
                filename=request.filename
            )
        else:
            raise HTTPException(status_code=500, detail="문서 추가에 실패했습니다.")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/api/documents/{filename}")
async def update_document(filename: str, request: DocumentRequest):
    """문서 업데이트"""
    try:
        if not document_manager:
            raise HTTPException(status_code=500, detail="Document manager not initialized")
        
        success = await document_manager.update_document(filename, request.content)
        
        if success:
            return DocumentResponse(
                success=True,
                message="문서가 성공적으로 업데이트되었습니다.",
                filename=filename
            )
        else:
            raise HTTPException(status_code=404, detail="문서를 찾을 수 없습니다.")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/documents/{filename}")
async def delete_document(filename: str):
    """문서 삭제"""
    try:
        if not document_manager:
            raise HTTPException(status_code=500, detail="Document manager not initialized")
        
        success = await document_manager.delete_document(filename)
        
        if success:
            return DocumentResponse(
                success=True,
                message="문서가 성공적으로 삭제되었습니다.",
                filename=filename
            )
        else:
            raise HTTPException(status_code=404, detail="문서를 찾을 수 없습니다.")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/documents/{filename}")
async def get_document(filename: str):
    """문서 내용 조회"""
    try:
        if not document_manager:
            raise HTTPException(status_code=500, detail="Document manager not initialized")
        
        content = document_manager.get_document_content(filename)
        
        if content is not None:
            return {
                "filename": filename,
                "content": content,
                "timestamp": datetime.now().isoformat()
            }
        else:
            raise HTTPException(status_code=404, detail="문서를 찾을 수 없습니다.")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/documents/upload")
async def upload_file(file: UploadFile = File(...)):
    """파일 업로드"""
    try:
        if not document_manager:
            raise HTTPException(status_code=500, detail="Document manager not initialized")
        
        allowed_extensions = {'.txt', '.pdf', '.md', '.docx'}
        file_extension = os.path.splitext(file.filename)[1].lower()
        
        if file_extension not in allowed_extensions:
            raise HTTPException(
                status_code=400, 
                detail=f"지원되지 않는 파일 형식입니다. 지원 형식: {', '.join(allowed_extensions)}"
            )
        
        content = await file.read()
        
        if file_extension in ['.txt', '.md']:
            text_content = content.decode('utf-8')
        else:
            text_content = content.decode('utf-8', errors='ignore')
        
        success = await document_manager.add_document(
            file.filename,
            text_content,
            {"source": "upload", "original_filename": file.filename}
        )
        
        if success:
            return DocumentResponse(
                success=True,
                message="파일이 성공적으로 업로드되었습니다.",
                filename=file.filename
            )
        else:
            raise HTTPException(status_code=500, detail="파일 업로드에 실패했습니다.")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/documents/reload")
async def reload_documents():
    """모든 문서 재로드"""
    try:
        if not document_manager:
            raise HTTPException(status_code=500, detail="Document manager not initialized")
        
        await document_manager.reload_documents()
        
        return {
            "success": True,
            "message": "모든 문서가 성공적으로 재로드되었습니다.",
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",  # ⭐ import string 방식
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.RELOAD
    )
