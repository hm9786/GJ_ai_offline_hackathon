"""RAG (Retrieval-Augmented Generation) 시스템
문서 임베딩, 저장, 검색 기능 제공
"""
from typing import List, Dict, Optional
import os
from pathlib import Path

from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_community.document_loaders import (
    DirectoryLoader,
    TextLoader,
    PyPDFLoader,
    UnstructuredMarkdownLoader,
)

# Try to import the RecursiveCharacterTextSplitter from common locations;
# provide a small fallback implementation if unavailable so the app doesn't
# crash on startup.
try:
    from langchain.text_splitter import RecursiveCharacterTextSplitter  # type: ignore
except Exception:
    try:
        from langchain_text_splitters import RecursiveCharacterTextSplitter  # type: ignore
    except Exception:
        class RecursiveCharacterTextSplitter:
            def __init__(self, chunk_size=1000, chunk_overlap=200, length_function=len):
                self.chunk_size = chunk_size
                self.chunk_overlap = chunk_overlap
                self.length_function = length_function

            def split_text(self, text: str):
                if not text:
                    return []
                chunks = []
                start = 0
                L = len(text)
                while start < L:
                    end = min(start + self.chunk_size, L)
                    chunks.append(text[start:end])
                    next_start = end - self.chunk_overlap
                    if next_start <= start:
                        next_start = end
                    start = next_start
                return chunks

            def split_documents(self, documents):
                splits = []
                for doc in documents:
                    content = getattr(doc, 'page_content', None) or (doc.get('page_content') if isinstance(doc, dict) else str(doc))
                    metadata = getattr(doc, 'metadata', None) or (doc.get('metadata') if isinstance(doc, dict) else {})
                    for chunk in self.split_text(content):
                        splits.append(type('D', (), {'page_content': chunk, 'metadata': metadata})())
                return splits


class RAGSystem:
    def __init__(self, documents_path: str = "./documents", persist_directory: str = "./chroma_db"):
        self.documents_path = documents_path
        self.persist_directory = persist_directory
        self.embeddings: Optional[OpenAIEmbeddings] = None
        self.vectorstore = None
        self.text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200, length_function=len)

    async def initialize(self):
        """Initialize embeddings and vector DB (create sample docs if needed)."""
        self.embeddings = OpenAIEmbeddings(model="text-embedding-3-small", api_key=os.getenv("OPENAI_API_KEY"))

        # Ensure documents folder exists and contains at least sample docs
        Path(self.documents_path).mkdir(parents=True, exist_ok=True)
        # If directory empty, create sample docs with Kim Eun-jung report data
        if not any(Path(self.documents_path).iterdir()):
            await self._create_sample_documents()

        # Force recreate vector DB with new Kim Eun-jung data
        print("📚 Recreating vector database with updated data...")
        if os.path.exists(self.persist_directory):
            import shutil
            try:
                shutil.rmtree(self.persist_directory)
                print("🗑️ Removed old vector database")
            except Exception as e:
                print(f"⚠️ Could not remove old DB: {e}")
        
        await self._load_and_index_documents()

    async def _create_sample_documents(self):
        """김은정님 맞춤 전남 지역 이주 지원 보고서 데이터를 샘플 문서로 생성"""
        
        sample_docs = {
            "김은정님_여수시_지원정책_상세.txt": """
# 📊 김은정님 맞춤 전남 지역 이주 지원 보고서

## 🎯 페르소나 요약
**이름**: 김은정  
**나이**: 47세 (여성, 기혼)  
**가족**: 배우자 + 자녀 2명 (초5 딸 11세, 고1 아들 16세)  
**월소득**: 약 220만원 (기준중위소득 130%)  
**현거주지**: 여수시  
**주요 니즈**: 자녀 교육비, 주거비, 생활비, 의료/복지 지원

## 📍 지역별 종합 점수 및 순위

### 🥇 1위: **여수시** (36.4점)
**총 지원사업**: 40개 (여수시 고유 10개 + 전남 전역 30개)

### 🥈 2위: **순천시** (29.7점)  
**총 지원사업**: 34개 (순천시 고유 4개 + 전남 전역 30개)

### 🥉 3위: **광양시** (27.5점)
**총 지원사업**: 32개 (광양시 고유 2개 + 전남 전역 30개)

## 💬 AI 선정 코멘트
**여수시가 1위로 선정된 이유**: 김은정님 가족 구성(자녀 2명)에 최적화된 **생활/금융 지원 10개**, **의료/복지 지원 3개**, **교육/주거 지원 5개**로 자녀 교육비와 주거비 부담 경감에 가장 효과적입니다. 특히 다자녀 가정 대상 보금자리, 학자금 지원, 무료 건강검진 등 실질적 혜택이 풍부합니다.

## 📊 비교 요약 테이블

| 항목 | 여수시 (1위) | 순천시 (2위) | 광양시 (3위) | 근거 | 체크 |
|------|------------|------------|------------|------|------|
| **교육/주거** | 5개 (7.5점) | 5개 (7.5점) | 6개 (9.0점) | 학자금 대출이자, 다자녀 보금자리, 청년임대주택, 학생교육수당 등 | ✅ |
| **생활/금융** | 10개 (13.0점) | 7개 (9.1점) | 6개 (7.8점) | 출산지원금, 근로자 생활안정자금, 청년 디딤돌 통장, 출생수당 등 | ✅ |
| **의료/복지** | 3개 (3.6점) | 2개 (2.4점) | 0개 (0.0점) | 신혼부부 무료 건강검진, 공공산후조리원, 난임부부 시술비 등 | ✅ |
| **재직지원** | 5개 (4.0점) | 3개 (2.4점) | 3개 (2.4점) | 고용유지지원금, 중소기업 청년 내일채움공제 등 | ✅ |
| **취업지원** | 15개 (7.5점) | 15개 (7.5점) | 15개 (7.5점) | 반도체 인력양성, 신재생에너지 취업패키지 등 (자녀 미래 대비) | △ |
| **창업지원** | 2개 (0.8점) | 2개 (0.8점) | 2개 (0.8점) | 청년창업 후속지원, 스마트팜 창농 지원 등 | △ |
| **총점** | **36.4점** | **29.7점** | **27.5점** | - | - |

**범례**: ✅ 요구사항 충족 / △ 부분 충족 / ✗ 미충족

## 🔍 여수시 지역별 상세 정보

### 📍 여수시 (1위)

#### **교육/주거 지원** (5개)

**1. 대학생 학자금 대출이자 지원**
- **지원자격**: 여수시 거주 대학생
- **신청기한**: 학기별 신청 (1학기)
- **지원액**: 학자금 대출 이자 일부 지원 (연 100~300만원)
- **링크**: https://job.jeonnam.go.kr/www/58
- **김은정님 해당**: ✅ 고1 자녀 대학 진학 후 활용 (장기 플랜)

**2. 여수형 청년임대주택**
- **지원자격**: 소득기준 충족, 여수시 거주 청년
- **신청기한**: 공고 시 모집
- **지원액**: 공공형 임대주택 (최대 20년 임차)
- **링크**: https://job.jeonnam.go.kr
- **김은정님 해당**: 자녀 성인 후 독립 지원 가능

**3. 신혼부부·다자녀가정 보금자리** (전남 전역)
- **지원자격**: 신혼부부·다자녀 가정
- **신청기한**: 상시모집
- **지원액**: 주거비 지원 (최대 5,000만원)
- **링크**: https://job.jeonnam.go.kr
- **김은정님 해당**: ✅ 자녀 2명 = 다자녀 해당! (최우선 추천)

**4. 전남학생교육수당** (전남 전역)
- **지원자격**: 전남 거주 학생
- **신청기한**: 학기별 (2월, 7월)
- **지원액**: 학생 교육 지원
- **링크**: https://job.jeonnam.go.kr
- **김은정님 해당**: ✅ 자녀 2명 모두 해당

**5. 반도체 인력양성** (전남 전역)
- **지원자격**: 전남·광주 대학생·고등학생 (연 500명 이상)
- **신청기한**: 상시모집
- **지원액**: 교육비 전액 (600억원 규모)
- **링크**: https://job.jeonnam.go.kr
- **김은정님 해당**: ✅ 고1 자녀 최적

#### **생활/금융 지원** (10개)

**1. 출산지원금**
- **지원자격**: 여수시 거주 출산가정
- **신청기한**: 출산 후 연중 신청
- **지원액**: 첫째 50만원, 둘째 100만원, 셋째 300만원
- **링크**: https://job.jeonnam.go.kr/www/58

**2. 근로자 생활안정자금**
- **지원자격**: 여수시 거주 근로자 (배우자 포함)
- **신청기한**: 상시모집
- **지원액**: 최대 2,500만원 (저금리 대출)
- **링크**: https://job.jeonnam.go.kr
- **김은정님 해당**: ✅ 배우자 근로자면 신청 가능 (최우선)

**3. 자립준비청년 지원**
- **지원자격**: 자립준비청년
- **신청기한**: 상시모집
- **지원액**: 생활 및 아이돌봄 지원
- **링크**: https://job.jeonnam.go.kr

**4. 청년 희망 디딤돌 통장** (전남 전역)
- **지원자격**: 저소득 근로청년 (만 18~45세)
- **신청기한**: 4월, 7월 모집
- **지원액**: 36개월 × 월 10만원 적립 → 총 720만원
- **링크**: https://job.jeonnam.go.kr
- **김은정님 해당**: ✅ 자녀 성인 후 활용 가능

**5. 청년 구직활동수당** (전남 전역)
- **지원자격**: 만 18~34세 미취업 청년
- **신청기한**: 2025년 모집
- **지원액**: 최대 300만원 + 구직성공금 60만원
- **링크**: https://job.jeonnam.go.kr

**6. 지역특화 중소기업 청년 학자금 상환 지원** (전남 전역)
- **지원자격**: 특화 중소기업 취업 청년
- **신청기한**: 상시모집
- **지원액**: 90만원 지원
- **링크**: https://job.jeonnam.go.kr
- **김은정님 해당**: ✅ 자녀 대학 졸업 후 취업시

**7. 농어민 공익수당** (전남 전역)
- **지원자격**: 전라남도 농어민
- **신청기한**: 연중
- **지원액**: 공익수당 지급
- **링크**: https://job.jeonnam.go.kr

**8~10. 기타 생활/금융 지원** (전남 전역 포함)

#### **의료/복지 지원** (3개)

**1. 신혼부부 무료 건강검진**
- **지원자격**: 여수시 신혼부부 (기혼자 포함)
- **신청기한**: 상시모집
- **지원액**: 건강검진 전액 무료 (연 100~200만원 절감)
- **링크**: https://job.jeonnam.go.kr
- **김은정님 해당**: ✅ 기혼 여성 해당! (즉시 신청 추천)

**2. 공공산후조리원**
- **지원자격**: 여수시 거주 산모
- **신청기한**: 출산 후 신청
- **지원액**: 산후조리 서비스 (1,500~2,000만원 상당)
- **링크**: https://job.jeonnam.go.kr/www/58
- **김은정님 해당**: 추가 출산 계획시

**3. 난임부부 시술비**
- **지원자격**: 여수시 거주 난임부부
- **신청기한**: 상시모집
- **지원액**: 시술비 일부 지원
- **링크**: https://job.jeonnam.go.kr/www/58

## 🎯 예상 연간 혜택 (여수시 기준)

### 최소 시나리오 (즉시 신청 가능)
- 신혼부부 무료 건강검진: **연 100~200만원 절감**
- 근로자 생활안정자금: **최대 2,500만원 대출**
- **최소 혜택: 100~200만원 + 대출 2,500만원**

### 중간 시나리오 (권장)
- 신혼부부·다자녀가정 보금자리: **5,000만원**
- 신혼부부 무료 건강검진: **200만원 절감**
- 근로자 생활안정자금: **2,500만원 대출**
- 대학생 학자금 대출이자 (자녀): **연 100~300만원 절감**
- **중간 혜택: 5,300~5,500만원 + 대출 2,500만원**

### 최대 시나리오 (모든 혜택 활용)
- 신혼부부·다자녀가정 보금자리: **5,000만원**
- 신혼부부 무료 건강검진: **200만원**
- 대학생 학자금 대출이자: **300만원**
- 청년 희망 디딤돌 통장 (자녀 2명): **1,440만원** (720만원×2)
- 반도체 인력양성: **교육비 전액 무료**
- 공공산후조리원 (추가 출산시): **1,500~2,000만원**
- **최대 혜택: 8,440~8,940만원**

## 📅 D-Day 캘린더 (2025년 기준)

### 🔴 즉시 신청 (D-7 이내)
- **신혼부부 무료 건강검진**: 상시모집 (즉시 신청)
- **근로자 생활안정자금**: 상시모집 (즉시 신청)

### 🟡 1개월 내 신청
- **신혼부부·다자녀가정 보금자리**: 상시모집 (2025.11.30까지 우선 신청)

### 🟢 2월 신청
- **전남학생교육수당**: 1학기 신청 (2025.02.01~02.28)

### 🟢 4월 신청
- **청년 희망 디딤돌 통장**: 4월 모집 (2025.04.01~04.30)

### 🟢 7월 신청
- **전남학생교육수당**: 2학기 신청 (2025.07.01~07.31)
- **청년 희망 디딤돌 통장**: 7월 모집 (2025.07.01~07.31)

### 🔵 장기 계획 (1년 이상)
- **대학생 학자금 대출이자**: 자녀 대학 진학 후 (2028년 예상)
- **반도체 인력양성**: 고1 자녀 대상 (2025년 상시 신청 가능)

## 📞 관련 기관 연락처
- **여수시청 복지정책과**: 061-659-XXXX
- **전라남도 인구청년정책관**: 061-286-2832
- **전라남도 일자리정책과**: 061-286-2931
- **여수시 교육청**: 061-XXX-XXXX
- **전라남도일자리통합정보망**: https://job.jeonnam.go.kr

## 🌟 최종 권고사항

김은정님 가족에게 **여수시**가 최적인 이유:

✅ **자녀 교육 지원 최다**: 학자금, 반도체 교육, 교육수당 등 5개  
✅ **생활/금융 지원 최강**: 10개 프로그램으로 생활비 부담 최소화  
✅ **의료/복지 충실**: 무료 건강검진, 산후조리원 등 3개  
✅ **주거비 지원 최대**: 다자녀 보금자리 5,000만원 + 생활안정자금 대출 2,500만원  
✅ **장기 플랜 지원**: 자녀 대학·취업 후 지원책 다수 준비

**예상 총 혜택: 연간 5,300~8,940만원**

*본 보고서는 2025년 10월 31일 기준 전라남도일자리통합정보망 데이터를 바탕으로 작성되었습니다. 정책 변경 가능성이 있으므로 신청 전 반드시 공식 홈페이지를 확인하시기 바랍니다.*
""",

            "순천시_광양시_비교분석.txt": """
# 순천시 vs 광양시 비교 분석 - 김은정님 기준

## 🥈 2위: 순천시 (29.7점)

### 교육/주거 지원 (5개)
- 전남 전역 4개 + 순천시 고유 1개 적용
- 신혼부부·다자녀가정 보금자리, 전남학생교육수당, 반도체 인력양성 등

### 생활/금융 지원 (7개)
- 전남 전역 6개 + 순천시 고유 1개
- 청년 희망 디딤돌 통장, 지역특화 학자금 상환 지원 등

### 의료/복지 지원 (2개)
- 순천시 고유 의료 지원 2개
- 소아응급체계, 의료 관련 복지 사업

## 🥉 3위: 광양시 (27.5점)

### 교육/주거 지원 (6개)
- 전남 전역 4개 + 광양시 고유 2개
- 주거 및 교육 지원 중심

### 생활/금융 지원 (6개)
- 전남 전역 6개
- 청년 디딤돌 통장, 학자금 상환 지원 등

### 의료/복지 지원 (0개)
- 광양시 고유 의료/복지 정책 없음

## 김은정님에게 여수시가 최적인 이유

1. **의료/복지 지원**: 여수시만 3개 보유 (순천시 2개, 광양시 0개)
2. **생활/금융 지원**: 여수시 10개로 최다 (순천시 7개, 광양시 6개)
3. **실질적 혜택**: 무료 건강검진, 근로자 생활안정자금 등 즉시 활용 가능
4. **자녀 교육**: 모든 지역 동일하지만 여수시는 추가 의료/생활 지원으로 종합 우위
"""
        }

        for filename, content in sample_docs.items():
            file_path = os.path.join(self.documents_path, filename)
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(content)

        print(f"✅ Created {len(sample_docs)} detailed policy documents for 김은정님 (47세, 자녀 2명)")

    async def _load_and_index_documents(self):
        """Load documents from the documents directory, split them, and build the Chroma DB."""
        documents = []

        if os.path.exists(self.documents_path):
            # load .txt files
            txt_loader = DirectoryLoader(self.documents_path, glob="**/*.txt", loader_cls=TextLoader, loader_kwargs={"encoding": "utf-8"})
            documents.extend(txt_loader.load())

            # try loading pdfs
            try:
                pdf_loader = DirectoryLoader(self.documents_path, glob="**/*.pdf", loader_cls=PyPDFLoader)
                documents.extend(pdf_loader.load())
            except Exception:
                pass

        if not documents:
            print("⚠️ No documents found to index; creating empty vector store.")
            self.vectorstore = Chroma(persist_directory=self.persist_directory, embedding_function=self.embeddings)
            return

        # split documents into chunks
        splits = self.text_splitter.split_documents(documents)
        print(f"📄 Loaded {len(documents)} documents, split into {len(splits)} chunks")

        # create and persist vectorstore
        self.vectorstore = Chroma.from_documents(documents=splits, embedding=self.embeddings, persist_directory=self.persist_directory)
        print(f"✅ Vector database created and persisted to {self.persist_directory}")

    async def search(self, query: str, k: int = 3) -> List[Dict]:
        """Similarity search against the vectorstore; returns list of dicts."""
        if not self.vectorstore:
            return []

        results = self.vectorstore.similarity_search_with_score(query, k=k)
        formatted = []
        for doc, score in results:
            formatted.append({"content": doc.page_content, "metadata": getattr(doc, 'metadata', {}), "score": score})
        return formatted

    async def add_document(self, content: str, metadata: Dict = None):
        """Add a new document (plain text) into the existing vectorstore."""
        if not self.vectorstore:
            print("⚠️ Vectorstore not initialized; skipping add_document")
            return

        splits = self.text_splitter.split_text(content)
        self.vectorstore.add_texts(texts=splits, metadatas=[metadata or {}] * len(splits))
        print(f"✅ Added new document with {len(splits)} chunks")