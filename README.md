# dsh-client-ui-read-animated-image

dsh-client-ui-read-animated-image renders the Web GUI row for the
`read_animated_image` tool. Reading an animated image in the Web GUI then shows
its contact sheet as an image card you can expand and preview inline.

## What you get

In the Web GUI's tool-call list, a `read_animated_image` call appears as its
own row. Collapsed, the row shows the source file as a link you can open.
Expanded, it shows the contact sheet as an image card with its dimensions and
size, and a preview you can open inline.

## Installation

dsh-client-ui-read-animated-image is an out-of-tree plugin for a dsh profile.
Install it with the dsh plugin command:

```sh
dsh plugin --profile <name> add dsh-client-ui-read-animated-image
```

It renders calls to the `read_animated_image` tool, so install it together
with `dsh-read-animated-image`. The plugin carries no configuration of its own.

## Build

```sh
pnpm install
pnpm run build
pnpm run lint      # eslint src/ test/
pnpm run selftest  # derivation and bundle-shape checks
```
