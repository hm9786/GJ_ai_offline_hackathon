import React from 'react';
import { MessageCircle, CheckCircle, ArrowRight, Sparkles, BarChart3 } from 'lucide-react';
import { previewRegion } from '@/data/sampleReport';

interface MainPageProps {
  onStartConsultation: () => void;
}

const MainPage: React.FC<MainPageProps> = ({ onStartConsultation }) => {
  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-4xl w-full text-center space-y-8">
          <h1 className="text-6xl md:text-7xl font-bold text-gray-900 leading-tight">
            당신의 새로운 시작을 위한
            <span className="block text-primary-600 mt-2">AI 지역 이주 가이드</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            지역마다 다른 혜택과 지원 정책, 이제 AI 에이전트가 당신의 조건에  맞춰 최적의 지역을 찾아드립니다
          </p>
        </div>
      </section>

      {/* Features Section */}
      <section className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <div className="max-w-6xl w-full">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">우리의 기능</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all">
              <MessageCircle className="w-12 h-12 text-primary-600 mb-6" />
              <h3 className="text-2xl font-semibold text-gray-900 mb-4">맞춤형 대화</h3>
              <p className="text-gray-600 leading-relaxed">AI 에이전트가 당신의 상황과 필요를 깊이 이해하고, 개인화된 질문으로 최적의 정보를 수집합니다</p>
            </div>
            
            <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all">
              <BarChart3 className="w-12 h-12 text-primary-600 mb-6" />
              <h3 className="text-2xl font-semibold text-gray-900 mb-4">데이터 기반 분석</h3>
              <p className="text-gray-600 leading-relaxed">전국 지역의 혜택과 정책을 실시간으로 분석하여 객관적이고 정확한 비교 정보를 제공합니다</p>
            </div>
            
            <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all">
              <CheckCircle className="w-12 h-12 text-primary-600 mb-6" />
              <h3 className="text-2xl font-semibold text-gray-900 mb-4">실행 가능한 가이드</h3>
              <p className="text-gray-600 leading-relaxed">지역 선택부터 이주 완료까지, 모든 절차와 필요 서류를 단계별로 안내해드립니다</p>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Section */}
      <section className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-6xl w-full space-y-24">
          <h2 className="text-4xl font-bold text-gray-900 text-center">서비스 미리보기</h2>
          
          {/* Chatbot Preview */}
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h3 className="text-3xl font-bold text-gray-900 mb-4">AI 에이전트와의 대화</h3>
              <p className="text-lg text-gray-600 mb-6">자연스러운 대화를 통해 당신의 상황을 파악하고, 필요한 정보를 수집합니다</p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-700">개인 맞춤형 질문</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-700">실시간 피드백</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-700">편안한 대화 경험</span>
                </li>
              </ul>
            </div>
            <div className="bg-gray-50 rounded-2xl p-6 shadow-xl">
              <div className="bg-white rounded-xl p-4 mb-4 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-purple-500 rounded-full flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">AI 상담 에이전트</p>
                    <p className="text-xs text-green-600">● 온라인</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="bg-gray-100 rounded-xl px-4 py-3">
                    <p className="text-sm text-gray-900">안녕하세요! 이주를 고려하시는 가장 큰 이유는 무엇인가요?</p>
                  </div>
                  <div className="bg-primary-600 rounded-xl px-4 py-3 ml-8">
                    <p className="text-sm text-white">경력 발전과 주거비 절감을 원합니다</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Report Preview */}
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1 bg-gray-50 rounded-2xl p-6 shadow-xl">
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-white font-bold text-xl">1</div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">{previewRegion.name}</h4>
                    <p className="text-primary-600 font-semibold">매칭 점수: {previewRegion.score}점</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-primary-50 rounded-lg p-3 text-center">
                    <p className="text-xs text-gray-600">교육/주거</p>
                    <p className="text-lg font-bold text-primary-600">{previewRegion.education}점</p>
                  </div>
                  <div className="bg-primary-50 rounded-lg p-3 text-center">
                    <p className="text-xs text-gray-600">일자리</p>
                    <p className="text-lg font-bold text-primary-600">{previewRegion.job}점</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {previewRegion.benefits.slice(0, 2).map((benefit) => (
                    <div key={benefit} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <p className="text-sm text-gray-700">{benefit}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="order-1 md:order-2">
              <h3 className="text-3xl font-bold text-gray-900 mb-4">맞춤 분석 리포트</h3>
              <p className="text-lg text-gray-600 mb-6">AI가 분석한 당신에게 가장 적합한 지역들을 상세한 데이터와 함께 제공합니다</p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-700">TOP 3 지역 순위</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-700">지역별 혜택 비교</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-700">객관적 데이터 분석</span>
                </li>
              </ul>
            </div>
          </div>

          {/* CTA Section */}
          <div className="text-center py-16">
            <button
              onClick={onStartConsultation}
              className="bg-primary-600 text-white px-12 py-5 rounded-full text-xl font-semibold hover:bg-primary-700 transition-all shadow-xl hover:shadow-2xl inline-flex items-center gap-3 group"
            >
              AI 에이전트와 상담 시작하기
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default MainPage;

