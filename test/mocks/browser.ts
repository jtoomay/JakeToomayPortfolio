/**
 * Browser APIs jsdom doesn't implement. Installed by test/setup.ts in jsdom files only.
 */
import { vi } from "vitest";

/** Fake IntersectionObserver; call `intersect(element, true)` to simulate scrolling. */
export class FakeIntersectionObserver {
  static instances = new Set<FakeIntersectionObserver>();

  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];
  private readonly callback: IntersectionObserverCallback;
  private readonly targets = new Set<Element>();

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    FakeIntersectionObserver.instances.add(this);
  }

  observe(target: Element) {
    this.targets.add(target);
  }

  unobserve(target: Element) {
    this.targets.delete(target);
  }

  disconnect() {
    this.targets.clear();
    FakeIntersectionObserver.instances.delete(this);
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  trigger(target: Element, isIntersecting: boolean) {
    if (!this.targets.has(target)) return;
    const entry = { target, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 };
    this.callback([entry as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

export function intersect(target: Element, isIntersecting: boolean) {
  FakeIntersectionObserver.instances.forEach((observer) => observer.trigger(target, isIntersecting));
}

/**
 * <dialog> modal support: showModal/close toggle `open`, fire `close`, and Escape
 * closes the open modal like a real browser does.
 */
function installDialog() {
  const proto = HTMLDialogElement.prototype;
  const escapeListeners = new WeakMap<HTMLDialogElement, (event: KeyboardEvent) => void>();

  proto.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") this.close();
    };
    escapeListeners.set(this, onKeyDown);
    document.addEventListener("keydown", onKeyDown);
  });

  proto.close = vi.fn(function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    const onKeyDown = escapeListeners.get(this);
    if (onKeyDown) document.removeEventListener("keydown", onKeyDown);
    this.dispatchEvent(new Event("close"));
  });
}

function installMatchMedia() {
  window.matchMedia = vi.fn((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(() => false),
  }));
}

let objectUrlCount = 0;

export function installBrowserStubs() {
  installDialog();
  installMatchMedia();
  // Hash links (e.g. "/#pricing") scroll the page when clicked.
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  globalThis.IntersectionObserver =
    FakeIntersectionObserver as unknown as typeof IntersectionObserver;
  URL.createObjectURL = vi.fn(() => `blob:mock/${++objectUrlCount}`);
  URL.revokeObjectURL = vi.fn();
}
