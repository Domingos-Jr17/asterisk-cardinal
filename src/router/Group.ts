import { Router } from './Router';
import { Handler, Middleware } from './types';

function cleanPrefix(p: string): string {
  if (p === '' || p === '/') {
    return '';
  }
  if (!p.startsWith('/')) {
    p = '/' + p;
  }
  if (p.length > 1 && p.endsWith('/')) {
    p = p.slice(0, -1);
  }
  return p;
}

function join(a: string, b: string): string {
  if (a === '') return b;
  if (b === '') return a;
  return `${a}${b}`;
}

export class Group {
  private readonly prefix: string;

  constructor(
    private readonly router: Router,
    prefix: string,
    private readonly middlewares: Middleware[] = []
  ) {
    this.prefix = cleanPrefix(prefix);
  }

  /**
   * Creates a new nested group.
   */
  group(prefix: string, ...mw: Middleware[]): Group {
    const newPrefix = join(this.prefix, cleanPrefix(prefix));
    const newMiddlewares = [...this.middlewares, ...mw];
    return new Group(this.router, newPrefix, newMiddlewares);
  }

  /**
   * Registers a SHOW handler under the group's prefix.
   */
  show(path: string, h: Handler): void {
    this.router.addWith(join(this.prefix, path), h, true, ...this.middlewares);
  }

  /**
   * Registers an INPUT handler under the group's prefix.
   */
  input(path: string, h: Handler): void {
    this.router.addWith(join(this.prefix, path), h, false, ...this.middlewares);
  }

  /**
   * Registers a SHOW handler with additional route-specific middleware.
   */
  showWith(path: string, h: Handler, ...mw: Middleware[]): void {
    const allMw = [...this.middlewares, ...mw];
    this.router.addWith(join(this.prefix, path), h, true, ...allMw);
  }

  /**
   * Registers an INPUT handler with additional route-specific middleware.
   */
  inputWith(path: string, h: Handler, ...mw: Middleware[]): void {
    const allMw = [...this.middlewares, ...mw];
    this.router.addWith(join(this.prefix, path), h, false, ...allMw);
  }
}
