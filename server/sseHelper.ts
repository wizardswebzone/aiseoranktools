import type express from 'express';

export type SseEventPayload =
  | { type: 'status'; message: string }
  | { type: 'chunk'; delta: string; partialText?: string }
  | { type: 'done'; payload: unknown }
  | {
      type: 'error';
      status: number;
      error: string;
      turnstileRequired?: boolean;
      siteKey?: string;
      paidKeyRequired?: boolean;
    };

export function isSseRequest(req: express.Request): boolean {
  const accept = String(req.headers.accept || '').toLowerCase();
  if (accept.includes('text/event-stream')) return true;
  if (req.query?.stream === '1') return true;
  if ((req.body as Record<string, unknown> | undefined)?.stream === true) return true;
  return false;
}

export function initSseResponse(res: express.Response): void {
  if (res.headersSent) return;
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  (res as express.Response & { flushHeaders?: () => void }).flushHeaders?.();
}

export function writeSseEvent(res: express.Response, event: SseEventPayload): void {
  if (res.writableEnded || res.destroyed) return;
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

export function sendSseDone(res: express.Response, payload: unknown): void {
  initSseResponse(res);
  writeSseEvent(res, { type: 'done', payload });
  if (!res.writableEnded) {
    res.end();
  }
}

export function sendSseError(
  res: express.Response,
  status: number,
  error: string,
  extra?: { turnstileRequired?: boolean; siteKey?: string; paidKeyRequired?: boolean }
): void {
  initSseResponse(res);
  writeSseEvent(res, {
    type: 'error',
    status,
    error,
    ...(extra?.turnstileRequired ? { turnstileRequired: true, siteKey: extra.siteKey } : {}),
    ...(extra?.paidKeyRequired ? { paidKeyRequired: true } : {}),
  });
  if (!res.writableEnded) {
    res.end();
  }
}
