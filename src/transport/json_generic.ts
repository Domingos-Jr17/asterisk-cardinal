import { Request as ExpressRequest, Response as ExpressResponse } from 'express';
import { Engine } from '../core/Engine';
import { Request as UssdRequest, Reply } from '../core/types';
import { asString, clientIP } from './util';

export interface JsonMap {
  inSessionId?: string;
  inMsisdn?: string;
  inServiceCode?: string;
  inText?: string;
  outTextKey?: string;
  outContinueKey?: string;
  outWrapper?: Record<string, any>;
}

/**
 * A generic JSON handler that can be configured to map arbitrary JSON payloads.
 * @param eng The USSD engine instance.
 * @param map The mapping configuration for incoming and outgoing fields.
 */
export function jsonGenericHandler(eng: Engine, map: JsonMap) {
  // Set default keys if not provided
  const inSessionId = map.inSessionId || 'sessionId';
  const inMsisdn = map.inMsisdn || 'phoneNumber';
  const inServiceCode = map.inServiceCode || 'serviceCode';
  const inText = map.inText || 'text';
  const outTextKey = map.outTextKey || 'text';
  const outContinueKey = map.outContinueKey || 'isLast';

  return async (req: ExpressRequest, res: ExpressResponse) => {
    const body = req.body;

    const ussdReq: UssdRequest = {
      sessionId: asString(body[inSessionId]),
      msisdn: asString(body[inMsisdn]).trim(),  // Changed from phoneNumber to msisdn
      serviceCode: asString(body[inServiceCode]),
      text: asString(body[inText]).trim(),
      meta: {
        vendor: 'json-generic',
        ip: clientIP(req),
      },
    };

    try {
      const reply: Reply = await eng.handle(ussdReq);

      const out: Record<string, any> = { ...map.outWrapper };
      out[outTextKey] = reply.message;  // Changed from text to message
      out[outContinueKey] = reply.continue; // Changed to match original Go logic properly

      res.set('Content-Type', 'application/json; charset=utf-8');
      res.status(200).json(out);
    } catch (error) {
      console.error('Error in jsonGenericHandler:', error);
      res.status(500).json({ error: 'An error occurred.' });
    }
  };
}
