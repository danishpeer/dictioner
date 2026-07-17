import { DEFAULT_SETTINGS, type ExtensionSettings } from "../types";

const apiKeyInput = document.getElementById("apiKey") as HTMLInputElement;
const modelSelect = document.getElementById("model") as HTMLSelectElement;
const enabledToggle = document.getElementById("enabled") as HTMLInputElement;
const clearCacheBtn = document.getElementById("clearCache") as HTMLButtonElement;
const cacheSizeSpan = document.getElementById("cacheSize") as HTMLSpanElement;
const statusDiv = document.getElementById("status") as HTMLDivElement;

let saveTimeout: ReturnType<typeof setTimeout> | null = null;

async function loadSettings(): Promise<void> {
  const settings = (await chrome.storage.sync.get(
    DEFAULT_SETTINGS,
  )) as ExtensionSettings;
  apiKeyInput.value = settings.apiKey;
  modelSelect.value = settings.model;
  enabledToggle.checked = settings.enabled;
}

async function saveSettings(): Promise<void> {
  const settings: ExtensionSettings = {
    apiKey: apiKeyInput.value.trim(),
    model: modelSelect.value as ExtensionSettings["model"],
    enabled: enabledToggle.checked,
  };
  await chrome.storage.sync.set(settings);
  showStatus("Saved");
}

function showStatus(msg: string): void {
  statusDiv.textContent = msg;
  statusDiv.classList.add("visible");
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    statusDiv.classList.remove("visible");
  }, 1500);
}

async function loadCacheSize(): Promise<void> {
  const response = await chrome.runtime.sendMessage({
    type: "get-cache-size",
  });
  cacheSizeSpan.textContent = String(response.size);
}

apiKeyInput.addEventListener("input", saveSettings);
modelSelect.addEventListener("change", saveSettings);
enabledToggle.addEventListener("change", saveSettings);

clearCacheBtn.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "clear-cache" });
  cacheSizeSpan.textContent = "0";
  showStatus("Cache cleared");
});

loadSettings();
loadCacheSize();
