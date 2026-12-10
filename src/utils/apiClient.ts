/**
 * Robust fetch wrapper with 20-second timeout, status checking,
 * and user-friendly error messages.
 */
export class ApiTimeoutError extends Error {
  constructor(message = 'Taking too long — please try again') {
    super(message);
    this.name = 'ApiTimeoutError';
  }
}

export class RateLimitError extends Error {
  constructor(message = 'Rate limit exceeded: Maximum 10 AI requests per 10 minutes or 60 per day. Please try again later.') {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class TurnstileRequiredError extends Error {
  public readonly siteKey?: string;
  constructor(message = 'Please complete the human verification challenge to continue.', siteKey?: string) {
    super(message);
    this.name = 'TurnstileRequiredError';
    this.siteKey = siteKey;
  }
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 55000
): Promise<any> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      credentials: 'same-origin',
      signal: controller.signal,
    });

    if (response.status === 429) {
      const data = await response.json().catch(() => ({}));
      throw new RateLimitError(
        data.error ||
          'Rate limit exceeded: Maximum 10 AI requests per 10 minutes or 60 per day. Please try again later.'
      );
    }

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      if (data?.turnstileRequired) {
        throw new TurnstileRequiredError(data.error, data.siteKey);
      }
      throw new Error(data.error || `Server responded with status ${response.status}`);
    }

    return await response.json();
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new ApiTimeoutError('Taking too long — please try again');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface SseStreamOptions {
  onStatus?: (message: string) => void;
  onChunk?: (delta: string, partialText?: string) => void;
  turnstileToken?: string;
}

export async function streamSsePost<T = any>(
  url: string,
  body: Record<string, unknown>,
  options: SseStreamOptions = {},
  timeoutMs = 55000
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const payloadBody = {
    ...body,
    stream: true,
    ...(options.turnstileToken ? { turnstileToken: options.turnstileToken } : {}),
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
      },
      body: JSON.stringify(payloadBody),
      credentials: 'same-origin',
      signal: controller.signal,
    });

    if (response.status === 429) {
      const data = await response.json().catch(() => ({}));
      throw new RateLimitError(
        data.error ||
          'Rate limit exceeded: Maximum 10 AI requests per 10 minutes or 60 per day. Please try again later.'
      );
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();

    if (!response.ok && !contentType.includes('text/event-stream')) {
      const data = await response.json().catch(() => ({}));
      if (data?.turnstileRequired) {
        throw new TurnstileRequiredError(data.error, data.siteKey);
      }
      const err: any = new Error(data.error || `Server responded with status ${response.status}`);
      if (data?.paidKeyRequired) err.paidKeyRequired = true;
      throw err;
    }

    if (!contentType.includes('text/event-stream') || !response.body) {
      return (await response.json()) as T;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalPayload: T | undefined;

    const processEventBlock = (block: string) => {
      const lines = block.split('\n');
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const rawJson = line.slice(5).trim();
        if (!rawJson) continue;
        let evt: any;
        try {
          evt = JSON.parse(rawJson);
        } catch {
          continue;
        }
        if (evt.type === 'status') {
          options.onStatus?.(evt.message || '');
        } else if (evt.type === 'chunk') {
          options.onChunk?.(evt.delta || '', evt.partialText);
        } else if (evt.type === 'done') {
          finalPayload = evt.payload as T;
        } else if (evt.type === 'error') {
          if (evt.status === 429) {
            throw new RateLimitError(evt.error);
          }
          if (evt.turnstileRequired) {
            throw new TurnstileRequiredError(evt.error, evt.siteKey);
          }
          const err: any = new Error(evt.error || `Server responded with status ${evt.status || 500}`);
          if (evt.paidKeyRequired) err.paidKeyRequired = true;
          throw err;
        }
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let boundary = buffer.indexOf('\n\n');
      while (boundary !== -1) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        processEventBlock(block);
        boundary = buffer.indexOf('\n\n');
      }
    }
    if (buffer.trim()) {
      processEventBlock(buffer);
    }

    if (finalPayload === undefined) {
      throw new Error('Stream ended unexpectedly before receiving result.');
    }
    return finalPayload;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new ApiTimeoutError('Taking too long — please try again');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

