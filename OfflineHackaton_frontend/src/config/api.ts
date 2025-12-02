/**
 * API 설정
 * 백엔드 서버 주소 및 엔드포인트 설정
 */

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
  timeout: 60000, // 60초
  headers: {
    'Content-Type': 'application/json',
  },
} as const;

// 스트리밍 요청 헬퍼 함수
export async function streamChatRequest(
  messages: Array<{ role: string; content: string }>,
  userInfo: Record<string, any> = {},
  onChunk: (content: string) => void,
  onDone: () => void,
  onError: (error: Error) => void
): Promise<void> {
  try {
    const response = await fetch(API_ENDPOINTS.chatStream, {
      method: 'POST',
      headers: API_CONFIG.headers,
      body: JSON.stringify({ messages, user_info: userInfo }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('Response body is null');
    }

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));

            if (data.error) {
              throw new Error(data.error);
            }

            if (data.content) {
              onChunk(data.content);
            }

            if (data.done) {
              onDone();
              return;
            }
          } catch (e) {
            if (e instanceof Error) {
              onError(e);
              return;
            }
          }
        }
      }
    }
  } catch (error) {
    if (error instanceof Error) {
      onError(error);
    }
  }
}

// 일반 챗봇 요청 헬퍼 함수
export async function chatRequest(
  messages: Array<{ role: string; content: string }>,
  userInfo: Record<string, any> = {}
): Promise<{ response: string; timestamp: string }> {
  const response = await fetch(API_ENDPOINTS.chat, {
    method: 'POST',
    headers: API_CONFIG.headers,
    body: JSON.stringify({ messages, user_info: userInfo }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// 지역 분석 요청 헬퍼 함수
export async function analyzeRequest(
  messages: Array<{ role: string; content: string }>,
  userInfo: Record<string, any> = {}
): Promise<any> {
  const response = await fetch(API_ENDPOINTS.analyze, {
    method: 'POST',
    headers: API_CONFIG.headers,
    body: JSON.stringify({ messages, user_info: userInfo }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// 헬스 체크 함수
export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetch(API_ENDPOINTS.health);
    return response.ok;
  } catch {
    return false;
  }
}

