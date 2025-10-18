import { Request as ExpressRequest, Response as ExpressResponse } from 'express';
import { Engine } from '../core/Engine';
import { Request as UssdRequest, Reply } from '../core/types';
import { clientIP } from './util';

export interface InfobipConfig {
  fieldSessionId: string;
  fieldMsisdn: string;
  fieldText: string;
  textFallbacks: string[];
}

export type InfobipOption = (config: InfobipConfig) => void;

export function ibFields(sessionId = '', msisdn = '', text = ''): InfobipOption {
  return (config) => {
    if (sessionId) config.fieldSessionId = sessionId;
    if (msisdn) config.fieldMsisdn = msisdn;
    if (text) config.fieldText = text;
  };
}

export function ibTextFallbacks(...keys: string[]): InfobipOption {
  return (config) => {
    if (keys.length > 0) config.textFallbacks = keys;
  };
}

/**
 * Handles Infobip-style USSD callbacks (form-encoded or JSON).
 */
export function infobipHandler(eng: Engine, ...opts: InfobipOption[]) {
  const cfg: InfobipConfig = {
    fieldSessionId: 'SESSION_ID',
    fieldMsisdn: 'MSISDN',
    fieldText: 'USSD_STRING',
    textFallbacks: ['INPUT', 'text'],
  };

  for (const o of opts) {
    o(cfg);
  }

  return async (req: ExpressRequest, res: ExpressResponse) => {
    const body = { ...req.query, ...req.body };

    let text = String(body[cfg.fieldText] || '').trim();
    if (text === '') {
      for (const key of cfg.textFallbacks) {
        const val = String(body[key] || '').trim();
        if (val !== '') {
          text = val;
          break;
        }
      }
    }

    const ussdReq: UssdRequest = {
      sessionId: String(body[cfg.fieldSessionId] || ''),
      msisdn: String(body[cfg.fieldMsisdn] || '').trim(),  // Changed from phoneNumber to msisdn
      serviceCode: String(body.SERVICE_CODE || ''), // Common but not in original file
      text: text,
      meta: {
        vendor: 'infobip',
        ip: clientIP(req),
      },
    };

    try {
      const reply: Reply = await eng.handle(ussdReq);
      const prefix = reply.continue ? 'CON ' : 'END ';  // Changed logic
      res.set('Content-Type', 'text/plain; charset=utf-8');
      res.status(200).send(prefix + reply.message);  // Changed from text to message
    } catch (error) {
      console.error('Error in infobipHandler:', error);
      res.status(500).send('An error occurred.');
    }
  };
}
