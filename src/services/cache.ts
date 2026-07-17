import type { CacheEntry } from "../types";
import { CACHE_TTL_MS } from "../types";

const CACHE_PREFIX = "dc_";

function key(text: string): string {
  return CACHE_PREFIX + text.toLowerCase().trim();
}

export async function getCached(text: string): Promise<string | null> {
  const k = key(text);
  const result = await chrome.storage.local.get(k);
  const entry = result[k] as CacheEntry | undefined;

  if (!entry) return null;

  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    await chrome.storage.local.remove(k);
    return null;
  }

  return entry.meaning;
}

export async function setCache(text: string, meaning: string): Promise<void> {
  const k = key(text);
  const entry: CacheEntry = { meaning, timestamp: Date.now() };
  await chrome.storage.local.set({ [k]: entry });
}

export async function clearCache(): Promise<void> {
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter((k) => k.startsWith(CACHE_PREFIX));
  if (keys.length > 0) {
    await chrome.storage.local.remove(keys);
  }
}

export async function getCacheSize(): Promise<number> {
  const all = await chrome.storage.local.get(null);
  return Object.keys(all).filter((k) => k.startsWith(CACHE_PREFIX)).length;
}
