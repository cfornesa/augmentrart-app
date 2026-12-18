import { VOICES } from '../../../core/sonicPresets.js';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export function voiceOverride(store: Store, slug: string) {
  const key = 'augmentrart:voice:' + slug;
  return {
    read() { try { const v = store.getItem(key); return VOICES.find(x => x === v); } catch { return undefined; } },
    write(v: string) { if (VOICES.some(x => x === v)) try { store.setItem(key, v); } catch { /* storage unavailable */ } },
    clear() { try { store.removeItem(key); } catch { /* storage unavailable */ } },
  };
}
