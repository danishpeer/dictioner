import styles from "./styles.css?inline";

const TRANSLATE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8l6 6"/><path d="M4 14l6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="M22 22l-5-10-5 10"/><path d="M14 18h6"/></svg>`;

let host: HTMLElement | null = null;

export function showTrigger(
  rect: DOMRect,
  onClick: () => void,
): HTMLElement {
  removeTrigger();

  host = document.createElement("dictioner-trigger");
  const shadow = host.attachShadow({ mode: "closed" });

  const style = document.createElement("style");
  style.textContent = styles;
  shadow.appendChild(style);

  const btn = document.createElement("button");
  btn.className = "dictioner-trigger";
  btn.innerHTML = `${TRANSLATE_ICON} Translate`;

  btn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });

  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick();
  });

  shadow.appendChild(btn);

  const top = rect.bottom + 6;
  const left = rect.right;

  btn.style.left = `${clampX(left)}px`;
  btn.style.top = `${clampY(top)}px`;

  document.documentElement.appendChild(host);
  return host;
}

export function removeTrigger(): void {
  if (host) {
    host.remove();
    host = null;
  }
}

export function isTriggerElement(el: Node): boolean {
  return host !== null && (host === el || host.contains(el));
}

function clampX(x: number): number {
  return Math.min(x, window.innerWidth - 120);
}

function clampY(y: number): number {
  return Math.min(y, window.innerHeight - 40);
}
