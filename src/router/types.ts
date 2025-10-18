import { Reply } from '../core/types';
import { Context } from './Context';

export type Handler = (ctx: Context) => Reply | Promise<Reply>;
export type Middleware = (next: Handler) => Handler;

export interface Route {
  pattern: string;
  show?: Handler;
  input?: Handler;
}
