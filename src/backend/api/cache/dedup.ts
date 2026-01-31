type PendingRequest<T> = {
  promise: Promise<T>;
  timestamp: number;
};

class RequestDeduplicator {
  private pending: Map<string, PendingRequest<unknown>> = new Map();
  private readonly requestTimeout = 30000;

  async dedupe<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    const existing = this.pending.get(key) as PendingRequest<T> | undefined;

    if (existing && Date.now() - existing.timestamp < this.requestTimeout) {
      return existing.promise;
    }

    const promise = fetcher()
      .then((result) => {
        this.pending.delete(key);
        return result;
      })
      .catch((error) => {
        this.pending.delete(key);
        throw error;
      });

    this.pending.set(key, {
      promise,
      timestamp: Date.now(),
    });

    return promise;
  }

  hasPending(key: string): boolean {
    const existing = this.pending.get(key);
    if (!existing) return false;

    if (Date.now() - existing.timestamp >= this.requestTimeout) {
      this.pending.delete(key);
      return false;
    }

    return true;
  }

  cancel(key: string): void {
    this.pending.delete(key);
  }

  clear(): void {
    this.pending.clear();
  }

  stats(): { pending: number; keys: string[] } {
    const now = Date.now();
    for (const [key, req] of this.pending) {
      if (now - req.timestamp >= this.requestTimeout) {
        this.pending.delete(key);
      }
    }

    return {
      pending: this.pending.size,
      keys: Array.from(this.pending.keys()),
    };
  }
}

export const requestDeduplicator = new RequestDeduplicator();
