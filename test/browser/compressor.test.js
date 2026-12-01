import { describe, it, expect } from 'vitest';
import { Compressor, loadImageAsBlob, TEST_IMAGE } from './helpers.js';

describe('Compressor', () => {
  it('Is a class (function)', () => {
    expect(Compressor).toBeTypeOf('function');
  });

  it('Throws an error when the first argument is not an image File or Blob object', () => {
    return new Promise((resolve) => {
      new Compressor(new Blob(['Hello, World!']), {
        error(err) {
          expect(err.message).toBe('The first argument must be an image File or Blob object.');
          resolve();
        },
      });
    });
  });

  it('Throws an error when the first argument is not a valid image File or Blob object', () => {
    return new Promise((resolve) => {
      new Compressor(new Blob(['Hello, World!'], { type: 'image/jpeg' }), {
        error(err) {
          expect(err.message).toBe('Failed to load the image.');
          resolve();
        },
      });
    });
  });

  it('Throws an error when it fails to read the image with FileReader', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      const compressor = new Compressor(image, {
        retainExif: true,
        error(err) {
          expect(err.message).toBe('Failed to read the image with FileReader.');
          resolve();
        },
      });

      compressor.reader.onload = null;
      compressor.reader.onerror();
    });
  });

  it('Throws an error when it fails to load the image', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      const compressor = new Compressor(image, {
        error(err) {
          expect(err.message).toBe('Failed to load the image.');
          resolve();
        },
      });

      compressor.image.onload = null;
      compressor.image.onerror();
    });
  });

  it('Works when the `canvas.toBlob` function does not output any blob object', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      new Compressor(image, {
        drew(context, canvas) {
          canvas.toBlob = (callback) => {
            callback(null);
          };
        },
        success(result) {
          expect(result).toBe(image);
          resolve();
        },
      });
    });
  });
});
