// Run with `node --test scripts/check-macbook-video.cjs`.
// Exercise the sprite-sheet canvas controller with controlled image loading.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const source = ts.transpileModule(readFileSync(resolve(__dirname,
  '../app/services/custom-video-platform/macbookVideo.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

function setup(isSmall = true) {
  const frames = new Map();
  const draws = [];
  const ready = [];
  const images = [];
  let nextId = 0;

  class MockImage {
    constructor() {
      this.onload = null;
      this.onerror = null;
      this._src = '';
      images.push(this);
    }
    set src(value) { this._src = value; }
    get src() { return this._src; }
    decode() { return Promise.resolve(); }
  }

  const ctx = {
    clearRect() {},
    drawImage(img, sx, sy, sw, sh) {
      draws.push({ src: img.src, sx, sy, sw, sh });
    },
  };

  const canvas = {
    width: 0,
    height: 0,
    setAttribute() {},
    remove() {},
    getContext() { return ctx; },
  };

  const context = {
    exports: {},
    Image: MockImage,
    document: { createElement: () => canvas },
    window: { matchMedia: query => ({ matches: isSmall && query === '(width < 500px)' }) },
    requestAnimationFrame(callback) { frames.set(++nextId, callback); return nextId; },
    cancelAnimationFrame(id) { frames.delete(id); },
  };

  vm.runInNewContext(source, context);
  const controls = context.exports.mountMacbookVideo({ appendChild() {} }, value => ready.push(value));

  const tick = () => {
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach(callback => callback());
  };

  const loadSheet = async (index) => {
    images[index].onload?.();
    await Promise.resolve();
  };

  return { controls, draws, ready, images, frames, tick, loadSheet };
}

test('loads first sheet, draws initial pose, and reports ready immediately', async () => {
  const h = setup(true);
  await h.loadSheet(0);
  h.tick();
  assert.equal(h.draws.length, 1);
  assert.equal(h.draws[0].sx, 16);
  assert.equal(h.draws[0].sy, 112);
  assert.deepEqual(h.ready, [true]);
});

test('scrubs directly to target frame across sheets and reverses cleanly', async () => {
  const h = setup(true);
  for (let i = 0; i < h.images.length; i++) await h.loadSheet(i);
  h.tick();
  h.controls.setScrollProgress(1, 1);
  h.tick();
  h.controls.setScrollProgress(0, 0);
  h.tick();
  assert.match(h.draws[1].src, /small-22\.webp$/);
  assert.match(h.draws[2].src, /small-00\.webp$/);
  assert.equal(h.draws[2].sx, 16);
  assert.equal(h.draws[2].sy, 112);
});

test('falls back cleanly when all sprite sheets fail to load', () => {
  const h = setup(true);
  for (const img of h.images) img.onerror?.();
  assert.deepEqual(h.ready, [false]);
});

test('disposing cancels pending animation frames', async () => {
  const h = setup(true);
  await h.loadSheet(0);
  h.controls.setScrollProgress(0.5, 0);
  h.controls.dispose();
  h.tick();
  assert.equal(h.frames.size, 0);
  assert.equal(h.draws.length, 0);
});
