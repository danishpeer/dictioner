import styles from "./styles.css?inline";

let host: HTMLElement | null = null;
let tooltipDiv: HTMLElement | null = null;

export function showTooltip(rect: DOMRect): {
  appendText: (chunk: string) => void;
  setText: (text: string) => void;
  setError: (msg: string) => void;
  updatePosition: (rect: DOMRect) => void;
  element: HTMLElement;
} {
  removeTooltip();

  host = document.createElement("dictioner-tooltip");
  const shadow = host.attachShadow({ mode: "closed" });

  const style = document.createElement("style");
  style.textContent = styles;
  shadow.appendChild(style);

  tooltipDiv = document.createElement("div");
  tooltipDiv.className = "dictioner-tooltip";

  tooltipDiv.innerHTML = `<div class="dictioner-loading"><span></span><span></span><span></span></div>`;

  const top = rect.bottom + 6;
  const left = rect.left;
  tooltipDiv.style.left = `${clampX(left)}px`;
  tooltipDiv.style.top = `${clampY(top)}px`;

  tooltipDiv.addEventListener("mousedown", (e) => {
    e.stopPropagation();
  });

  shadow.appendChild(tooltipDiv);
  document.documentElement.appendChild(host);

  const contentSpan = document.createElement("span");
  let started = false;

  return {
    appendText(chunk: string) {
      if (!started) {
        tooltipDiv!.innerHTML = "";
        tooltipDiv!.appendChild(contentSpan);
        started = true;
      }
      contentSpan.textContent += chunk;
    },
    setText(text: string) {
      tooltipDiv!.innerHTML = "";
      tooltipDiv!.appendChild(contentSpan);
      contentSpan.textContent = text;
      started = true;
    },
    setError(msg: string) {
      tooltipDiv!.innerHTML = "";
      tooltipDiv!.classList.add("error");
      tooltipDiv!.textContent = msg;
    },
    updatePosition(newRect: DOMRect) {
      if (!tooltipDiv) return;
      const top = newRect.bottom + 6;
      const isOffScreen = newRect.bottom < 0 || newRect.top > window.innerHeight;
      tooltipDiv.style.visibility = isOffScreen ? "hidden" : "visible";
      if (!isOffScreen) {
        tooltipDiv.style.left = `${clampX(newRect.left)}px`;
        tooltipDiv.style.top = `${clampY(top)}px`;
      }
    },
    element: host,
  };
}

export function removeTooltip(): void {
  if (host) {
    host.remove();
    host = null;
    tooltipDiv = null;
  }
}

export function isTooltipElement(el: Node): boolean {
  return host !== null && (host === el || host.contains(el));
}

function clampX(x: number): number {
  const margin = 16;
  return Math.max(margin, Math.min(x, window.innerWidth - 340));
}

function clampY(y: number): number {
  return Math.min(y, window.innerHeight - 60);
}
