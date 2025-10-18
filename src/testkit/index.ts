import { Engine } from '../core/Engine';
import { Request as UssdRequest, Reply } from '../core/types';

/**
 * A helper for testing USSD applications by simulating a user session.
 */
export class Simulator {
  private sessionId?: string;
  private msisdn?: string;
  private serviceCode?: string;
  private lastReply?: Reply;

  constructor(private readonly engine: Engine) {}

  /**
   * Starts a new simulated session.
   * @param msisdn The MSISDN (phone number) for the session.
   * @param serviceCode The service code for the session.
   */
  async start(msisdn: string, serviceCode = '*123#'): Promise<this> {
    this.msisdn = msisdn;
    this.serviceCode = serviceCode;
    this.sessionId = `sim-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .substring(2)}`;

    const req: UssdRequest = {
      sessionId: this.sessionId,
      msisdn: this.msisdn,  // Changed from phoneNumber to msisdn
      serviceCode: this.serviceCode,
      text: '',
    };

    this.lastReply = await this.engine.handle(req);
    return this;
  }

  /**
   * Simulates a user sending input.
   * @param text The user's input text.
   */
  async send(text: string): Promise<this> {
    if (!this.sessionId || !this.msisdn) {
      throw new Error('Simulator session not started. Call start() first.');
    }

    const req: UssdRequest = {
      sessionId: this.sessionId,
      msisdn: this.msisdn,  // Changed from phoneNumber to msisdn
      serviceCode: this.serviceCode || '*123#', // Use default if undefined
      text: text,
    };

    this.lastReply = await this.engine.handle(req);
    return this;
  }

  /**
   * Asserts that the last reply was a continuing (CON) response
   * and that its text includes the given substring.
   * @param substring The substring to check for in the reply text.
   */
  expect(substring: string): this {
    if (!this.lastReply) {
      throw new Error('No reply received yet. Call start() or send() first.');
    }
    if (!this.lastReply.continue) {  // Changed logic: !continue means END
      throw new Error(
        `Expected a CON reply, but got END with text: "${this.lastReply.message}"`  // Changed property
      );
    }
    if (!this.lastReply.message.includes(substring)) {  // Changed property
      throw new Error(
        `Expected reply text to include "${substring}", but got "${this.lastReply.message}"`  // Changed property
      );
    }
    return this;
  }

  /**
   * Asserts that the last reply was an ending (END) response
   * and that its text includes the given substring.
   * @param substring The substring to check for in the reply text.
   */
  expectEndsWith(substring: string): this {
    if (!this.lastReply) {
      throw new Error('No reply received yet. Call start() or send() first.');
    }
    if (this.lastReply.continue) {  // Changed logic: continue means CON
      throw new Error(
        `Expected an END reply, but got CON with text: "${this.lastReply.message}"`  // Changed property
      );
    }
    if (!this.lastReply.message.includes(substring)) {  // Changed property
      throw new Error(
        `Expected end text to include "${substring}", but got "${this.lastReply.message}"`  // Changed property
      );
    }
    return this;
  }

  /**
   * Gets the last reply object received.
   */
  get last(): Reply | undefined {
    return this.lastReply;
  }
}
