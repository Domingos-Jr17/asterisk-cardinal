import { Middleware } from '../router/types';
import { Reply, END } from '../core/types';
import { Context } from '../router/Context';
import * as crypto from 'crypto';

/**
 * Logs basic audit information for each request.
 * @param tag A tag to identify the audit log entries.
 */
export function Audit(tag: string): Middleware {
  return (next) => (c: Context) => {
    console.log(
      `AUDIT tag=${tag} sid=${c.session.id} msisdn=${c.req.msisdn} path=${c.path} input='${c.inValue}'`
    );
    return next(c);
  };
}

/**
 * Recovers from panics (exceptions) in downstream handlers and returns a safe END reply.
 */
export function Recover(): Middleware {
  return (next) => async (c: Context) => {
    try {
      return await Promise.resolve(next(c));
    } catch (e) {
      console.error('Recovered from panic:', e);
      return END('Service unavailable.');
    }
  };
}

/**
 * Provides structured logging for each request.
 */
export function Logging(): Middleware {
  return (next) => async (c: Context) => {
    const start = Date.now();
    const reply = await Promise.resolve(next(c));
    const latency = Date.now() - start;
    console.log(
      `sid=${c.session.id} msisdn=${c.req.msisdn} path=${c.path} in='${c.inValue}' continue=${reply.continue} latency_ms=${latency}`
    );
    return reply;
  };
}

/**
 * Provides HMAC signature validation for requests.
 * Assumes the signature is in `req.meta.sig`.
 * @param secret The HMAC secret key.
 */
export function HMAC(secret: string): Middleware {
  return (next) => (c: Context) => {
    const sig = c.req.meta?.sig;
    if (!sig) {
      return END('Unauthorized.');
    }
    const mac = crypto.createHmac('sha256', secret);
    mac.update(c.session.id + c.req.msisdn + c.req.text);
    const want = mac.digest('hex');
    if (sig !== want) {
      return END('Unauthorized.');
    }
    return next(c);
  };
}

interface RateLimitEntry {
  count: number;
  reset: number;
}

/**
 * Provides simple token-bucket rate limiting per MSISDN.
 * @param limit The number of requests allowed per window.
 * @param window The time window in seconds.
 */
export function RateLimitPerMSISDN(limit: number, window: number): Middleware {
  const bucket = new Map<string, RateLimitEntry>();
  const windowMs = window * 1000;

  return (next) => (c: Context) => {
    const now = Date.now();
    const key = c.req.msisdn;

    let entry = bucket.get(key);

    if (!entry || now > entry.reset) {
      bucket.set(key, { count: 1, reset: now + windowMs });
      return next(c);
    }

    if (entry.count < limit) {
      entry.count++;
      return next(c);
    }

    return END('Busy. Please try again.');
  };
}
