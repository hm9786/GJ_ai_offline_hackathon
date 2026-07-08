/**
 * API 설정
 * 백엔드 서버 주소 및 엔드포인트 설정
 */
import type { UserData, AnalysisResult } from '@/types';

// 환경별 백엔드 URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// API 엔드포인트
export const API_ENDPOINTS = {
  health: `${API_BASE_URL}/api/health`,
  chat: `${API_BASE_URL}/api/chat`,
  chatStream: `${API_BASE_URL}/api/chat/stream`,
  analyze: `${API_BASE_URL}/api/analyze`,
} as const;

// API 설정
export const API_CONFIG = {
  baseURL: API_BASE_URL,
  timeout: 60000, // 60초 (AbortController 로 적용)
  analyzeTimeout: 30000, // 분석 요청 전용 타임아웃 (30초)
  headers: {
    'Content-Type': 'application/json',
  },
} as const;

/**
 * UserData → 백엔드 user_info(snake_case) 로 변환. 정의된 값만 포함.
 * 채팅 스트림과 개인화 분석 요청이 동일한 형태를 보내도록 단일 출처로 유지한다.
 */
export function toUserInfo(userData: UserData = {}): Record<string, unknown> {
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

/**
 * 개인화 분석 요청. POST {API}/api/analyze 로 { user_info, messages } 를 보내고
 * 응답의 `analysis` 객체를 반환한다. 30초 후 자동 취소.
 * non-2xx / 네트워크 / 타임아웃 / 응답 형식 오류는 모두 throw 한다.
 */
export async function analyzePersonalized(userData: UserData): Promise<AnalysisResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.analyzeTimeout);

  try {
    const response = await fetch(API_ENDPOINTS.analyze, {
      method: 'POST',
      headers: API_CONFIG.headers,
      body: JSON.stringify({ user_info: toUserInfo(userData), messages: [] }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const json = (await response.json()) as { analysis?: AnalysisResult };
    if (!json.analysis || !Array.isArray(json.analysis.regions)) {
      throw new Error('분석 응답 형식이 올바르지 않습니다.');
    }
    return json.analysis;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('분석 요청 시간이 초과되었습니다. 다시 시도해주세요.');
    }
    throw error instanceof Error ? error : new Error('알 수 없는 오류가 발생했습니다.');
  } finally {
    clearTimeout(timeoutId);
  }
}

// 스트리밍 요청 헬퍼 함수
export async function streamChatRequest(
  messages: Array<{ role: string; content: string }>,
  userInfo: Record<string, unknown> = {},
  onChunk: (content: string) => void,
  onDone: () => void,
  onError: (error: Error) => void
): Promise<void> {
  // 60초 후 자동 취소 (죽은 config 였던 timeout 값을 실제로 사용)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout);

  try {
    const response = await fetch(API_ENDPOINTS.chatStream, {
      method: 'POST',
      headers: API_CONFIG.headers,
      body: JSON.stringify({ messages, user_info: userInfo }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('Response body is null');
    }

    // 청크 경계에서 잘린 라인을 이어붙이기 위한 버퍼
    let buffer = '';
    let finished = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      // 마지막 조각은 아직 완성되지 않았을 수 있으므로 버퍼에 남겨둔다
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trimEnd();
        if (!line.startsWith('data:')) continue;

        const payload = line.slice(line.indexOf(':') + 1).trim();
        if (!payload || payload === '[DONE]') {
          if (payload === '[DONE]') {
            finished = true;
            onDone();
            return;
          }
          continue;
        }

        let data: { content?: string; done?: boolean; error?: string };
        try {
          data = JSON.parse(payload);
        } catch {
          // 개별 라인 파싱 실패는 스트림 전체를 중단시키지 않는다 — 건너뛴다
          continue;
        }

        // 실제 에러 페이로드일 때만 onError 호출
        if (data.error) {
          onError(new Error(data.error));
          return;
        }

        if (data.content) {
          onChunk(data.content);
        }

        if (data.done) {
          finished = true;
          onDone();
          return;
        }
      }
    }

    // 스트림이 done 신호 없이 정상 종료된 경우에도 완료 처리
    if (!finished) {
      onDone();
    }
  } catch (error) {
    const err =
      error instanceof DOMException && error.name === 'AbortError'
        ? new Error('요청 시간이 초과되었습니다. 다시 시도해주세요.')
        : error instanceof Error
          ? error
          : new Error('알 수 없는 오류가 발생했습니다.');
    onError(err);
  } finally {
    clearTimeout(timeoutId);
  }
}

// 헬스 체크 함수 (온라인 상태 표시에 사용)
export async function healthCheck(): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(API_ENDPOINTS.health, { signal: controller.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}
