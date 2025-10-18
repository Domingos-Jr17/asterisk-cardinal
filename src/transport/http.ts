import { Request as ExpressRequest, Response as ExpressResponse } from 'express';
import { Engine } from '../core/Engine';
import { Request as UssdRequest, Reply } from '../core/types';
import { clientIP } from './util';

const aliases: Record<string, string[]> = {
  sessionId: ['sessionid', 'session_id', 'sid'],
  phoneNumber: ['msisdn', 'phone', 'from'],
  serviceCode: ['code', 'service', 'shortcode'],
  text: ['message', 'input'],
};

function pick(body: Record<string, any>, key: string): string {
  if (body[key]) {
    return String(body[key]);
  }
  const aliasList = aliases[key] || [];
  for (const alias of aliasList) {
    if (body[alias]) {
      return String(body[alias]);
    }
  }
  return '';
}

/**
 * Returns a generic HTTP handler that understands common USSD gateway key names and aliases.
 * It can handle both GET (query params) and POST (form-encoded or JSON) requests.
 */
export function httpHandler(eng: Engine) {
  return async (req: ExpressRequest, res: ExpressResponse) => {
    // Works for query params, form-encoded bodies, and JSON bodies
    const body = { ...req.query, ...req.body };

    const ussdReq: UssdRequest = {
      sessionId: pick(body, 'sessionId'),
      msisdn: pick(body, 'phoneNumber').trim(),  // Changed from phoneNumber to msisdn
      serviceCode: pick(body, 'serviceCode'),
      text: pick(body, 'text').trim(),
      meta: {
        vendor: 'http-generic',
        ip: clientIP(req),
      },
    };

    try {
      const reply: Reply = await eng.handle(ussdReq);
      const prefix = reply.continue ? 'CON ' : 'END ';  // Changed logic
      res.set('Content-Type', 'text/plain; charset=utf-8');
      res.status(200).send(prefix + reply.message);  // Changed from text to message
    } catch (error) {
      console.error('Error in httpHandler:', error);
      res.status(500).send('An error occurred.');
    }
  };
}
