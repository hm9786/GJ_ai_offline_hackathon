import React, { useState, useEffect, useRef } from 'react';
import { Brain, Search, BarChart3, MapPin, CheckCircle, Loader2 } from 'lucide-react';

interface LoadingAnalysisProps {
  onComplete: () => void;
  /** 실제 분석 fetch. resolve/reject 되면(그리고 minDuration 경과 후) 완료 처리한다. */
  waitFor?: Promise<unknown>;
  /** 화면이 깜빡이지 않도록 보장하는 최소 노출 시간(밀리초). */
  minDuration?: number;
}

const steps = [
  { icon: Search, text: '사용자 정보 분석 중...' },
  { icon: Brain, text: 'AI 모델 데이터 처리 중...' },
  { icon: BarChart3, text: '지역별 매칭 점수 계산 중...' },
  { icon: MapPin, text: '최적 지역 추천 생성 중...' },
  { icon: CheckCircle, text: '맞춤 보고서 완성!' },
];

const LoadingAnalysis: React.FC<LoadingAnalysisProps> = ({ onComplete, waitFor, minDuration = 1200 }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  // 최신 onComplete 를 참조로 고정 — 부모의 인라인 핸들러가 매 렌더마다
  // 새로 생성되더라도 대기 로직이 재시작되지 않도록 한다.
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // 단계 표시는 완료 전까지 순차적으로 진행(마지막 단계는 완료 시 도달)
  useEffect(() => {
    if (done) {
      setCurrentStep(steps.length - 1);
      return;
    }
    const id = setInterval(() => {
      setCurrentStep(prev => (prev < steps.length - 2 ? prev + 1 : prev));
    }, 1200);
    return () => clearInterval(id);
  }, [done]);

  // 진행률: 완료 전에는 90% 까지 서서히 차오르고, 완료되면 100% 로 점프
  useEffect(() => {
    const id = setInterval(() => {
      setProgress(prev => {
        if (done) return 100;
        if (prev >= 90) return 90;
        return prev + Math.max(0.8, (90 - prev) * 0.06);
      });
    }, 100);
    return () => clearInterval(id);
  }, [done]);

  // 최소 노출 시간과 실제 fetch 를 모두 기다린 뒤 완료 처리
  useEffect(() => {
    let cancelled = false;
    const minTimer = new Promise<void>(resolve => setTimeout(resolve, minDuration));
    // 성공/실패 여부와 무관하게 대기만 한다(실패 시 fallback 으로 진행).
    const fetchSettled = waitFor ? waitFor.then(() => undefined, () => undefined) : Promise.resolve();

    Promise.all([minTimer, fetchSettled]).then(() => {
      if (cancelled) return;
      setDone(true);
      // 100% 상태를 잠깐 보여준 뒤 다음 화면으로 전환
      setTimeout(() => {
        if (!cancelled) onCompleteRef.current();
      }, 450);
    });

    return () => {
      cancelled = true;
    };
  }, [waitFor, minDuration]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 text-center">
        {/* 메인 로딩 아이콘 */}
        <div className="relative mb-8">
          <div className="w-24 h-24 mx-auto bg-primary-100 rounded-full flex items-center justify-center mb-4">
            <Brain className="w-12 h-12 text-primary-600 animate-pulse" />
          </div>
          <div className="absolute inset-0 w-24 h-24 mx-auto">
            <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="45"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                className="text-gray-200"
              />
              <circle
                cx="50"
                cy="50"
                r="45"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                className="text-primary-600 transition-all duration-300 ease-out"
                style={{
                  strokeDasharray: `${2 * Math.PI * 45}`,
                  strokeDashoffset: `${2 * Math.PI * 45 * (1 - progress / 100)}`
                }}
              />
            </svg>
          </div>
        </div>

        {/* 제목 */}
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          AI 분석 진행 중
        </h2>
        <p className="text-gray-600 mb-8">
          입력하신 정보를 바탕으로 최적의 지역을 찾고 있습니다
        </p>

        {/* 진행률 */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-600">분석 진행률</span>
            <span className="text-sm font-semibold text-primary-600">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-primary-600 h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* 현재 단계 */}
        <div className="space-y-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;
            
            return (
              <div 
                key={index}
                className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-500 ${
                  isActive 
                    ? 'bg-primary-50 border border-primary-200' 
                    : isCompleted 
                      ? 'bg-green-50 border border-green-200'
                      : 'bg-gray-50 border border-gray-200'
                }`}
              >
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  isActive 
                    ? 'bg-primary-600 text-white' 
                    : isCompleted 
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-300 text-gray-600'
                }`}>
                  {isActive ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isCompleted ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>
                <span className={`text-sm font-medium ${
                  isActive 
                    ? 'text-primary-700' 
                    : isCompleted 
                      ? 'text-green-700'
                      : 'text-gray-500'
                }`}>
                  {step.text}
                </span>
              </div>
            );
          })}
        </div>

        {/* 추가 정보 */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-xs text-blue-700">
            💡 AI가 전라남도 지역별 정책 데이터를 분석하여<br />
            귀하의 상황에 가장 적합한 지역을 추천해드립니다
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoadingAnalysis;


