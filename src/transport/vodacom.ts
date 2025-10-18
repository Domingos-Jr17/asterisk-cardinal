import { Request as ExpressRequest, Response as ExpressResponse } from 'express';
import { Engine } from '../core/Engine';
import { Request as UssdRequest, Reply } from '../core/types';
import { asString, clientIP } from './util';

export interface VodacomConfig {
  fieldSessionId: string;
  fieldMsisdn: string;
  fieldText: string;
  respTypeKey: string;
  respTextKey: string;
  respTypeValue: string;
}

export type VodacomOption = (config: VodacomConfig) => void;

export function vodaFields(
  sessionId = '',
  msisdn = '',
  text = ''
): VodacomOption {
  return (config) => {
    if (sessionId) config.fieldSessionId = sessionId;
    if (msisdn) config.fieldMsisdn = msisdn;
    if (text) config.fieldText = text;
  };
}

export function vodaRespKeys(
  typeKey = '',
  textKey = '',
  typeVal = ''
): VodacomOption {
  return (config) => {
    if (typeKey) config.respTypeKey = typeKey;
    if (textKey) config.respTextKey = textKey;
    if (typeVal) config.respTypeValue = typeVal;
  };
}

/**
 * Handles Vodacom-style JSON USSD callbacks.
 */
export function vodacomHandler(eng: Engine, ...opts: VodacomOption[]) {
  const cfg: VodacomConfig = {
    fieldSessionId: 'sessionId',
    fieldMsisdn: 'msisdn',
    fieldText: 'userInput',
    respTypeKey: 'type',
    respTextKey: 'text',
    respTypeValue: 'Response',
  };

  for (const o of opts) {
    o(cfg);
  }

  return async (req: ExpressRequest, res: ExpressResponse) => {
    const body = req.body;

    const ussdReq: UssdRequest = {
      sessionId: asString(body[cfg.fieldSessionId]),
      msisdn: asString(body[cfg.fieldMsisdn]).trim(),  // Changed from phoneNumber to msisdn
      serviceCode: asString(body.serviceCode), // Not in original, but common
      text: asString(body[cfg.fieldText]).trim(),
      meta: {
        vendor: 'vodacom',
        ip: clientIP(req),
      },
    };

    try {
      const reply: Reply = await eng.handle(ussdReq);

      const out: Record<string, any> = {
        [cfg.respTypeKey]: cfg.respTypeValue,
      };
      const prefix = reply.continue ? 'CON ' : 'END ';  // Changed logic
      out[cfg.respTextKey] = prefix + reply.message;  // Changed from text to message

      res.set('Content-Type', 'application/json; charset=utf-8');
      res.status(200).json(out);
    } catch (error) {
      console.error('Error in vodacomHandler:', error);
      // Send a valid JSON error response if possible
      res.status(500).json({ [cfg.respTypeKey]: 'Error', [cfg.respTextKey]: 'An error occurred.' });
    }
  };
}
