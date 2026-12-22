export class TtlCache<V> {
    private readonly store = new Map<string, { value: V; expiresAt: number }>();

    constructor(private readonly ttlMs: number) {}

    get(key: string): V | undefined {
        const hit = this.store.get(key);
        if (!hit) return undefined;
        if (hit.expiresAt < Date.now()) {
            this.store.delete(key);
            return undefined;
        }
        return hit.value;
    }

    set(key: string, value: V): void {
        this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
    }

    clear(): void {
        this.store.clear();
    }
}
