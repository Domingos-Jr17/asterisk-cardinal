import { App } from '../core/App';
import { Request, Reply, END } from '../core/types';
import { Session } from '../core/Session';
import { Router } from './Router';
import { Context } from './Context';

export class RouterApp implements App {
  constructor(private readonly router: Router) {}

  async handle(req: Request, session: Session): Promise<Reply> {
    let path = session.get('_p');
    if (typeof path !== 'string' || path === '') {
      path = this.router.getStart();
      session.set('_p', path);
      return this.execShow(req, session, path);
    }

    const input = lastToken(req.text);
    if (input === '') {
      return this.execShow(req, session, path);
    }

    const reply = await this.execInput(req, session, path, input);

    if (!reply.continue) {
      return reply;
    }

    const next = session.get('_next');
    if (typeof next === 'string' && next !== '') {
      session.set('_p', next);
      session.delete('_next');
      return this.execShow(req, session, next);
    }

    return this.execShow(req, session, path);
  }

  private async execShow(
    req: Request,
    session: Session,
    path: string
  ): Promise<Reply> {
    const [handler, params] = this.router.match(path, true);
    if (!handler) {
      return END('Service unavailable.');
    }
    const ctx = new Context(session, req, path, '', params);
    return handler(ctx);
  }

  private async execInput(
    req: Request,
    session: Session,
    path: string,
    input: string
  ): Promise<Reply> {
    const [handler, params] = this.router.match(path, false);
    if (!handler) {
      return END('Service unavailable.');
    }
    const ctx = new Context(session, req, path, input, params);
    const reply = await Promise.resolve(handler(ctx));
    const next = ctx.next();
    if (next) {
      session.set('_next', next);
    }
    return reply;
  }
}

function lastToken(t: string): string {
  t = t.trim();
  if (t === '') {
    return '';
  }
  const parts = t.split('*');
  return parts[parts.length - 1];
}
