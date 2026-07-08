/**
 * 샘플 리포트 데이터 (단일 출처 / single source of truth)
 *
 * MainPage 미리보기 · ReportPage · GuidePage 가 모두 이 모듈을 참조하여
 * 지역 데이터(여수/순천/광양)의 일관성을 유지합니다.
 *
 * TODO: 현재는 정적 샘플 데이터입니다. 추후 백엔드의
 *       GET /api/analyze (또는 POST /api/analyze) 응답으로 교체해야 합니다.
 */
import type { Region, Procedure } from '@/types';

// TOP3 추천 지역 (전라남도: 여수 / 순천 / 광양)
export const sampleRegions: Region[] = [
  { name: '여수시', rank: 1, score: 36.4, benefits: ['생활/금융 10개', '의료/복지 3개', '교육/주거 5개'], housing: 7.5, job: 7.5, education: 7.5, culture: 3.6 },
  { name: '순천시', rank: 2, score: 29.7, benefits: ['생활/금융 7개', '의료/복지 2개', '교육/주거 5개'], housing: 7.5, job: 6.0, education: 7.5, culture: 2.4 },
  { name: '광양시', rank: 3, score: 27.5, benefits: ['생활/금융 6개', '의료/복지 0개', '교육/주거 6개'], housing: 9.0, job: 5.0, education: 6.0, culture: 0.8 },
];

// MainPage 미리보기에 노출할 대표 지역 (1위 여수시)
export const previewRegion: Region = sampleRegions[0];

export interface ReportMeta {
  title: string;
  persona: string;
  age: number;
  family: string;
  income: string;
  needs: string[];
}

export const reportMeta: ReportMeta = {
  title: '맞춤 전남 지역 이주 지원 보고서',
  persona: '중년 부모 (자녀 2명)',
  age: 47,
  family: '배우자 + 자녀 2명 (초5 딸 11세, 고1 아들 16세)',
  income: '약 220만원 (기준중위소득 130%)',
  needs: ['자녀 교육비', '주거비', '생활비', '의료/복지 지원'],
};

export const aiReason =
  '여수시는 가족 구성(자녀 2명)에 최적화된 생활/금융 10개, 의료/복지 3개, 교육/주거 5개 지원으로 자녀 교육비·주거비 부담 경감 효과가 가장 큽니다. 특히 다자녀 가정 보금자리, 학자금 지원, 무료 건강검진 등 실질 혜택이 풍부합니다.';

/**
 * 선택한 지역(전남 시·군)에 맞춘 이주 절차 체크리스트.
 * 광주 관련 하드코딩을 제거하고 전남 이주 흐름에 맞게 구성했습니다.
 */
export function getGuideProcedures(region: string): Procedure[] {
  return [
    { title: '이주 신청서 제출', desc: `${region} 및 전라남도 홈페이지에서 온라인 신청`, status: 'pending' },
    { title: '서류 준비', desc: '주민등록등본, 소득증명원, 가족관계증명서', status: 'pending' },
    { title: '주거 지원 신청', desc: '신혼부부·다자녀 보금자리 / 청년임대주택 신청', status: 'pending' },
    { title: '일자리 매칭 등록', desc: '전라남도일자리통합정보망 등록 및 상담', status: 'pending' },
    { title: '자녀 교육/보육 등록', desc: '전남학생교육수당·학자금 지원 신청', status: 'pending' },
    { title: '최종 승인 대기', desc: '신청 후 2-3주 소요', status: 'pending' },
  ];
}

export const guideDocuments: string[] = [
  '주민등록등본',
  '소득증명원',
  '가족관계증명서',
  '재산증명',
  '통장사본',
  '신분증 사본',
];
