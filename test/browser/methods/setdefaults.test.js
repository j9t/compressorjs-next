import { describe, it, expect } from 'vitest';
import { Compressor, loadImageAsBlob, TEST_IMAGE_PNG } from '../helpers.js';

describe('setDefaults', () => {
  it('Is a static method', () => {
    expect(Compressor.setDefaults).toBeTypeOf('function');
  });

  it('Changes the global default options', async () => {
    Compressor.setDefaults({
      strict: false,
    });

    const image = await loadImageAsBlob(TEST_IMAGE_PNG);

    return new Promise((resolve) => {
      new Compressor(image, {
        quality: 1,
        success(result) {
          expect(result).not.toBe(image);
          Compressor.setDefaults({
            strict: true,
          });
          resolve();
        },
      });
    });
  });

  it('Keeps a default `mimeType` from being overridden by `convertSize`', async () => {
    Compressor.setDefaults({
      mimeType: 'image/png',
    });

    const image = await loadImageAsBlob(TEST_IMAGE_PNG);

    return new Promise((resolve) => {
      new Compressor(image, {
        convertTypes: ['image/png'],
        convertSize: 0,
        success(result) {
          expect(result.type).toBe('image/png');
          resolve();
        },
        error(err) {
          throw err;
        },
      });
    }).finally(() => {
      Compressor.setDefaults({
        mimeType: 'auto',
      });
    });
  });
});
