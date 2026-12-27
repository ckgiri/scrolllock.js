# Contributing to scrolllock.js

Thanks for helping. Small, focused pull requests are the easiest to review.

## Good first contributions

- **A page or a phone where the lock fails.** Reduce it to the smallest HTML that shows the problem, and name the device and the browser version.

## How it works

Everything is in [src/index.ts](src/index.ts). The lock sets `overflow: hidden` on the element that scrolls the page, and a padding as wide as the scrollbar that has gone. Safari on iPhones needs more, so a `touchmove` listener stops each swipe that no scroll area can use.

The package must load without a page, for server rendering.

## Setup

```sh
git clone https://github.com/ckgiri/scrolllock.js.git
cd scrolllock.js
npm install
npm test
```

Node 22 or newer is recommended for development.

## Checks

`npm run check` runs lint, formatting, types, tests with coverage, and package checks. Run `npm run format` to fix formatting.

The tests send made-up events, and there is no layout in them. After changes, also try mouse wheel, keyboard and swipes in a real browser with `npm run demo`, best on an iPhone.

## Releasing

1. Update the version in `package.json` and add a section to `CHANGELOG.md`.
2. Commit, then push a tag such as `v1.0.1`. The release workflow publishes to npm and creates the GitHub release.
