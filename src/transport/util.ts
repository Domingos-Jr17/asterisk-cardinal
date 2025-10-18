import { Request } from 'express';

export function asString(v: any): string {
  if (v === null || v === undefined) {
    return '';
  }
  if (typeof v === 'string') {
    return v;
  }
  return String(v);
}

export function clientIP(req: Request): string {
  // req.ip is the best-effort client IP provided by Express.
  // It respects the 'trust proxy' setting.
  return req.ip || 'unknown';
}
