interface Lock {
  /** How many callers want this element to stay still. */
  count: number;
  restore: () => void;
}

/** The part of the page width that the scrollbar has left behind. Fixed elements can use it. */
const GAP = '--scrolllock-gap';

const locks = new Map<Element, Lock>();
let stopTouch: (() => void) | undefined;

/** Sets inline styles, and returns a function that puts the former ones back. */
function setStyles(element: HTMLElement, styles: Record<string, string>): () => void {
  const { style } = element;
  const before = Object.keys(styles).map((name) => ({
    name,
    value: style.getPropertyValue(name),
    priority: style.getPropertyPriority(name),
  }));
  for (const [name, value] of Object.entries(styles)) style.setProperty(name, value, 'important');
  return () => {
    for (const { name, value, priority } of before) {
      // A style that somebody else has changed in the meantime stays.
      if (style.getPropertyValue(name) === styles[name]) style.setProperty(name, value, priority);
    }
  };
}

function hold(element: HTMLElement): () => void {
  const document = element.ownerDocument;
  const window = document.defaultView!;
  const root = document.documentElement;
  const page = element === root;
  // While <html> has no overflow of its own, browsers use the one of <body> for the page. Setting it on <html>
  // would then turn <body> into a scroll area, and sticky elements in it would jump.
  const visible = page && !/auto|scroll|hidden|clip/.test(window.getComputedStyle(root).overflowY);
  const holder = visible ? document.body : element;

  const { scrollX, scrollY } = window;
  const { href } = window.location;
  // Chrome counts the space of `scrollbar-gutter` as a part of the page in `clientWidth`, so the page is measured here.
  const measure = () => (page ? root.getBoundingClientRect().width : element.clientWidth);
  const width = measure();
  const undoOverflow = setStyles(holder, { 'overflow-x': 'hidden', 'overflow-y': 'hidden' });
  // Zero for scrollbars that lie above the content, and when the page keeps the space with `scrollbar-gutter`.
  const gap = measure() - width;
  let undoGap: (() => void) | undefined;
  if (gap > 0 && page) {
    const padding = parseFloat(window.getComputedStyle(root).paddingRight) || 0;
    undoGap = setStyles(root, { 'padding-right': `${padding + gap}px`, [GAP]: `${gap}px` });
  } else if (gap > 0) {
    undoGap = setStyles(element, { 'scrollbar-gutter': 'stable' });
  }

  return () => {
    undoOverflow();
    undoGap?.();
    // Phones scroll the page to show a form field above the keyboard, even when it is locked.
    if (page && window.location.href === href && (window.scrollX !== scrollX || window.scrollY !== scrollY)) {
      window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
    }
  };
}

/** Tells whether an element can scroll further when a finger moves by these distances. */
function canScroll(element: Element, x: number, y: number): boolean {
  const style = element.ownerDocument.defaultView!.getComputedStyle(element);
  const vertical = Math.abs(y) >= Math.abs(x);
  if (!/auto|scroll/.test(vertical ? style.overflowY : style.overflowX)) return false;

  const room = vertical ? element.scrollHeight - element.clientHeight : element.scrollWidth - element.clientWidth;
  // Such areas start at their end, and count backwards from zero.
  const reversed = vertical ? style.flexDirection === 'column-reverse' : style.direction === 'rtl';
  const position = (vertical ? element.scrollTop : element.scrollLeft) + (reversed ? room : 0);
  return (vertical ? y : x) > 0 ? position > 0 : position < room - 1;
}

/** Safari on iPhones and iPads can scroll a page with `overflow: hidden`, so swipes have to be stopped too. */
function guardTouch(document: Document): () => void {
  let startX = 0;
  let startY = 0;

  const start = ({ touches }: TouchEvent) => {
    startX = touches[0]!.clientX;
    startY = touches[0]!.clientY;
  };

  const move = (event: TouchEvent) => {
    // Two fingers zoom, and a page that is zoomed in has to move.
    const zoomed = (document.defaultView!.visualViewport?.scale ?? 1) > 1.01;
    if (!event.cancelable || event.touches.length > 1 || zoomed) return;

    const x = event.touches[0]!.clientX - startX;
    const y = event.touches[0]!.clientY - startY;
    for (const one of event.composedPath()) {
      if (!('localName' in one)) continue;
      const element = one as HTMLInputElement;
      if (locks.has(element)) return event.preventDefault();
      if (element.localName === 'input' && element.type === 'range') return;
      if (canScroll(element, x, y)) return;
    }
  };

  document.addEventListener('touchstart', start, { capture: true, passive: true });
  document.addEventListener('touchmove', move, { capture: true, passive: false });
  return () => {
    document.removeEventListener('touchstart', start, true);
    document.removeEventListener('touchmove', move, true);
  };
}

/**
 * Stops the page from scrolling, for example behind a popup. Scroll areas in the popup still work.
 *
 * @param element Locks this scroll area instead of the page.
 * @returns A function that ends this lock. The page scrolls again when all locks have ended.
 */
export function lockScroll(element: HTMLElement = document.documentElement): () => void {
  const lock = locks.get(element) ?? { count: 0, restore: hold(element) };
  lock.count++;
  locks.set(element, lock);
  stopTouch ??= guardTouch(element.ownerDocument);

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    if (--lock.count) return;
    locks.delete(element);
    lock.restore();
    if (locks.size) return;
    stopTouch?.();
    stopTouch = undefined;
  };
}
