import React from 'react';
import { FileText, CheckCircle, ChevronRight } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
// 절차/서류 데이터는 단일 출처(sampleReport)에서 가져와 지역 데이터 일관성을 유지합니다.
// TODO: 정적 데이터를 백엔드 응답으로 교체
import { getGuideProcedures, guideDocuments } from '@/data/sampleReport';

interface GuidePageProps {
  selectedRegion: string;
  onBackToHome: () => void;
}

const GuidePage: React.FC<GuidePageProps> = ({ selectedRegion, onBackToHome }) => {
  const procedures = getGuideProcedures(selectedRegion);
  const documents = guideDocuments;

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
                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-primary-600 font-semibold">{idx + 1}</span>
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
              <div key={idx} className="flex items-center gap-3 p-3 bg-primary-50 rounded-lg">
                <FileText className="w-5 h-5 text-primary-600 flex-shrink-0" />
                <span className="text-gray-900">{doc}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={onBackToHome}
            className="bg-primary-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-primary-700 transition-all shadow-lg"
          >
            처음으로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuidePage;

