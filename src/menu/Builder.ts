import { Reply, CON, END } from '../core/types';
import { Context } from '../router/Context';
import { Item } from './types';

export class Builder {
  private title = '';
  private items: Item[] = [];
  private backTo?: string;
  private exitTx?: string;
  private backLabel = 'Back';
  private exitLabel = 'Exit';

  constructor(private readonly path: string) {}

  withTitle(s: string): this {
    this.title = s;
    return this;
  }

  opt(
    label: string,
    target: string,
    ...hooks: Array<(ctx: Context) => Promise<void> | void>
  ): this {
    const it: Item = { label, target };
    if (hooks.length > 0) {
      it.before = hooks[0];
    }
    this.items.push(it);
    return this;
  }

  end(label: string, endText: string): this {
    this.items.push({ label, endText });
    return this;
  }

  back(target: string): this {
    this.backTo = target;
    return this;
  }

  exit(text: string): this {
    this.exitTx = text;
    return this;
  }

  withBackLabel(s: string): this {
    if (s) {
      this.backLabel = s;
    }
    return this;
  }

  withExitLabel(s: string): this {
    if (s) {
      this.exitLabel = s;
    }
    return this;
  }

  prompt(c: Context): Reply {
    const lines: string[] = [];
    if (this.title) {
      lines.push(this.title);
    }
    this.items.forEach((it, i) => {
      lines.push(`${i + 1}) ${it.label}`);
    });
    if (this.backTo) {
      lines.push(`0) ${this.backLabel}`);
    }
    if (this.exitTx) {
      lines.push(`00) ${this.exitLabel}`);
    }
    return CON(lines.join('\n'));
  }

  async handle(c: Context): Promise<Reply> {
    const input = c.inValue;
    if (input === '') {
      return this.prompt(c);
    }

    if (input === '0' && this.backTo) {
      c.redirect(this.backTo);
      return CON('');
    }

    if (input === '00' && this.exitTx) {
      return END(this.exitTx);
    }

    const idx = parseInt(input, 10);
    if (!isNaN(idx) && idx >= 1 && idx <= this.items.length) {
      const it = this.items[idx - 1];
      if (it.before) {
        try {
          await Promise.resolve(it.before(c));
        } catch (error) {
          console.error('Error in before hook:', error);
          return END('Serviço indisponível. Tente mais tarde.');
        }
      }
      if (it.endText) {
        return END(it.endText);
      }
      if (it.target) {
        c.redirect(it.target);
        return CON('');
      }
    }

    const oldTitle = this.title;
    if (oldTitle) {
      this.title = `${oldTitle}\n⚠️ Opção inválida.`;
      const reply = this.prompt(c);
      this.title = oldTitle;
      return reply;
    }
    return this.prompt(c);
  }
}
