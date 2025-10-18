import { Request, Reply, CON, END } from './types';
import { Store, InMemoryStore } from './Store';
import { Session } from './Session';
import { App } from './App';

export interface EngineConfig {
  store: Store;
  sessionTTL: number; // in seconds
}

export class Engine {
  private readonly store: Store;
  private readonly sessionTTL: number; // in seconds
  private readonly app: App;

  constructor(app: App, config?: Partial<EngineConfig>) {
    this.app = app;
    this.store = config?.store || new InMemoryStore();
    this.sessionTTL = config?.sessionTTL || 60; // Default 60 seconds
  }

  async handle(req: Request): Promise<Reply> {
    if (!req.sessionId) {
      return END('Invalid session');
    }

    const initialData = await this.store.get(req.sessionId);
    const session = new Session(req.sessionId, initialData);

    try {
      const reply = await this.app.handle(req, session);

      if (!reply.continue) {
        await this.store.put(req.sessionId, session.getData(), this.sessionTTL);
      } else {
        await this.store.delete(req.sessionId);
      }

      return reply;
    } catch (error) {
      await this.store.delete(req.sessionId);
      console.error('Error handling request:', error);
      return END('An error occurred. Please try again later.');
    }
  }
}
