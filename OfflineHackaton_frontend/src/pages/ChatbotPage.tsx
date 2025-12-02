import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Loader2 } from 'lucide-react';
import type { ChatMessage, UserData } from '@/types';
import { streamChatRequest } from '@/config/api';

interface ChatbotPageProps {
  chatMessages: ChatMessage[];
  setChatMessages: (messages: ChatMessage[]) => void;
  onAnalysisComplete: () => void;
  userData: UserData;
}

const ChatbotPage: React.FC<ChatbotPageProps> = ({ chatMessages, setChatMessages, onAnalysisComplete }) => {
  const [currentInput, setCurrentInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 메시지가 추가될 때마다 스크롤을 아래로
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, streamingMessage]);

  const handleSend = async () => {
    if (!currentInput.trim() || isLoading) return;
    
    const userMessage = currentInput;
    setCurrentInput('');
    setIsLoading(true);
    setStreamingMessage('');

    // 사용자 메시지 추가
    const updatedMessages = [
      ...chatMessages,
      { role: 'user', content: userMessage }
    ];
    setChatMessages(updatedMessages);

    try {
      let accumulatedMessage = '';

      // 스트리밍 API 호출 (헬퍼 함수 사용)
      await streamChatRequest(
        updatedMessages,
        {}, // 필요시 사용자 정보 추가
        // onChunk: 각 청크를 받을 때마다 호출
        (content: string) => {
          accumulatedMessage += content;
          setStreamingMessage(accumulatedMessage);
        },
        // onDone: 스트리밍 완료 시 호출
        () => {
          // 완성된 메시지를 채팅 히스토리에 추가
          setChatMessages([
            ...updatedMessages,
            { role: 'agent', content: accumulatedMessage }
          ]);
          setStreamingMessage('');
          setIsLoading(false);

          // 분석 완료 조건 체크 (5번의 대화 후)
          if (updatedMessages.length >= 5) {
            setTimeout(() => onAnalysisComplete(), 1500);
          }
        },
        // onError: 에러 발생 시 호출
        (error: Error) => {
          console.error('Streaming error:', error);
          setChatMessages([
            ...updatedMessages,
            { 
              role: 'agent', 
              content: '죄송합니다. 일시적인 오류가 발생했습니다. 다시 시도해주세요.\n\n오류: ' + error.message
            }
          ]);
          setStreamingMessage('');
          setIsLoading(false);
        }
      );

    } catch (error: unknown) {
      console.error('Error:', error);
      // 에러 메시지 표시
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
      setChatMessages([
        ...updatedMessages,
        { 
          role: 'agent', 
          content: `죄송합니다. 백엔드 서버와 연결할 수 없습니다. 서버가 실행 중인지 확인해주세요.\n\n오류: ${errorMessage}` 
        }
      ]);
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  const handleExitChat = () => {
    setShowExitConfirm(true);
  };

  const confirmExit = () => {
    onAnalysisComplete(); // ReportPage로 이동
  };

  const cancelExit = () => {
    setShowExitConfirm(false);
  };


  return (
    <div className="min-h-screen bg-white">
      {/* 종료 확인 모달 */}
      {showExitConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md mx-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">챗봇을 종료하시겠습니까?</h3>
            <p className="text-gray-600 mb-6">현재까지의 분석 결과를 바탕으로 리포트 페이지로 이동합니다.</p>
            <div className="flex gap-3">
              <button
                onClick={cancelExit}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all"
              >
                계속하기
              </button>
              <button
                onClick={confirmExit}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all"
              >
                종료하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 단독 챗봇 패널 */}
      <div className="h-screen flex">
        <div className="flex-1 flex flex-col bg-white shadow-none">
          <div className="bg-white rounded-t-2xl shadow-lg p-4 border-b relative">
            {/* 종료 버튼 */}
            <button
              onClick={handleExitChat}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all"
              aria-label="챗봇 종료"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 text-sm">AI 지역 상담 에이전트</h3>
                <p className="text-xs text-green-600">● 온라인</p>
              </div>
            </div>
          </div>

          <div className="flex-1 bg-white overflow-y-auto p-3 space-y-3">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-900'} rounded-2xl px-3 py-2 shadow-sm`}>
                  <p className="text-xs leading-relaxed whitespace-pre-line">{msg.content}</p>
                </div>
              </div>
            ))}
            
            {/* 스트리밍 메시지 표시 */}
            {streamingMessage && (
              <div className="flex justify-start">
                <div className="max-w-[85%] bg-gray-100 text-gray-900 rounded-2xl px-3 py-2 shadow-sm">
                  <p className="text-xs leading-relaxed whitespace-pre-line">{streamingMessage}</p>
                  <div className="flex items-center gap-1 mt-2">
                    <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}
            
            {/* 로딩 중 표시 (스트리밍 전) */}
            {isLoading && !streamingMessage && (
              <div className="flex justify-start">
                <div className="max-w-[85%] bg-gray-100 text-gray-900 rounded-2xl px-3 py-2 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />
                    <span className="text-xs text-gray-600">응답 생성 중...</span>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          <div className="bg-white border-t p-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="메시지를 입력하세요..."
                disabled={isLoading}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !currentInput.trim()}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-all disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-1"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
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

export default ChatbotPage;

