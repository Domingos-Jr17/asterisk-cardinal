import { Builder } from './Builder';

export interface PaginatorConfig {
  basePath: string;
  items: string[];
  size?: number;
  title?: string;
  prevLabel?: string;
  nextLabel?: string;
  backTo?: string;
}

export class Paginator {
  private readonly basePath: string;
  private readonly items: string[];
  private readonly size: number;
  private readonly title: string;
  private readonly prevLabel: string;
  private readonly nextLabel: string;
  private readonly backTo?: string;

  constructor(config: PaginatorConfig) {
    this.basePath = config.basePath;
    this.items = config.items;
    this.size = config.size || 5;
    this.title = config.title || 'Menu';
    this.prevLabel = config.prevLabel || 'Prev';
    this.nextLabel = config.nextLabel || 'Next';
    this.backTo = config.backTo;
  }

  /**
   * Renders a menu Builder for the given 1-based page.
   * Item targets are `/<basePath>/item/<absIndex>`.
   * Page targets are `/<basePath>/<pageNumber>`.
   * @param page The 1-based page number to render.
   */
  render(page: number): Builder {
    if (page <= 0) {
      page = 1;
    }

    const start = (page - 1) * this.size;
    if (start >= this.items.length) {
      page = 1; // Reset to page 1 if out of bounds
    }
    const startIndex = (page - 1) * this.size;
    const endIndex = Math.min(startIndex + this.size, this.items.length);

    const path = `${this.basePath}/${page}`;
    const b = new Builder(path).withTitle(this.title);

    // Page items (1..N)
    for (let i = startIndex; i < endIndex; i++) {
      const label = this.items[i];
      const target = `${this.basePath}/item/${i}`;
      b.opt(label, target);
    }

    // Prev/Next options
    const hasPrev = startIndex > 0;
    const hasNext = endIndex < this.items.length;

    if (hasPrev) {
      b.opt(this.prevLabel, `${this.basePath}/${page - 1}`);
    }
    if (hasNext) {
      b.opt(this.nextLabel, `${this.basePath}/${page + 1}`);
    }

    // Back option (0)
    if (this.backTo) {
      b.back(this.backTo);
    }

    return b;
  }
}
