import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const MINIFIED = 'compressorjs-next/dist/compressor.esm.min.js';

// Guards the package entry points, which the test suite proper cannot reach:
// it runs in the browser against `src`, not against the built package
describe('package entry points', () => {
  it('Exposes the class as the default ESM export', async () => {
    const { default: Compressor } = await import('compressorjs-next');

    assert.equal(typeof Compressor, 'function');
    assert.equal(Compressor.name, 'Compressor');
    assert.equal(typeof Compressor.setDefaults, 'function');
  });

  it('Does not resolve through require(), as the package is ESM-only', () => {
    assert.throws(
      () => require('compressorjs-next'),
      /ERR_PACKAGE_PATH_NOT_EXPORTED/,
    );
  });

  it('Imports cleanly outside the browser', async () => {
    // The module must not touch `window` at load time
    const { default: Compressor } = await import('compressorjs-next');

    assert.doesNotThrow(() => Compressor.setDefaults({ quality: 0.8 }));
  });

  it('Reports a missing browser environment through the error hook', async () => {
    const { default: Compressor } = await import('compressorjs-next');
    let error;

    assert.doesNotThrow(() => new Compressor(new Blob([], { type: 'image/png' }), {
      error(err) {
        error = err;
      },
    }));
    assert.equal(error?.message, 'The current browser does not support image compression.');
  });

  it('Rejects from `compress()` outside the browser', async () => {
    const { default: Compressor } = await import('compressorjs-next');

    await assert.rejects(
      () => Compressor.compress(new Blob([], { type: 'image/png' })),
      /does not support image compression/,
    );
  });

  it('Exposes the minified build, which the README documents', async () => {
    const { default: Compressor } = await import(MINIFIED);

    assert.equal(typeof Compressor, 'function');
    assert.equal(typeof Compressor.setDefaults, 'function');
  });

  it('Does not expose undeclared subpaths', async () => {
    await assert.rejects(
      () => import('compressorjs-next/src/index.js'),
      /ERR_PACKAGE_PATH_NOT_EXPORTED/,
    );
  });
});
