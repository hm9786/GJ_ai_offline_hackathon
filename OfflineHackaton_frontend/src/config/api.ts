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
  timeout: 60000, // 60초 (AbortController 로 적용)
  headers: {
    'Content-Type': 'application/json',
  },
} as const;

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
