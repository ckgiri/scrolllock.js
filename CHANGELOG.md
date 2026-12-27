# Changelog

## 1.0.0 (2026-12-27)

First release.

- `lockScroll()` stops the page from scrolling and returns a function that ends the lock.
- Several locks can be active. The page scrolls again when all of them have ended.
- The layout does not jump when the scrollbar goes. `--scrolllock-gap` tells fixed elements its width.
- Swipes are stopped too, for Safari on iPhones and iPads. Scroll areas, sliders and zooming still work.
- `lockScroll(element)` locks a scroll area instead of the page.
