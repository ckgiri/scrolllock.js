import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { Window } from 'happy-dom';
import { lockScroll } from '../dist/index.js';

let window;
let document;
let root;
let unlocks;
let scrollbar;

const $ = (selector) => document.querySelector(selector);
const lock = (...args) => {
  const unlock = lockScroll(...args);
  unlocks.push(unlock);
  return unlock;
};
const style = (element) => element.getAttribute('style') ?? '';
const size = (element, sizes) => {
  for (const [name, value] of Object.entries(sizes))
    Object.defineProperty(element, name, { value, configurable: true });
};

beforeEach(() => {
  window = new Window({ url: 'https://example.com/shop' });
  document = window.document;
  globalThis.document = document;
  root = document.documentElement;
  document.body.innerHTML =
    '<main id="main"></main><div id="popup"><p id="text"></p><input id="range" type="range"></div>';
  scrollbar = 15;
  root.getBoundingClientRect = () => {
    const locked = document.body.style.overflowY === 'hidden' || root.style.overflowY === 'hidden';
    return { width: locked ? 1000 : 1000 - scrollbar };
  };
  unlocks = [];
});

afterEach(() => {
  unlocks.forEach((unlock) => unlock());
  delete globalThis.document;
});

test('hides the overflow, and puts everything back', () => {
  document.body.style.color = 'red';
  const unlock = lock();
  assert.equal(document.body.style.overflowY, 'hidden');
  assert.equal(document.body.style.getPropertyPriority('overflow-y'), 'important');
  unlock();
  assert.equal(document.body.style.overflowY, '');
  assert.equal(document.body.style.color, 'red');
  assert.equal(root.style.length, 0);
});

test('puts back inline styles that were there before', () => {
  document.body.style.setProperty('overflow-y', 'scroll', 'important');
  root.style.paddingRight = '5px';
  const unlock = lock();
  assert.equal(root.style.paddingRight, '20px');
  unlock();
  assert.equal(document.body.style.overflowY, 'scroll');
  assert.equal(document.body.style.getPropertyPriority('overflow-y'), 'important');
  assert.equal(root.style.paddingRight, '5px');
});

test('keeps a style that has changed during the lock', () => {
  const unlock = lock();
  document.body.style.setProperty('overflow-y', 'clip');
  unlock();
  assert.equal(document.body.style.overflowY, 'clip');
});

test('uses <html> when it has an overflow of its own', () => {
  root.style.overflowY = 'scroll';
  const unlock = lock();
  assert.equal(root.style.overflowY, 'hidden');
  assert.equal(document.body.style.overflowY, '');
  unlock();
  assert.equal(root.style.overflowY, 'scroll');
});

test('fills the space of the scrollbar', () => {
  lock();
  assert.equal(root.style.paddingRight, '15px');
  assert.equal(root.style.getPropertyValue('--scrolllock-gap'), '15px');
});

test('adds no padding when no space is lost', () => {
  scrollbar = 0;
  lock();
  assert.equal(style(root), '');
});

test('scrolls again only when all locks have ended', () => {
  const first = lock();
  const second = lock();
  first();
  first();
  assert.equal(document.body.style.overflowY, 'hidden');
  second();
  assert.equal(document.body.style.overflowY, '');
});

test('goes back to the scroll position, if the address is the same', () => {
  const calls = [];
  window.scrollTo = (options) => calls.push(options);
  size(window, { scrollX: 0, scrollY: 300 });
  lock()();
  assert.deepEqual(calls, []);

  let unlock = lock();
  size(window, { scrollY: 350 });
  unlock();
  assert.deepEqual(calls, [{ left: 0, top: 300, behavior: 'instant' }]);

  unlock = lock();
  size(window, { scrollY: 0 });
  window.history.pushState(null, '', '/cart');
  unlock();
  assert.equal(calls.length, 1);
});

test('locks a scroll area and leaves the page alone', () => {
  const main = $('#main');
  const width = 285;
  Object.defineProperty(main, 'clientWidth', { get: () => (main.style.overflowY === 'hidden' ? 300 : width) });
  const unlock = lock(main);
  assert.equal(main.style.overflowY, 'hidden');
  assert.equal(main.style.getPropertyValue('scrollbar-gutter'), 'stable');
  assert.equal(document.body.style.overflowY, '');
  assert.equal(style(root), '');
  unlock();
  assert.equal(main.style.overflowY, '');
  assert.equal(main.style.getPropertyValue('scrollbar-gutter'), '');
});

function touch(type, target, points) {
  const event = new window.Event(type, { bubbles: true, cancelable: true, composed: true });
  event.touches = points.map(([clientX, clientY]) => ({ clientX, clientY }));
  target.dispatchEvent(event);
  return event.defaultPrevented;
}
/** Moves a finger by the distances, and tells whether the swipe was stopped. */
function swipe(target, x, y) {
  touch('touchstart', target, [[100, 100]]);
  return touch('touchmove', target, [[100 + x, 100 + y]]);
}

test('stops swipes only during a lock', () => {
  assert.equal(swipe($('#text'), 0, 50), false);
  const unlock = lock();
  assert.equal(swipe($('#text'), 0, 50), true);
  unlock();
  assert.equal(swipe($('#text'), 0, 50), false);
});

test('lets a scroll area move until its end', () => {
  const popup = $('#popup');
  popup.style.overflowY = 'auto';
  size(popup, { scrollHeight: 500, clientHeight: 200, scrollTop: 0 });
  lock();
  assert.equal(swipe($('#text'), 0, -50), false);
  assert.equal(swipe($('#text'), 0, 50), true);
  assert.equal(swipe($('#text'), -50, 0), true);
  size(popup, { scrollTop: 300 });
  assert.equal(swipe($('#text'), 0, -50), true);
  assert.equal(swipe($('#text'), 0, 50), false);
});

test('knows areas that start at their end', () => {
  const popup = $('#popup');
  popup.style.cssText = 'overflow-y: auto; display: flex; flex-direction: column-reverse';
  size(popup, { scrollHeight: 500, clientHeight: 200, scrollTop: 0 });
  lock();
  assert.equal(swipe($('#text'), 0, 50), false);
  assert.equal(swipe($('#text'), 0, -50), true);

  popup.style.cssText = 'overflow-x: auto; direction: rtl';
  size(popup, { scrollWidth: 500, clientWidth: 200, scrollLeft: 0 });
  assert.equal(swipe($('#text'), 50, 0), false);
  assert.equal(swipe($('#text'), -50, 0), true);
});

test('leaves sliders, zooming and running scrolls alone', () => {
  lock();
  assert.equal(swipe($('#range'), 50, 0), false);
  const two = [
    [100, 100],
    [200, 200],
  ];
  touch('touchstart', $('#text'), two);
  assert.equal(touch('touchmove', $('#text'), two), false);
  Object.defineProperty(window, 'visualViewport', { value: { scale: 2 }, configurable: true });
  assert.equal(swipe($('#text'), 0, 50), false);
});

test('a locked area stops swipes in it, and the page still moves', () => {
  lock($('#popup'));
  assert.equal(swipe($('#text'), 0, 50), true);
  assert.equal(swipe($('#main'), 0, 50), false);
});
