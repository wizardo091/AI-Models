interface CacheItem<T> {
  data: T;
  expiry: number;
}

export class Cache<T> {
  private cache: Map<string, CacheItem<T>>;
  private ttl: number;

  constructor(ttl: number) {
    this.cache = new Map();
    this.ttl = ttl;
  }

  public get(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  public set(key: string, value: T): void {
    this.cache.set(key, {
      data: value,
      expiry: Date.now() + this.ttl
    });
  }

  public delete(key: string): void {
    this.cache.delete(key);
  }

  public clear(): void {
    this.cache.clear();
  }
} 