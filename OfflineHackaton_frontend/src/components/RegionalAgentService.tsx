import { useState, useRef } from 'react';
import MainPage from '@/pages/MainPage';
import InfoInputPage from '@/pages/InfoInputPage';
import ChatbotPage from '@/pages/ChatbotPage';
import ReportPage from '@/pages/ReportPage';
import GuidePage from '@/pages/GuidePage';
import LoadingAnalysis from '@/components/LoadingAnalysis';
import type { UserData, ChatMessage, AnalysisResult } from '@/types';
import { analyzePersonalized } from '@/config/api';

const RegionalAgentService = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [userData, setUserData] = useState<UserData>({});
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  // 실제 백엔드 분석 결과 (없으면 ReportPage 가 정적 샘플로 폴백)
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  // 진행 중인 분석 요청 — LoadingAnalysis 가 이 Promise 를 기다린다
  const analysisPromiseRef = useRef<Promise<unknown> | undefined>(undefined);


  // 핸들러 함수들
  const handleStartConsultation = () => {
    setCurrentPage(2);
  };

  const handleStartChat = () => {
    // InfoInputPage 기준의 검증: 필수 5항목
    const isValid =
      userData.age !== undefined &&
      !!userData.gender &&
      !!userData.employmentStatus &&
      !!userData.maritalStatus &&
      userData.hasChildren !== undefined;

    if (!isValid) return;

    const introParts: string[] = [];
    if (userData.age !== undefined) introParts.push(`${userData.age}세`);
    if (userData.gender) introParts.push(userData.gender);
    if (userData.employmentStatus) introParts.push(userData.employmentStatus);
    if (userData.maritalStatus) introParts.push(userData.maritalStatus);
    if (userData.hasChildren !== undefined) introParts.push(userData.hasChildren ? '자녀 있음' : '자녀 없음');

    setChatMessages([
      {
        role: 'agent',
        content:
          `안녕하세요! 입력하신 정보를 바탕으로 상담을 시작하겠습니다.\n` +
          `프로필: ${introParts.join(', ')}\n` +
          `궁금하신 지원제도나 거주 희망 지역이 있으시면 자유롭게 말씀해주세요.`
      }
    ]);

    // 실제 개인화 분석 요청 시작 — 로딩 화면이 이 Promise 를 기다린다.
    // 실패 시에도 리포트로 진행하고 ReportPage 가 샘플 데이터로 폴백한다.
    analysisPromiseRef.current = analyzePersonalized(userData)
      .then((result) => {
        setAnalysis(result);
      })
      .catch((error) => {
        console.error('개인화 분석 요청 실패 — 샘플 데이터로 폴백합니다:', error);
        setAnalysis(null);
      });

    // 7: 로딩 화면 먼저 보여주기
    setCurrentPage(7);
  };

  const handleAnalysisComplete = () => {
    setCurrentPage(4);
  };

  const handleLoadingComplete = () => {
    // 로딩 완료 후 스플릿 화면 (Report 70% + Chatbot 30%)으로 이동
    setCurrentPage(6);
  };

  const handleSelectRegion = (regionName: string) => {
    setSelectedRegion(regionName);
    setCurrentPage(5);
  };

  const handleBackToChat = () => {
    setCurrentPage(3);
  };

  const handleBackToHome = () => {
    setCurrentPage(1);
  };

  const handleBackToMain = () => {
    setCurrentPage(1);
  };


  // 페이지 라우팅
  return (
    <div className="font-sans">
      {currentPage === 1 && (
        <MainPage onStartConsultation={handleStartConsultation} />
      )}
      {currentPage === 2 && (
        <InfoInputPage 
          userData={userData}
          setUserData={setUserData}
          onStartChat={handleStartChat}
          onBackToMain={handleBackToMain}
        />
      )}
      {currentPage === 3 && (
        <div className="h-screen">
          <ChatbotPage
            chatMessages={chatMessages}
            setChatMessages={setChatMessages}
            onAnalysisComplete={handleAnalysisComplete}
            userData={userData}
          />
        </div>
      )}
      {currentPage === 4 && (
        <ReportPage
          onSelectRegion={handleSelectRegion}
          onBackToChat={handleBackToChat}
          analysis={analysis ?? undefined}
        />
      )}
      {currentPage === 7 && (
        <LoadingAnalysis
          onComplete={handleLoadingComplete}
          waitFor={analysisPromiseRef.current}
          minDuration={1200}
        />
      )}
      {currentPage === 6 && (
        // 모바일: 세로 스택 / lg 이상: 리포트 70% + 챗봇 30% 분할
        <div className="min-h-screen lg:h-screen flex flex-col lg:flex-row">
          {/* 리포트 컬럼 — 독립 스크롤 */}
          <div className="w-full lg:w-[70%] h-[60vh] lg:h-auto overflow-y-auto">
            <ReportPage
              onSelectRegion={handleSelectRegion}
              onBackToChat={() => {}}
              analysis={analysis ?? undefined}
            />
          </div>
          {/* 챗봇 컬럼 — 독립 스크롤 */}
          <div className="w-full lg:w-[30%] flex-1 lg:flex-none min-h-0 border-t lg:border-t-0 lg:border-l border-neutral-200 overflow-hidden">
            <ChatbotPage
              chatMessages={chatMessages}
              setChatMessages={setChatMessages}
              onAnalysisComplete={() => {}}
              userData={userData}
            />
          </div>
        </div>
      )}
      {currentPage === 5 && selectedRegion && (
        <GuidePage 
          selectedRegion={selectedRegion}
          onBackToHome={handleBackToHome}
        />
      )}
    </div>
  );
};



export default RegionalAgentService;
