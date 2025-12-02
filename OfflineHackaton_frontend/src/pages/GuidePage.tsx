import React from 'react';
import { FileText, CheckCircle, ChevronRight } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { Procedure } from '@/types';

interface GuidePageProps {
  selectedRegion: string;
  onBackToHome: () => void;
}

const GuidePage: React.FC<GuidePageProps> = ({ selectedRegion, onBackToHome }) => {
  const procedures: Procedure[] = [
    { title: '이주 신청서 제출', desc: '광주시청 홈페이지에서 온라인 신청', status: 'pending' },
    { title: '서류 준비', desc: '주민등록등본, 재직증명서, 가족관계증명서', status: 'pending' },
    { title: '주거 지원 신청', desc: '청년 주거 지원금 신청 (월 30만원)', status: 'pending' },
    { title: '일자리 매칭 등록', desc: '광주 일자리 센터 방문 및 상담', status: 'pending' },
    { title: '자녀 보육 시설 등록', desc: '어린이집/유치원 대기 신청', status: 'pending' },
    { title: '최종 승인 대기', desc: '신청 후 2-3주 소요', status: 'pending' }
  ];

  const documents = ['주민등록등본', '재직증명서', '가족관계증명서', '소득증명원', '통장사본', '신분증 사본'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-block p-3 bg-green-100 rounded-full mb-4">
            <FileText className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-4xl font-bold text-gray-900 mb-2">{selectedRegion} 이주 가이드</h2>
          <p className="text-gray-600">단계별로 따라하면 모든 절차가 완료됩니다</p>
        </div>

        <Alert className="mb-8 border-green-200 bg-green-50">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <AlertDescription className="text-green-800">
            축하합니다! {selectedRegion} 이주를 결정하셨습니다. 아래 절차를 순서대로 진행해주세요.
          </AlertDescription>
        </Alert>

        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">이주 절차 체크리스트</h3>
          <div className="space-y-4">
            {procedures.map((proc, idx) => (
              <div key={idx} className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all cursor-pointer">
                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-indigo-600 font-semibold">{idx + 1}</span>
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 mb-1">{proc.title}</h4>
                  <p className="text-sm text-gray-600">{proc.desc}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 mt-2" />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">필요 서류 목록</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {documents.map((doc, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-indigo-50 rounded-lg">
                <FileText className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                <span className="text-gray-900">{doc}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={onBackToHome}
            className="bg-indigo-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-indigo-700 transition-all shadow-lg"
          >
            처음으로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuidePage;

