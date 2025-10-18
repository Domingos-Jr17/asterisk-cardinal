import { Request, Response } from 'express';
import { Engine } from '../core/Engine';
import { Request as UssdRequest, Reply } from '../core/types';

interface AfricasTalkingConfig {
  fieldSessionId: string;
  fieldMsisdn: string;
  fieldText: string;
}

type ATOption = (config: AfricasTalkingConfig) => void;

export function atFields(
  sessionId: string,
  msisdn: string,
  text: string
): ATOption {
  return (config: AfricasTalkingConfig) => {
    if (sessionId) {
      config.fieldSessionId = sessionId;
    }
    if (msisdn) {
      config.fieldMsisdn = msisdn;
    }
    if (text) {
      config.fieldText = text;
    }
  };
}

export function africasTalkingHandler(
  eng: Engine,
  ...opts: ATOption[]
): (req: Request, res: Response) => Promise<void> {
  const cfg: AfricasTalkingConfig = {
    fieldSessionId: 'sessionId',
    fieldMsisdn: 'phoneNumber',
    fieldText: 'text',
  };

  for (const o of opts) {
    o(cfg);
  }

  return async (req: Request, res: Response): Promise<void> => {
    const ussdReq: UssdRequest = {
      sessionId: req.body[cfg.fieldSessionId],
      serviceCode: req.body.serviceCode,
      msisdn: req.body[cfg.fieldMsisdn].trim(),  // Changed from phoneNumber to msisdn
      text: req.body[cfg.fieldText].trim(),
      meta: {
        vendor: 'africastalking',
        ip: req.ip || 'unknown',
      },
    };

    try {
      const reply: Reply = await eng.handle(ussdReq);
      let prefix = reply.continue ? 'CON ' : 'END ';  // Changed logic
      res.set('Content-Type', 'text/plain; charset=utf-8');
      res.send(prefix + reply.message);  // Changed from text to message
    } catch (error) {
      console.error('Error handling request:', error);
      res.status(500).send('An error occurred.');
    }
  };
}
