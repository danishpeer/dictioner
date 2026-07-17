import { debounce } from "../utils/debounce";
import { showTrigger, removeTrigger, isTriggerElement } from "./trigger";
import { showTooltip, removeTooltip, isTooltipElement } from "./tooltip";
import type { TranslateRequest, PortMessage } from "../types";

let currentPort: chrome.runtime.Port | null = null;
let dismissListenersActive = false;
let tooltipActive = false;
let activeTooltip: ReturnType<typeof showTooltip> | null = null;

function isContextValid(): boolean {
  try {
    return !!chrome.runtime?.id;
  } catch {
    return false;
  }
}

function dismissAll(): void {
  removeTrigger();
  removeTooltip();
  tooltipActive = false;
  activeTooltip = null;
  teardownDismissListeners();

  if (currentPort) {
    try { currentPort.disconnect(); } catch { /* already disconnected */ }
    currentPort = null;
  }
}

function onSelectionChange(): void {
  if (tooltipActive) return;
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.toString().trim()) {
    dismissAll();
  }
}

function onMouseDown(e: MouseEvent): void {
  const target = e.target as Node;
  if (isTriggerElement(target) || isTooltipElement(target)) return;
  dismissAll();
}

function onKeyDown(e: KeyboardEvent): void {
  if (e.key === "Escape") {
    dismissAll();
    window.getSelection()?.removeAllRanges();
  }
}

function onScroll(): void {
  if (tooltipActive && activeTooltip) {
    const rect = getSelectionRect();
    if (rect) {
      activeTooltip.updatePosition(rect);
    }
    return;
  }
  dismissAll();
}

function setupDismissListeners(): void {
  if (dismissListenersActive) return;
  dismissListenersActive = true;
  document.addEventListener("selectionchange", onSelectionChange);
  document.addEventListener("mousedown", onMouseDown, true);
  document.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("scroll", onScroll, true);
}

function teardownDismissListeners(): void {
  if (!dismissListenersActive) return;
  dismissListenersActive = false;
  document.removeEventListener("selectionchange", onSelectionChange);
  document.removeEventListener("mousedown", onMouseDown, true);
  document.removeEventListener("keydown", onKeyDown, true);
  window.removeEventListener("scroll", onScroll, true);
}

function getSelectionRect(): DOMRect | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const rects = range.getClientRects();
  if (rects.length === 0) return null;
  return rects[rects.length - 1];
}

function handleTranslateClick(text: string, rect: DOMRect): void {
  removeTrigger();
  tooltipActive = true;

  const tooltip = showTooltip(rect);
  activeTooltip = tooltip;

  if (!isContextValid()) {
    tooltip.setError("Extension was updated — please refresh the page.");
    return;
  }

  if (currentPort) {
    try { currentPort.disconnect(); } catch { /* noop */ }
  }

  try {
    currentPort = chrome.runtime.connect({ name: "dictioner" });
  } catch {
    tooltip.setError("Extension was updated — please refresh the page.");
    return;
  }

  currentPort.onMessage.addListener((msg: PortMessage) => {
    switch (msg.type) {
      case "cache-hit":
        tooltip.setText(msg.meaning);
        break;
      case "stream-chunk":
        tooltip.appendText(msg.chunk);
        break;
      case "stream-done":
        break;
      case "stream-error":
        tooltip.setError(msg.error);
        break;
    }
  });

  currentPort.onDisconnect.addListener(() => {
    currentPort = null;
  });

  const request: TranslateRequest = { type: "translate", text };
  try {
    currentPort.postMessage(request);
  } catch {
    tooltip.setError("Extension was updated — please refresh the page.");
    currentPort = null;
  }
}

const handleMouseUp = debounce(() => {
  if (tooltipActive) return;

  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) return;

  const text = sel.toString().trim();
  if (!text || text.length > 200) return;

  const rect = getSelectionRect();
  if (!rect) return;

  removeTrigger();
  removeTooltip();

  showTrigger(rect, () => handleTranslateClick(text, rect));
  setupDismissListeners();
}, 300);

document.addEventListener("mouseup", handleMouseUp);
