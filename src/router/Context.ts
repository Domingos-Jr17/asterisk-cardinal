import { Session } from '../core/Session';
import { Request } from '../core/types';

export class Context {
  private nextPath?: string;
  public readonly params: Record<string, string>;

  constructor(
    public readonly session: Session,
    public readonly req: Request,
    public readonly path: string,
    public readonly inValue: string,
    params?: Record<string, string>
  ) {
    this.params = params || {};
  }

  redirect(path: string): void {
    this.nextPath = path;
  }

  next(): string | undefined {
    return this.nextPath;
  }

  set(key: string, value: any): void {
    this.session.set(key, value);
  }

  get(key: string): any {
    return this.session.get(key);
  }

  param(key: string): string | undefined {
    return this.params[key];
  }
}
