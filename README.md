<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ckgiri/scrolllock.js/main/assets/logo-dark.svg">
  <img src="https://raw.githubusercontent.com/ckgiri/scrolllock.js/main/assets/logo.svg" alt="scrolllock.js logo" width="96" height="96">
</picture>

# scrolllock.js

### Stop the page from scrolling behind popups

Also on iPhones, and without a jump when the scrollbar goes.<br>
Any framework, zero dependencies, 1.1 kB.

[![npm version](https://img.shields.io/npm/v/scrolllock.js?color=cb3837&logo=npm)](https://www.npmjs.com/package/scrolllock.js)
[![CI](https://github.com/ckgiri/scrolllock.js/actions/workflows/ci.yml/badge.svg)](https://github.com/ckgiri/scrolllock.js/actions/workflows/ci.yml)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

**[Try the demo](https://ckgiri.github.io/scrolllock.js/)** · [Quick start](#-quick-start) · [Usage](#-usage) · [Frameworks](#-frameworks) · [FAQ](#-faq)

</div>

---

## 🚀 Quick start

```sh
npm install scrolllock.js
```

The name has three l's: scroll + lock.

```js
import { lockScroll } from 'scrolllock.js';

const unlock = lockScroll(); // when the popup opens
unlock(); // when it closes
```

Without a bundler:

```html
<script type="module">
  import { lockScroll } from 'https://cdn.jsdelivr.net/npm/scrolllock.js@1/dist/index.js';
</script>
```

## 🔎 Details it takes care of

- **iPhones and iPads:** Safari does not always respect `overflow: hidden`, so swipes on the page are stopped too.
- **Scroll areas in the popup:** they work without any setting, also sideways ones and chats that start at the bottom.
- **No jump:** the space of the scrollbar is filled while it is hidden, and sticky headers stay in place.
- **Several popups:** the page scrolls again when the last lock has ended, in any order.
- **Keyboard on phones:** if it has moved the page, the page goes back to where it was.
- **Zooming and sliders:** two fingers and `<input type="range">` still work.
- **Your styles:** inline styles that were there before come back, and `!important` rules in your CSS are no problem.

## 📖 Usage

### `lockScroll()`

Locks the page and returns a function that ends this lock. Calling that function twice does no harm.

### `lockScroll(element)`

Locks a scroll area instead of the page:

```js
const unlock = lockScroll(document.querySelector('.messages'));
```

### With a `<dialog>`

The page behind a dialog scrolls by default. The `close` event also covers the Escape key:

```js
function open(dialog) {
  dialog.showModal();
  dialog.addEventListener('close', lockScroll(), { once: true });
}
```

### Fixed elements at the right edge

A fixed header or button moves a little when the scrollbar goes. During the lock, `--scrolllock-gap` has the width of the scrollbar:

```css
.header {
  position: fixed;
  inset: 0 0 auto;
  padding-right: var(--scrolllock-gap, 0px);
}
```

## 🧩 Frameworks

### React

```jsx
useEffect(() => {
  if (open) return lockScroll();
}, [open]);
```

### Vue

```js
watch(open, (isOpen, _, onCleanup) => {
  if (isOpen) onCleanup(lockScroll());
});
```

Use it in a component that stays on the page, or end the lock in `onBeforeUnmount`.

### Svelte

```svelte
{#if open}
  <div class="popup" {@attach () => lockScroll()}>…</div>
{/if}
```

## ❓ FAQ

<details>
<summary><b>The page still scrolls. Why?</b></summary>

Probably another element scrolls instead of the page, often `<body>` with a fixed height or a `<main>`. Pass it: `lockScroll(document.querySelector('main'))`.

</details>

<details>
<summary><b>Is <code>overflow: hidden</code> enough?</b></summary>

On computers and Android, often yes: `html:has(dialog[open]) { overflow: hidden; scrollbar-gutter: stable; }`. It leaves an empty strip where the scrollbar was, and Safari on iPhones may still scroll the page.

</details>

<details>
<summary><b>Can my code still scroll the page?</b></summary>

Yes, `scrollTo` works during a lock. When the lock ends, the page goes back to its former position, except when the address has changed in the meantime.

</details>

<details>
<summary><b>What about iframes in the popup?</b></summary>

They scroll as usual. Pages cannot see swipes inside an iframe, so its content decides what they do.

</details>

<details>
<summary><b>Can I use it with server rendering?</b></summary>

Yes. The import does nothing on its own. Call `lockScroll` only in the browser.

</details>

<details>
<summary><b>Which browsers does it support?</b></summary>

Chrome and Edge 85, Firefox 79, Safari 15.4 and newer.

</details>

## 🤝 Contributing

Phones on which the page still scrolls are the most useful reports. See [CONTRIBUTING.md](CONTRIBUTING.md).

## 💖 Sponsors

scrolllock.js is free and MIT-licensed. If it helps you, please consider [sponsoring](https://github.com/sponsors/ckgiri).

## 📄 License

[MIT](LICENSE)
