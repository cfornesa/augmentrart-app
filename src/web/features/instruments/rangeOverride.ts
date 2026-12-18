import { rangeSettings } from '../../../core/instrumentRange.js';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
// Session storage keeps the visitor's choice within the current browser visit.
export function rangeOverride(store: Store, slug: string) {
  const key = 'augmentrart:range:' + slug;
  return {
    read() {
      try {
        const raw = store.getItem(key);
        if (!raw) return undefined;
        const value = JSON.parse(raw);
        if (typeof value.startOctave !== 'number' || typeof value.count !== 'number') return undefined;
        return rangeSettings(value.startOctave, value.count);
      } catch { return undefined; }
    },
    write(startOctave: number, count: number) {
      try { store.setItem(key, JSON.stringify(rangeSettings(startOctave, count))); } catch { /* storage unavailable */ }
    },
    clear() { try { store.removeItem(key); } catch { /* storage unavailable */ } },
  };
}
