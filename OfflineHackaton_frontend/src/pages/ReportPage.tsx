import React from 'react';
import { BarChart3, RefreshCw, MapPin, Users, Calendar, Award, Target, Home, Lightbulb, ClipboardList, AlertCircle, Sparkles } from 'lucide-react';
import VerticalRegionCard from '@/components/VerticalRegionCard';
import RegionComparisonChart from '@/components/charts/RegionComparisonChart';
// 지역/메타/사유 데이터는 단일 출처(sampleReport)에서 가져옵니다.
// 실제 분석(analysis)이 있으면 그 값을 우선 사용하고, 없으면 정적 샘플로 폴백합니다.
// TODO: D-Day/체크리스트/연락처 등 하단 정적 섹션은 추후 백엔드 응답으로 교체
import { sampleRegions, reportMeta, aiReason } from '@/data/sampleReport';
import type { AnalysisResult, AnalysisRegion, Region } from '@/types';

interface ReportPageProps {
  onSelectRegion: (regionName: string) => void;
  onBackToChat: () => void;
  /** 백엔드 실시간 분석 결과. 없으면 정적 샘플로 폴백. */
  analysis?: AnalysisResult;
}

// 실시간 분석 지역 → 카드용 Region (metrics 는 0-100 점수)
function analysisToDisplayRegion(r: AnalysisRegion): Region {
  return {
    name: r.name,
    rank: r.rank,
    score: r.score,
    benefits: Array.isArray(r.reasons) ? r.reasons : [],
    housing: r.metrics?.housing ?? 0,
    job: r.metrics?.jobs ?? 0,
    education: r.metrics?.education ?? 0,
    culture: r.metrics?.culture ?? 0,
  };
}

// 정적 샘플 Region → 차트용 AnalysisRegion (샘플은 ~0-10 스케일이라 ×10 로 근사)
function sampleToAnalysisRegion(r: Region): AnalysisRegion {
  const scale = (v: number) => Math.min(100, Math.round(v * 10));
  return {
    name: r.name,
    rank: r.rank,
    score: Math.round(r.score),
    reasons: r.benefits,
    metrics: {
      housing: scale(r.housing),
      jobs: scale(r.job),
      education: scale(r.education),
      culture: scale(r.culture),
    },
  };
}

const ReportPage: React.FC<ReportPageProps> = ({ onSelectRegion, onBackToChat, analysis }) => {
  // 실시간 데이터 유효성 검사 — 형식이 어긋나면 샘플로 폴백해 절대 크래시하지 않는다.
  const isLive = !!(analysis && Array.isArray(analysis.regions) && analysis.regions.length > 0);

  // 카드/차트 모두 동일한 0-100 점수 스케일(AnalysisRegion)에서 파생 — 단위 불일치 방지
  const chartRegions: AnalysisRegion[] = isLive
    ? analysis!.regions
    : sampleRegions.map(sampleToAnalysisRegion);
  const regions: Region[] = chartRegions.map(analysisToDisplayRegion);

  const meta = { ...reportMeta, date: new Date().toLocaleDateString('ko-KR') };
  const personaText = isLive && analysis!.persona_summary ? analysis!.persona_summary : reportMeta.persona;
  const topPick = isLive && analysis!.top_pick ? analysis!.top_pick : sampleRegions[0].name;
  const rankingLine = regions.map((r) => `${r.rank}위. ${r.name}`).join(' | ');
  const reason = isLive && analysis!.regions[0]?.reasons?.length
    ? analysis!.regions[0].reasons.join(' ')
    : aiReason;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-primary-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* 리포트 헤더 */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary-100 rounded-full">
                <BarChart3 className="w-8 h-8 text-primary-600" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{meta.title}</h1>
                  {/* 데이터 출처 배지: 실시간 분석 vs 예시 데이터 */}
                  {isLive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                      실시간 분석
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                      예시 데이터
                    </span>
                  )}
                </div>
                <p className="text-gray-600">AI 기반 지역 선택 지원 리포트</p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-2 text-gray-500 mb-1 justify-end">
                <Calendar className="w-4 h-4" />
                <span className="text-sm">{meta.date}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-500 justify-end">
                <Users className="w-4 h-4" />
                <span className="text-sm">최종 추천: {topPick}</span>
              </div>
            </div>
          </div>

          {/* 페르소나 요약 (실시간이면 persona_summary, 아니면 정적 페르소나) */}
          <div className="mb-6 flex items-start gap-2 rounded-lg bg-primary-50 border border-primary-100 p-4">
            <Sparkles className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-primary-900 leading-relaxed">{personaText}</p>
          </div>

          {/* 기본 정보 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 mb-1">나이</p>
              <p className="font-semibold text-gray-900">{meta.age}세</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 mb-1">가족</p>
              <p className="font-semibold text-gray-900">{meta.family}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 mb-1">월소득</p>
              <p className="font-semibold text-gray-900">{meta.income}</p>
            </div>
          </div>
        </div>

        {/* TOP3 추천 지역 */}
        <div className="text-center mb-4">
          <div className="inline-block p-3 bg-primary-100 rounded-full mb-3">
            <MapPin className="w-8 h-8 text-primary-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">추천 지역 TOP 3</h2>
          <p className="text-gray-600">{rankingLine}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {regions.map((region) => (
            <VerticalRegionCard
              key={region.name}
              region={region}
              onSelect={onSelectRegion}
              showActions={true}
              size="large"
            />
          ))}
        </div>

        {/* 지역 비교 시각화 (실시간 분석 데이터 우선, 없으면 샘플) */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-primary-600" />
            <h3 className="text-xl font-bold text-gray-900">지역 비교 분석</h3>
          </div>
          <RegionComparisonChart regions={chartRegions} />
        </div>

        {/* AI 선정 이유 */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-5 h-5 text-amber-500" />
            <h3 className="text-xl font-bold text-gray-900">AI 선정 이유</h3>
          </div>
          <p className="text-gray-700 leading-relaxed">{reason}</p>
        </div>

        {/* 평가 항목 표 */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-5 h-5 text-primary-600" />
            <h3 className="text-xl font-bold text-gray-900">평가 항목 (6가지)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">항목</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">여수시 (1위)</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">순천시 (2위)</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">광양시 (3위)</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">근거/체크</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="px-4 py-2">교육/주거</td>
                  <td className="px-4 py-2 text-center">5개 (7.5점)</td>
                  <td className="px-4 py-2 text-center">5개 (7.5점)</td>
                  <td className="px-4 py-2 text-center">6개 (9.0점)</td>
                  <td className="px-4 py-2">학자금 대출이자, 다자녀 보금자리, 청년임대주택, 학생교육수당 등 <span className="text-green-600">✓</span></td>
                </tr>
                <tr>
                  <td className="px-4 py-2">생활/금융</td>
                  <td className="px-4 py-2 text-center">10개 (13.0점)</td>
                  <td className="px-4 py-2 text-center">7개 (9.1점)</td>
                  <td className="px-4 py-2 text-center">6개 (7.8점)</td>
                  <td className="px-4 py-2">출산지원금, 생활안정자금, 청년 디딤돌 통장, 출생수당 등 <span className="text-green-600">✓</span></td>
                </tr>
                <tr>
                  <td className="px-4 py-2">의료/복지</td>
                  <td className="px-4 py-2 text-center">3개 (3.6점)</td>
                  <td className="px-4 py-2 text-center">2개 (2.4점)</td>
                  <td className="px-4 py-2 text-center">0개 (0.0점)</td>
                  <td className="px-4 py-2">신혼부부 건강검진, 공공산후조리원, 난임 시술비 등 <span className="text-green-600">✓</span></td>
                </tr>
                <tr>
                  <td className="px-4 py-2">재직지원</td>
                  <td className="px-4 py-2 text-center">5개 (4.0점)</td>
                  <td className="px-4 py-2 text-center">3개 (2.4점)</td>
                  <td className="px-4 py-2 text-center">3개 (2.4점)</td>
                  <td className="px-4 py-2">고용유지지원금, 내일채움공제 등 <span className="text-green-600">✓</span></td>
                </tr>
                <tr>
                  <td className="px-4 py-2">취업지원</td>
                  <td className="px-4 py-2 text-center">15개 (7.5점)</td>
                  <td className="px-4 py-2 text-center">15개 (7.5점)</td>
                  <td className="px-4 py-2 text-center">15개 (7.5점)</td>
                  <td className="px-4 py-2">반도체 인력양성, 신재생에너지 패키지 등 (자녀 미래 대비) <span className="text-yellow-600">△</span></td>
                </tr>
                <tr>
                  <td className="px-4 py-2">창업지원</td>
                  <td className="px-4 py-2 text-center">2개 (0.8점)</td>
                  <td className="px-4 py-2 text-center">2개 (0.8점)</td>
                  <td className="px-4 py-2 text-center">2개 (0.8점)</td>
                  <td className="px-4 py-2">청년창업 후속지원, 스마트팜 창농 지원 등 <span className="text-yellow-600">△</span></td>
                </tr>
                <tr className="bg-gray-50">
                  <td className="px-4 py-2 font-semibold">총점</td>
                  <td className="px-4 py-2 text-center font-semibold">36.4</td>
                  <td className="px-4 py-2 text-center font-semibold">29.7</td>
                  <td className="px-4 py-2 text-center font-semibold">27.5</td>
                  <td className="px-4 py-2">가중 평가 점수</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 지역별 상세 */}
        <div className="space-y-8 mb-8">
          {/* 1위: 여수시 */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-5 h-5 text-yellow-500" />
              <h3 className="text-xl font-bold text-gray-900">🏆 1위. 여수시</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">교육/주거 지원 (5개)</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>대학생 학자금 대출이자 지원 (여수시, 학기별 신청, 연 100~300만원)</li>
                  <li>여수형 청년임대주택 (공공형 임대, 최대 20년)</li>
                  <li>신혼부부·다자녀가정 보금자리 (전남 전역, 최대 5,000만원)</li>
                  <li>전남학생교육수당 (전남 전역, 2월/7월)</li>
                  <li>반도체 인력양성 (전남 전역, 교육비 전액)</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">생활/금융 지원 (10개)</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>출산지원금 (여수시, 첫째 50만원/둘째 100만원/셋째 300만원)</li>
                  <li>근로자 생활안정자금 (최대 2,500만원 저금리 대출)</li>
                  <li>청년 희망 디딤돌 통장 (전남, 36개월 720만원)</li>
                  <li>청년 구직활동수당 (전남, 최대 300만원 + 60만원)</li>
                  <li>지역특화 청년 학자금 상환 지원 (전남, 90만원)</li>
                  <li>농어민 공익수당 (전남)</li>
                  <li>기타 생활/금융 지원 다수</li>
                </ul>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-6 mt-4">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">의료/복지 지원 (3개)</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>신혼부부 무료 건강검진 (전액 지원)</li>
                  <li>공공산후조리원 (추가 출산 시)</li>
                  <li>난임부부 시술비</li>
                </ul>
              </div>
              <div />
            </div>
          </div>

          {/* 2위: 순천시 */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-3">🥈 2위. 순천시</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">교육/주거 지원 (5개)</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>전남 전역 4개 + 순천시 고유 1개</li>
                  <li>신혼부부·다자녀 보금자리, 전남학생교육수당, 반도체 인력양성 등</li>
                </ul>
                <h4 className="font-semibold text-gray-900 mt-4 mb-2">생활/금융 지원 (7개)</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>전남 전역 6개 + 순천시 고유 1개</li>
                  <li>청년 디딤돌 통장, 학자금 상환 지원 등</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">의료/복지 지원 (2개)</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>순천시 고유 의료 지원 2개</li>
                  <li>소아응급체계, 의료 복지 등</li>
                </ul>
              </div>
            </div>
          </div>

          {/* 3위: 광양시 */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-3">🥉 3위. 광양시</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">교육/주거 지원 (6개)</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>전남 전역 4개 + 광양시 고유 2개</li>
                  <li>주거·교육 지원 중심</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">생활/금융 지원 (6개)</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>전남 전역 6개</li>
                  <li>청년 디딤돌 통장, 학자금 상환 지원 등</li>
                </ul>
                <p className="text-sm text-gray-600 mt-2">의료/복지 고유 정책: 없음</p>
              </div>
            </div>
          </div>
        </div>

        {/* 예상 총 지원액 시나리오 */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Home className="w-5 h-5 text-blue-600" />
            <h3 className="text-xl font-bold text-gray-900">💰 예상 총 지원액</h3>
          </div>
          <div className="grid md:grid-cols-3 gap-6 text-sm text-gray-700">
            <div>
              <p className="font-semibold text-gray-900 mb-2">최소 시나리오 (즉시 신청 가능)</p>
              <ul className="list-disc list-inside space-y-1">
                <li>신혼부부 무료 건강검진: 연 100~200만원 절감</li>
                <li>근로자 생활안정자금: 최대 2,500만원 대출</li>
                <li className="font-semibold">최소 혜택: 100~200만원 + 대출 2,500만원</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-gray-900 mb-2">중간 시나리오 (권장 지원)</p>
              <ul className="list-disc list-inside space-y-1">
                <li>신혼부부·다자녀 보금자리: 5,000만원</li>
                <li>신혼부부 무료 건강검진: 200만원 절감</li>
                <li>근로자 생활안정자금: 2,500만원 대출</li>
                <li>대학생 학자금 대출이자(자녀): 연 100~300만원 절감</li>
                <li className="font-semibold">중간 혜택: 5,300~5,500만원 + 대출 2,500만원</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-gray-900 mb-2">최대 시나리오 (모든 지원)</p>
              <ul className="list-disc list-inside space-y-1">
                <li>신혼부부·다자녀 보금자리: 5,000만원</li>
                <li>신혼부부 무료 건강검진: 200만원</li>
                <li>대학생 학자금 대출이자: 300만원</li>
                <li>청년 디딤돌 통장(자녀 2명): 1,440만원</li>
                <li>반도체 인력양성: 교육비 전액 무료</li>
                <li>공공산후조리원(추가 출산): 1,500~2,000만원</li>
                <li className="font-semibold">최대 혜택: 8,440~8,940만원</li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="w-5 h-5 text-gray-700" />
            <h3 className="text-xl font-bold text-gray-900">📅 D-Day 캘린더 (2025년 기준)</h3>
          </div>
          <ul className="list-disc list-inside text-gray-700 space-y-1 text-sm">
            <li>🔴 즉시: 신혼부부 무료 건강검진(상시), 근로자 생활안정자금(상시)</li>
            <li>🟡 1개월 내: 신혼부부·다자녀 보금자리 (2025.11.30까지 우선 신청)</li>
            <li>🟢 2월: 전남학생교육수당 1학기 (2025.02.01~02.28)</li>
            <li>🟢 4월: 청년 희망 디딤돌 통장 4월 모집 (2025.04.01~04.30)</li>
            <li>🟢 7월: 전남학생교육수당 2학기 / 디딤돌 7월 모집 (07.01~07.31)</li>
            <li>🔵 장기: 대학생 학자금 대출이자(자녀), 반도체 인력양성(고1)</li>
          </ul>

          <div className="mt-6 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-primary-600" />
            <h4 className="font-semibold text-gray-900">✅ To-Do 체크리스트 (신청 순서)</h4>
          </div>
          <div className="overflow-x-auto mt-2">
            <table className="min-w-full border divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">필요 서류명</th>
                  <th className="px-4 py-2 text-left">발급 수단</th>
                  <th className="px-4 py-2 text-left">영업시간</th>
                  <th className="px-4 py-2 text-left">기한</th>
                  <th className="px-4 py-2 text-left">관련 링크</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr><td className="px-4 py-2">주민등록등본</td><td className="px-4 py-2">정부24 온라인 / 주민센터</td><td className="px-4 py-2">24시간 / 09:00~18:00</td><td className="px-4 py-2">발급 후 3개월 유효</td><td className="px-4 py-2">https://www.gov.kr</td></tr>
                <tr><td className="px-4 py-2">소득증명원</td><td className="px-4 py-2">정부24 / 세무서</td><td className="px-4 py-2">24시간 / 09:00~17:30</td><td className="px-4 py-2">발급 후 3개월 유효</td><td className="px-4 py-2">https://www.gov.kr</td></tr>
                <tr><td className="px-4 py-2">가족관계증명서</td><td className="px-4 py-2">정부24 / 주민센터</td><td className="px-4 py-2">24시간 / 09:00~18:00</td><td className="px-4 py-2">발급 후 3개월 유효</td><td className="px-4 py-2">https://www.gov.kr</td></tr>
                <tr><td className="px-4 py-2">재산증명</td><td className="px-4 py-2">정부24 / 시청</td><td className="px-4 py-2">24시간 / 09:00~17:30</td><td className="px-4 py-2">발급 후 1개월 유효</td><td className="px-4 py-2">https://www.gov.kr</td></tr>
                <tr><td className="px-4 py-2">건강검진 예약</td><td className="px-4 py-2">보건소 방문 / 전화</td><td className="px-4 py-2">09:00~17:30</td><td className="px-4 py-2">즉시 신청</td><td className="px-4 py-2">여수보건소: 061-XXX-XXXX</td></tr>
                <tr><td className="px-4 py-2">자녀 학적증명서</td><td className="px-4 py-2">학교 발급</td><td className="px-4 py-2">09:00~16:00</td><td className="px-4 py-2">학기 중 발급</td><td className="px-4 py-2">해당 학교</td></tr>
                <tr><td className="px-4 py-2">출생증명서</td><td className="px-4 py-2">병원 / 주민센터</td><td className="px-4 py-2">출산 후</td><td className="px-4 py-2">출산 후 14일 이내</td><td className="px-4 py-2">해당 병원</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 연락처 & 주의사항 */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="grid md:grid-cols-2 gap-6 text-sm">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">📌 관련 기관 연락처</h3>
              <ul className="space-y-1 text-gray-700">
                <li>전라남도 인구청년정책관: 061-286-2832</li>
                <li>전라남도 일자리정책과: 061-286-2931</li>
                <li>전라남도일자리통합정보망: https://job.jeonnam.go.kr</li>
              </ul>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4 text-red-500" />
                <h3 className="text-lg font-bold text-gray-900">⚠️ 주의사항</h3>
              </div>
              <ul className="list-disc list-inside text-gray-700 space-y-1">
                <li>지역별 지원액/기한 상이 (공식 확인 필수)</li>
                <li>소득 기준 정확 계산 필요</li>
                <li>일부 사업 중복 지원 제한</li>
                <li>서류 유효기간 확인(소득증명 3개월 등)</li>
                <li>연간 변경 가능 (공식 홈페이지 확인)</li>
              </ul>
            </div>
          </div>
        </div>

        {/* 최종 권고사항 */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Award className="w-5 h-5 text-purple-600" />
            <h3 className="text-xl font-bold text-gray-900">🌟 최종 권고사항</h3>
          </div>
          <ul className="list-disc list-inside text-gray-700 space-y-1 text-sm">
            <li>여수시가 최적: 교육 5, 생활/금융 10, 의료/복지 3으로 실질 혜택 최다</li>
            <li>주거/생활: 보금자리 5,000만원 + 생활안정자금 2,500만원 대출 활용</li>
            <li>자녀 교육: 학자금 이자, 반도체 인력양성, 학생교육수당 순차 신청</li>
            <li>건강/복지: 무료 건강검진 즉시 신청, 산후조리원·난임 시술비는 상황별</li>
            <li>장기 플랜: 자녀 대학·취업 시 후속 지원(주거/학자금/취업) 준비</li>
          </ul>
          <p className="text-sm text-gray-500 mt-4">본 보고서는 2025-10-31 기준 전라남도일자리통합정보망 데이터를 기반으로 작성되었습니다. 정책은 변동될 수 있으므로 신청 전 공식 홈페이지를 확인하세요.</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <button
            onClick={onBackToChat}
            className="inline-flex items-center gap-2 text-primary-600 font-semibold hover:text-primary-700 transition-all"
          >
            <RefreshCw className="w-5 h-5" />
            추가 정보 입력하고 다시 분석받기
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportPage;

