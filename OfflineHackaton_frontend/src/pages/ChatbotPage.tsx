import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Loader2, MessageCircle, AlertCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatMessage, UserData } from '@/types';
import { streamChatRequest, healthCheck } from '@/config/api';

interface ChatbotPageProps {
  chatMessages: ChatMessage[];
  setChatMessages: (messages: ChatMessage[]) => void;
  onAnalysisComplete: () => void;
  userData?: UserData;
}

// UserData → 백엔드 user_info(snake_case) 로 변환. 정의된 값만 포함.
function toUserInfo(userData: UserData = {}): Record<string, unknown> {
  const info: Record<string, unknown> = {};
  if (userData.age !== undefined) info.age = userData.age;
  if (userData.gender) info.gender = userData.gender;
  if (userData.employmentStatus) info.employment_status = userData.employmentStatus;
  if (userData.maritalStatus) info.marital_status = userData.maritalStatus;
  if (userData.hasChildren !== undefined) info.has_children = userData.hasChildren;
  if (userData.childrenCount !== undefined) info.children_count = userData.childrenCount;
  if (userData.childrenGrades?.length) info.children_grades = userData.childrenGrades;
  if (userData.monthlyIncome) info.monthly_income = userData.monthlyIncome;
  if (userData.currentResidence) info.current_residence = userData.currentResidence;
  if (userData.additionalInfo) info.additional_info = userData.additionalInfo;
  return info;
}

const ChatbotPage: React.FC<ChatbotPageProps> = ({
  chatMessages,
  setChatMessages,
  onAnalysisComplete,
  userData = {},
}) => {
  const [currentInput, setCurrentInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  // 메시지가 추가될 때마다 스크롤을 아래로
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, streamingMessage]);

  // 종료 확인 모달: 열릴 때 기본 버튼 포커스 + Escape 로 닫기
  useEffect(() => {
    if (!showExitConfirm) return;
    confirmButtonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowExitConfirm(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showExitConfirm]);

  const handleSend = async () => {
    if (!currentInput.trim() || isLoading) return;

    const userMessage = currentInput;
    setCurrentInput('');
    setIsLoading(true);
    setStreamingMessage('');
    setErrorText(null);

    // 사용자 메시지 추가
    const updatedMessages = [
      ...chatMessages,
      { role: 'user', content: userMessage }
    ];
    setChatMessages(updatedMessages);

    let accumulatedMessage = '';

    // 스트리밍 API 호출 (헬퍼 함수 사용) — 실제 사용자 정보(user_info) 전달
    await streamChatRequest(
      updatedMessages,
      toUserInfo(userData),
      // onChunk
      (content: string) => {
        accumulatedMessage += content;
        setStreamingMessage(accumulatedMessage);
      },
      // onDone
      () => {
        if (accumulatedMessage) {
          setChatMessages([
            ...updatedMessages,
            { role: 'agent', content: accumulatedMessage }
          ]);
        }
        setStreamingMessage('');
        setIsLoading(false);

        // 분석 완료 조건 체크 (5번의 대화 후)
        if (updatedMessages.length >= 5) {
          setTimeout(() => onAnalysisComplete(), 1500);
        }
      },
      // onError — 원시 에러 메시지를 에이전트 말풍선으로 노출하지 않고, 별도 에러 상태로 표시
      (error: Error) => {
        console.error('Streaming error:', error);
        setStreamingMessage('');
        setIsLoading(false);
        setErrorText(
          error.message.startsWith('HTTP') || /fetch|network|Failed/i.test(error.message)
            ? '백엔드 서버와 연결할 수 없습니다. 서버가 실행 중인지 확인해주세요.'
            : error.message
        );
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleExitChat = () => setShowExitConfirm(true);
  const confirmExit = () => onAnalysisComplete();
  const cancelExit = () => setShowExitConfirm(false);

  const hasMessages = chatMessages.length > 0;

  return (
    <div className="h-full bg-white">
      {/* 종료 확인 모달 */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={cancelExit}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-dialog-title"
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="exit-dialog-title" className="text-xl font-bold text-neutral-900 mb-4">
              챗봇을 종료하시겠습니까?
            </h3>
            <p className="text-neutral-600 mb-6">
              현재까지의 분석 결과를 바탕으로 리포트 페이지로 이동합니다.
            </p>
            <div className="flex gap-3">
              <button
                onClick={cancelExit}
                className="flex-1 px-4 py-2 border border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-50 transition-all"
              >
                계속하기
              </button>
              <button
                ref={confirmButtonRef}
                onClick={confirmExit}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              >
                종료하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 단독 챗봇 패널 */}
      <div className="h-full flex">
        <div className="flex-1 flex flex-col bg-white min-h-0">
          <div className="bg-white p-4 border-b border-neutral-200 relative flex-shrink-0">
            {/* 종료 버튼 */}
            <button
              onClick={handleExitChat}
              className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-all"
              aria-label="챗봇 종료"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-purple-500 rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 text-sm">AI 지역 상담 에이전트</h3>
                <OnlineStatus />
              </div>
            </div>
          </div>

          <div className="flex-1 bg-neutral-50 overflow-y-auto p-4 space-y-3 min-h-0">
            {/* 빈 상태 */}
            {!hasMessages && !isLoading && !streamingMessage && (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10">
                <div className="w-14 h-14 rounded-full bg-primary-100 flex items-center justify-center mb-4">
                  <MessageCircle className="w-7 h-7 text-primary-600" />
                </div>
                <p className="text-neutral-800 font-semibold mb-1">무엇이든 물어보세요</p>
                <p className="text-sm text-neutral-500 max-w-xs">
                  거주 희망 지역, 관심 있는 지원제도, 가족 상황 등을 자유롭게 말씀해주시면
                  전남 이주에 맞는 정보를 안내해드립니다.
                </p>
              </div>
            )}

            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white'
                      : 'bg-white text-neutral-900 border border-neutral-200'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="text-sm leading-relaxed whitespace-pre-line">{msg.content}</p>
                  ) : (
                    <div className="markdown-body">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* 스트리밍 메시지 표시 */}
            {streamingMessage && (
              <div className="flex justify-start">
                <div className="max-w-[85%] bg-white text-neutral-900 border border-neutral-200 rounded-2xl px-4 py-2.5 shadow-sm">
                  <div className="markdown-body">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingMessage}</ReactMarkdown>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    <div className="w-1.5 h-1.5 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-1.5 h-1.5 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-1.5 h-1.5 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}

            {/* 로딩 중 표시 (스트리밍 전) */}
            {isLoading && !streamingMessage && (
              <div className="flex justify-start">
                <div className="max-w-[85%] bg-white text-neutral-900 border border-neutral-200 rounded-2xl px-4 py-2.5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary-600" />
                    <span className="text-sm text-neutral-600">응답 생성 중...</span>
                  </div>
                </div>
              </div>
            )}

            {/* 에러 상태 (원시 메시지 대신 스타일된 인라인 에러 말풍선) */}
            {errorText && (
              <div className="flex justify-start" role="alert">
                <div className="max-w-[85%] bg-red-50 text-red-800 border border-red-200 rounded-2xl px-4 py-2.5 shadow-sm">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-500" />
                    <p className="text-sm leading-relaxed">{errorText}</p>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="bg-white border-t border-neutral-200 p-3 flex-shrink-0">
            <div className="flex gap-2">
              <input
                type="text"
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="메시지를 입력하세요..."
                disabled={isLoading}
                className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none disabled:bg-neutral-100 disabled:cursor-not-allowed"
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !currentInput.trim()}
                className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-all disabled:bg-neutral-400 disabled:cursor-not-allowed flex items-center gap-1"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>처리중</span>
                  </>
                ) : (
                  '전송'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 백엔드 헬스 체크로 온라인/오프라인 상태를 표시 (마운트 시 1회 ping)
const OnlineStatus: React.FC = () => {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    healthCheck().then((ok) => {
      if (mounted) setOnline(ok);
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (online === null) {
    return <p className="text-xs text-neutral-400">● 연결 확인 중...</p>;
  }
  return online ? (
    <p className="text-xs text-green-600">● 온라인</p>
  ) : (
    <p className="text-xs text-neutral-400">● 오프라인</p>
  );
};

export default ChatbotPage;
