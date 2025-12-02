"""
문서 관리 시스템
RAG 데이터를 실시간으로 추가/수정/삭제할 수 있는 기능 제공
"""
import os
import shutil
from typing import List, Dict, Optional
from pathlib import Path
import asyncio
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
import logging

from rag_system import RAGSystem

logger = logging.getLogger(__name__)

class DocumentChangeHandler(FileSystemEventHandler):
    """문서 폴더 변경 감지 핸들러"""
    
    def __init__(self, document_manager):
        self.document_manager = document_manager
        
    def on_created(self, event):
        if not event.is_directory and self._is_supported_file(event.src_path):
            logger.info(f"새 문서 감지: {event.src_path}")
            asyncio.create_task(self.document_manager.reload_documents())
    
    def on_modified(self, event):
        if not event.is_directory and self._is_supported_file(event.src_path):
            logger.info(f"문서 수정 감지: {event.src_path}")
            asyncio.create_task(self.document_manager.reload_documents())
    
    def on_deleted(self, event):
        if not event.is_directory and self._is_supported_file(event.src_path):
            logger.info(f"문서 삭제 감지: {event.src_path}")
            asyncio.create_task(self.document_manager.reload_documents())
    
    def _is_supported_file(self, file_path: str) -> bool:
        """지원되는 파일 형식인지 확인"""
        supported_extensions = {'.txt', '.pdf', '.md', '.docx'}
        return Path(file_path).suffix.lower() in supported_extensions

class DocumentManager:
    """문서 관리 클래스"""
    
    def __init__(self, documents_path: str = "./documents"):
        self.documents_path = documents_path
        self.rag_system: Optional[RAGSystem] = None
        self.observer: Optional[Observer] = None
        self.is_watching = False
        
    async def initialize(self, rag_system: RAGSystem):
        """문서 관리자 초기화"""
        self.rag_system = rag_system
        
        # 문서 폴더 확인
        if not os.path.exists(self.documents_path):
            os.makedirs(self.documents_path)
            logger.info(f"문서 폴더 생성: {self.documents_path}")
        
        # 파일 감시 시작
        await self.start_watching()
        
    async def start_watching(self):
        """문서 폴더 감시 시작"""
        if self.is_watching:
            return
            
        self.observer = Observer()
        event_handler = DocumentChangeHandler(self)
        self.observer.schedule(event_handler, self.documents_path, recursive=True)
        self.observer.start()
        self.is_watching = True
        logger.info(f"문서 폴더 감시 시작: {self.documents_path}")
    
    def stop_watching(self):
        """문서 폴더 감시 중지"""
        if self.observer and self.is_watching:
            self.observer.stop()
            self.observer.join()
            self.is_watching = False
            logger.info("문서 폴더 감시 중지")
    
    async def add_document(self, filename: str, content: str, metadata: Dict = None) -> bool:
        """새 문서 추가"""
        try:
            file_path = os.path.join(self.documents_path, filename)
            
            # 파일 저장
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(content)
            
            # RAG 시스템에 추가
            if self.rag_system:
                await self.rag_system.add_document(content, metadata or {"source": filename})
            
            logger.info(f"문서 추가 완료: {filename}")
            return True
            
        except Exception as e:
            logger.error(f"문서 추가 실패: {e}")
            return False
    
    async def update_document(self, filename: str, content: str) -> bool:
        """기존 문서 업데이트"""
        try:
            file_path = os.path.join(self.documents_path, filename)
            
            if not os.path.exists(file_path):
                logger.warning(f"파일이 존재하지 않음: {filename}")
                return False
            
            # 파일 업데이트
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(content)
            
            # RAG 시스템 재로드 (전체 재인덱싱)
            await self.reload_documents()
            
            logger.info(f"문서 업데이트 완료: {filename}")
            return True
            
        except Exception as e:
            logger.error(f"문서 업데이트 실패: {e}")
            return False
    
    async def delete_document(self, filename: str) -> bool:
        """문서 삭제"""
        try:
            file_path = os.path.join(self.documents_path, filename)
            
            if not os.path.exists(file_path):
                logger.warning(f"파일이 존재하지 않음: {filename}")
                return False
            
            # 파일 삭제
            os.remove(file_path)
            
            # RAG 시스템 재로드
            await self.reload_documents()
            
            logger.info(f"문서 삭제 완료: {filename}")
            return True
            
        except Exception as e:
            logger.error(f"문서 삭제 실패: {e}")
            return False
    
    async def reload_documents(self):
        """모든 문서 재로드 (벡터 DB 재구성)"""
        try:
            if not self.rag_system:
                return
            
            logger.info("문서 재로드 시작...")
            
            # 기존 벡터 DB 삭제
            if hasattr(self.rag_system, 'persist_directory') and os.path.exists(self.rag_system.persist_directory):
                shutil.rmtree(self.rag_system.persist_directory)
            
            # RAG 시스템 재초기화
            await self.rag_system.initialize()
            
            logger.info("문서 재로드 완료")
            
        except Exception as e:
            logger.error(f"문서 재로드 실패: {e}")
    
    def list_documents(self) -> List[Dict]:
        """문서 목록 조회"""
        documents = []
        
        if not os.path.exists(self.documents_path):
            return documents
        
        for filename in os.listdir(self.documents_path):
            file_path = os.path.join(self.documents_path, filename)
            
            if os.path.isfile(file_path):
                stat = os.stat(file_path)
                documents.append({
                    "filename": filename,
                    "size": stat.st_size,
                    "modified": stat.st_mtime,
                    "path": file_path
                })
        
        return documents
    
    def get_document_content(self, filename: str) -> Optional[str]:
        """문서 내용 조회"""
        try:
            file_path = os.path.join(self.documents_path, filename)
            
            if not os.path.exists(file_path):
                return None
            
            with open(file_path, 'r', encoding='utf-8') as f:
                return f.read()
                
        except Exception as e:
            logger.error(f"문서 읽기 실패: {e}")
            return None
    
    async def bulk_upload(self, files_data: List[Dict]) -> Dict:
        """여러 문서 일괄 업로드"""
        results = {
            "success": [],
            "failed": []
        }
        
        for file_data in files_data:
            filename = file_data.get("filename")
            content = file_data.get("content")
            
            if not filename or not content:
                results["failed"].append({
                    "filename": filename or "unknown",
                    "error": "파일명 또는 내용이 없음"
                })
                continue
            
            success = await self.add_document(filename, content, file_data.get("metadata"))
            
            if success:
                results["success"].append(filename)
            else:
                results["failed"].append({
                    "filename": filename,
                    "error": "업로드 실패"
                })
        
        # 일괄 업로드 후 재로드
        if results["success"]:
            await self.reload_documents()
        
        return results
