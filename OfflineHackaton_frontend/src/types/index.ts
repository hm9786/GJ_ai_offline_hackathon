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

