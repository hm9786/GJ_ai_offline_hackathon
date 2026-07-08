export interface UserData {
  // 신규 폼에서 사용하는 필드들 (모두 선택사항으로 처리)
  age?: number;
  gender?: string;
  employmentStatus?: string;
  maritalStatus?: string;
  hasChildren?: boolean;
  childrenCount?: number;
  childrenGrades?: string[];
  monthlyIncome?: string;
  currentResidence?: string;
  additionalInfo?: string;

  // 레거시/다른 페이지 호환을 위한 기존 필드 (옵션 처리)
  ageGroup?: string;
  familySize?: string;
  relocationType?: string;
  desiredBenefits?: string[];
}

export interface ChatMessage {
  role: string;
  content: string;
}

export interface Region {
  name: string;
  rank: number;
  score: number;
  benefits: string[];
  housing: number;
  job: number;
  education: number;
  culture: number;
}

export interface Procedure {
  title: string;
  desc: string;
  status: string;
}

/**
 * 백엔드 POST /api/analyze 응답의 `analysis` 객체 계약.
 * metrics/score 는 0-100 정수, regions 는 rank 1..3 · score 내림차순 TOP3.
 */
export interface AnalysisMetrics {
  housing: number;
  jobs: number;
  education: number;
  culture: number;
}

export interface AnalysisRegion {
  name: string;
  rank: number;
  score: number;
  reasons: string[];
  metrics: AnalysisMetrics;
}

export interface AnalysisResult {
  persona_summary: string;
  top_pick: string;
  generated_at: string;
  regions: AnalysisRegion[];
}

