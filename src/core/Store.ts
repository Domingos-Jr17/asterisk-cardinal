export interface Store {
  get(key: string): Promise<Record<string, any> | undefined>;
  put(key: string, value: Record<string, any>, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
}

interface StoreItem {
  value: Record<string, any>;
  expires?: number;
}

export class InMemoryStore implements Store {
  private readonly data: Map<string, StoreItem> = new Map();

  async get(key: string): Promise<Record<string, any> | undefined> {
    const item = this.data.get(key);
    if (!item) {
      return undefined;
    }
    if (item.expires && item.expires < Date.now()) {
      this.data.delete(key);
      return undefined;
    }
    return item.value;
  }

  async put(
    key: string,
    value: Record<string, any>,
    ttl?: number
  ): Promise<void> {
    const item: StoreItem = { value };
    if (ttl) {
      item.expires = Date.now() + ttl * 1000;
    }
    this.data.set(key, item);
  }

  async delete(key: string): Promise<void> {
    this.data.delete(key);
  }
}