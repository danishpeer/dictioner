export interface TranslateRequest {
  type: "translate";
  text: string;
}

export interface StreamChunk {
  type: "stream-chunk";
  chunk: string;
}

export interface StreamDone {
  type: "stream-done";
  fullText: string;
}

export interface StreamError {
  type: "stream-error";
  error: string;
}

export interface CacheHit {
  type: "cache-hit";
  meaning: string;
}

export type PortMessage =
  | TranslateRequest
  | StreamChunk
  | StreamDone
  | StreamError
  | CacheHit;

export interface CacheEntry {
  meaning: string;
  timestamp: number;
}

export interface ExtensionSettings {
  apiKey: string;
  model: "gpt-4o-mini" | "gemini-2.0-flash";
  enabled: boolean;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  apiKey: "",
  model: "gpt-4o-mini",
  enabled: true,
};

export const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
