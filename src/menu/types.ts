import { Context } from '../router/Context';

export interface Item {
  label: string;
  target?: string;
  before?: (ctx: Context) => Promise<void> | void;
  endText?: string;
}
