import { getCached, setCache, clearCache, getCacheSize } from "../services/cache";
import { translateStream } from "../services/llm";
import type { ExtensionSettings, PortMessage, TranslateRequest } from "../types";
import { DEFAULT_SETTINGS } from "../types";

let activeAbort: AbortController | null = null;

async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return result as ExtensionSettings;
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "dictioner") return;

  port.onMessage.addListener(async (msg: PortMessage) => {
    if (msg.type !== "translate") return;

    const { text } = msg as TranslateRequest;
    const settings = await getSettings();

    if (!settings.apiKey) {
      port.postMessage({
        type: "stream-error",
        error: "No API key set. Click the Dictioner icon to add one.",
      });
      return;
    }

    if (!settings.enabled) return;

    const cached = await getCached(text);
    if (cached) {
      port.postMessage({ type: "cache-hit", meaning: cached });
      return;
    }

    if (activeAbort) {
      activeAbort.abort();
    }
    activeAbort = new AbortController();
    const { signal } = activeAbort;

    translateStream(text, settings, {
      onChunk(chunk) {
        try {
          port.postMessage({ type: "stream-chunk", chunk });
        } catch {
          // port disconnected
          activeAbort?.abort();
        }
      },
      onDone(fullText) {
        try {
          port.postMessage({ type: "stream-done", fullText });
        } catch { /* port disconnected */ }
        setCache(text, fullText);
        activeAbort = null;
      },
      onError(error) {
        try {
          port.postMessage({ type: "stream-error", error });
        } catch { /* port disconnected */ }
        activeAbort = null;
      },
    }, signal);
  });

  port.onDisconnect.addListener(() => {
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
  });
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "get-cache-size") {
    getCacheSize().then((size) => sendResponse({ size }));
    return true;
  }
  if (msg.type === "clear-cache") {
    clearCache().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});
