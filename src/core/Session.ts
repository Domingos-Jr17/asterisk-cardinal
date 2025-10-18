export class Session {
  private data: Record<string, any>;

  constructor(public readonly id: string, initialData?: Record<string, any>) {
    this.data = initialData || {};
  }

  get(key: string): any {
    return this.data[key];
  }

  set(key: string, value: any): void {
    this.data[key] = value;
  }

  delete(key: string): void {
    delete this.data[key];
  }

  getData(): Record<string, any> {
    return this.data;
  }

  mustString(key: string): string {
    const value = this.get(key);
    if (typeof value === 'string') {
      return value;
    }
    return '';
  }

  mustInt(key: string): number {
    const value = this.get(key);
    if (typeof value === 'number') {
      return value;
    }
    const num = parseInt(value, 10);
    if (isNaN(num)) {
      return 0;
    }
    return num;
  }
}
