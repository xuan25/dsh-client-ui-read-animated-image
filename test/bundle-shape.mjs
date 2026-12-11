// Self-test: lib/client.js must keep the window.__ModuleLoader__ wrapper
// shape the host scans, must expose the apply + inject contract through a
// stand-in loader, must register the row with the keyed-slot contract (no
// child slot) under the plugin's own locale namespace, must register the
// zh/en dictionaries (host read-image wording plus this row's own title) as
// owned effects, must externalize react and the host primitives seed (never
// bundle them), and the shipped bytes must stay ASCII.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const text = await readFile(new URL('../lib/client.js', import.meta.url), 'utf8');

// ASCII: reject any code point above 127.
assert.ok(!/[^\x00-\x7F]/.test(text), 'bundle must be ASCII-only');
assert.ok(text.startsWith('window.__ModuleLoader__.load({'), 'wrapper head');
assert.ok(text.includes('id: "dsh-client-ui-read-animated-image"'), 'bundle id');
assert.ok(text.includes('factory: (require) => {'), 'factory shape');
assert.ok(text.includes('return module.exports;'), 'factory return');

// Externalized seeds: react, jsx-runtime, and the host primitives chrome
// seed must stay requires, never inlined into the bundle.
assert.ok(text.includes('require("react")'), 'react externalized');
assert.ok(text.includes('require("react/jsx-runtime")'), 'jsx-runtime externalized');
assert.ok(
  text.includes('require("@deepseek-ai/dsh-client-ui-primitives")'),
  'primitives seed externalized',
);

// Load the bundle through a minimal __ModuleLoader__ stand-in and assert the
// exported contract the host expects.
let def;
const standInWindow = {
  __ModuleLoader__: {
    load(value) {
      def = value;
    },
  },
};
new Function('window', text)(standInWindow);
assert.ok(def, 'loader received the bundle');
assert.equal(def.id, 'dsh-client-ui-read-animated-image');
const standInRequire = (id) => {
  if (id === 'react' || id === 'react/jsx-runtime') return {};
  if (id === '@deepseek-ai/dsh-client-ui-primitives') {
    // The row component is never rendered here, so no-op stand-ins suffice
    // for every consumed glyph/chrome component.
    const noop = () => null;
    return {
      DisclosureRow: noop,
      IconBrowseOutlineRegular: noop,
      IconInspectOutlineRegular: noop,
      TextShimmer: noop,
      DraggableImage: noop,
      ImageLightbox: noop,
    };
  }
  throw new Error(`unexpected require: ${id}`);
};
const mod = def.factory(standInRequire);
assert.equal(typeof mod.apply, 'function', 'apply export');
assert.deepEqual(mod.inject, ['slots', 'locale', 'fileDrag'], 'inject export');

// Registration contract: apply(ctx) must inject the keyed toolview slot and
// register the row under the tool name, with no child slot declared.
const injects = [];
const registrations = [];
const localeRegs = [];
const effectDisposers = [];
const standInCtx = {
  slots: {
    inject(slot, factory) {
      injects.push(slot);
      return factory();
    },
    register(spec, component) {
      registrations.push({ spec, component });
      return {};
    },
  },
  locale: {
    register(ns, locale, dict) {
      localeRegs.push({ ns, locale, dict });
      return () => {};
    },
  },
  fileDrag: {
    actions: {},
  },
  effect(run) {
    effectDisposers.push(run());
  },
};
mod.apply(standInCtx);
assert.deepEqual(injects, ['tool.call.toolview'], 'slot injection');
assert.equal(registrations.length, 1, 'one registration');
const { spec, component } = registrations[0];
assert.equal(spec.name, 'tool.call.toolview', 'registration slot name');
assert.equal(spec.key, 'read_animated_image', 'registration key');
assert.equal(spec.locale, 'read-animated-image', 'registration locale namespace');
assert.equal(spec.children, undefined, 'no child slot declared');
assert.equal(typeof component, 'function', 'row component');

// Locale contract: the row is registered under the plugin's own namespace, and
// apply registers zh + en dictionaries for it as owned effects, with
// identical key sets so neither baseline locale leaves a key unresolved. The
// dictionaries carry the host read-image row and gallery wording verbatim
// (plus this plugin's own row title); the earlier streaming-status keys are
// gone, since the host-aligned row never renders them.
assert.equal(localeRegs.length, 2, 'two locale dictionaries');
assert.deepEqual(
  localeRegs.map((r) => r.ns),
  ['read-animated-image', 'read-animated-image'],
  'locale namespace',
);
const byLocale = Object.fromEntries(localeRegs.map((r) => [r.locale, r]));
assert.ok(byLocale.zh && byLocale.en, 'zh and en baselines registered');
assert.deepEqual(
  Object.keys(byLocale.zh.dict).sort(),
  Object.keys(byLocale.en.dict).sort(),
  'identical baseline key sets',
);
assert.equal(effectDisposers.length, 2, 'two owned effects');
assert.ok(
  effectDisposers.every((d) => typeof d === 'function'),
  'effects capture disposers',
);

// Copied host wording must be present in both baselines; the row title is
// this plugin's own (the host's generic read-image title would be a semantic
// error for an animated-image row).
const COPIED_KEYS = [
  'row.running',
  'row.preparing',
  'row.failed',
  'row.stopped',
  'row.output',
  'row.inspect',
  'row.imageSize',
  'row.imageSizeDownscaled',
  'image.label',
  'image.openOriginal',
  'image.openOriginalLabel',
  'image.loading',
  'image.loadFailed',
  'image.preview',
  'image.closePreview',
];
for (const key of COPIED_KEYS) {
  assert.ok(byLocale.zh.dict[key], `zh carries ${key}`);
  assert.ok(byLocale.en.dict[key], `en carries ${key}`);
}
assert.ok(byLocale.zh.dict['row.title'], 'zh row title');
assert.ok(byLocale.en.dict['row.title'], 'en row title');
for (const dropped of [
  'row.working',
  'row.error',
  'row.notRenderable',
  'row.unavailable',
  'row.loading',
  'row.contactSheet',
]) {
  assert.equal(byLocale.zh.dict[dropped], undefined, `zh dropped ${dropped}`);
  assert.equal(byLocale.en.dict[dropped], undefined, `en dropped ${dropped}`);
}

console.log('bundle-shape: ok');