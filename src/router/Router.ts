import { App } from '../core/App';
import { Request, Reply } from '../core/types';
import { Session } from '../core/Session';
import { Handler, Middleware, Route } from './types';
import { Context } from './Context';
import { RouterApp } from './App';
import { Group } from './Group';

export class Router {
  private readonly exact = new Map<string, Route>();
  private readonly param: Route[] = [];
  private readonly mws: Middleware[] = [];

  constructor(private readonly start: string) {}

  use(...mw: Middleware[]): void {
    this.mws.push(...mw);
  }

  show(path: string, h: Handler): void {
    this.add(path, h, true);
  }

  input(path: string, h: Handler): void {
    this.add(path, h, false);
  }

  private add(path: string, h: Handler, isShow: boolean): void {
    h = this.wrap(h, this.mws);
    this.addCore(path, h, isShow);
  }

  mount(): App {
    return new RouterApp(this);
  }

  /**
   * Creates a new route group.
   * @param prefix The path prefix for the group.
   * @param mw Middlewares to apply to all routes in the group.
   */
  group(prefix: string, ...mw: Middleware[]): Group {
    return new Group(this, prefix, mw);
  }

  showWith(path: string, h: Handler, ...mw: Middleware[]): void {
    this.addWith(path, h, true, ...mw);
  }

  inputWith(path: string, h: Handler, ...mw: Middleware[]): void {
    this.addWith(path, h, false, ...mw);
  }

  addWith(
    path: string,
    h: Handler,
    isShow: boolean,
    ...mw: Middleware[]
  ): void {
    const full = [...this.mws, ...mw];
    h = this.wrap(h, full);
    this.addCore(path, h, isShow);
  }

  private addCore(path: string, h: Handler, isShow: boolean): void {
    if (path.includes(':')) {
      for (const r of this.param) {
        if (r.pattern === path) {
          if (isShow) {
            r.show = h;
          } else {
            r.input = h;
          }
          return;
        }
      }
      const r: Route = { pattern: path };
      if (isShow) {
        r.show = h;
      } else {
        r.input = h;
      }
      this.param.push(r);
      return;
    }

    let r = this.exact.get(path);
    if (!r) {
      r = { pattern: path };
    }

    if (isShow) {
      r.show = h;
    } else {
      r.input = h;
    }
    this.exact.set(path, r);
  }

  private wrap(h: Handler, mws: Middleware[]): Handler {
    return mws.reduceRight((acc, mw) => mw(acc), h);
  }

  public match(
    path: string,
    wantShow: boolean
  ): [Handler | undefined, Record<string, string> | undefined] {
    const r = this.exact.get(path);
    if (r) {
      return [wantShow ? r.show : r.input, undefined];
    }

    for (const route of this.param) {
      const [params, ok] = matchParams(path, route.pattern);
      if (ok) {
        return [wantShow ? route.show : route.input, params];
      }
    }

    return [undefined, undefined];
  }

  public getStart(): string {
    return this.start;
  }
}

function matchParams(
  path: string,
  pattern: string
): [Record<string, string> | undefined, boolean] {
  const ps = splitClean(path);
  const pp = splitClean(pattern);

  if (ps.length !== pp.length) {
    return [undefined, false];
  }

  const out: Record<string, string> = {};
  for (let i = 0; i < ps.length; i++) {
    if (pp[i].startsWith(':')) {
      out[pp[i].substring(1)] = ps[i];
      continue;
    }
    if (pp[i] !== ps[i]) {
      return [undefined, false];
    }
  }

  return [out, true];
}

function splitClean(s: string): string[] {
  s = s.trim();
  if (s === '') {
    return [];
  }
  if (s.startsWith('/')) {
    s = s.substring(1);
  }
  if (s === '') {
    return [''];
  }
  return s.split('/');
}
