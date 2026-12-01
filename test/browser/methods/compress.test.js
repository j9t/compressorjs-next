import { describe, it, expect } from 'vitest';
import { Compressor, loadImageAsBlob, TEST_IMAGE } from '../helpers.js';

describe('compress', () => {
  it('Is a static method', () => {
    expect(Compressor.compress).toBeTypeOf('function');
  });

  it('Resolves with the compressed image', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);
    const result = await Compressor.compress(image, { quality: 0.6 });

    expect(result).toBeInstanceOf(File);
    expect(result.type).toBe('image/jpeg');
    expect(result.size).toBeLessThan(image.size);
  });

  it('Rejects with the compression error', async () => {
    await expect(Compressor.compress(new Blob(['Hello, World!'])))
      .rejects.toThrow('The first argument must be an image File or Blob object.');
  });

  it('Still calls the `success` hook', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);
    let hookResult;
    let hookContext;
    const result = await Compressor.compress(image, {
      success(file) {
        hookResult = file;
        hookContext = this;
      },
    });

    expect(hookResult).toBe(result);
    expect(hookContext).toBeInstanceOf(Compressor);
  });

  it('Still calls the `error` hook', async () => {
    let hookError;
    const promise = Compressor.compress(new Blob(['Hello, World!']), {
      error(err) {
        hookError = err;
      },
    });

    await expect(promise).rejects.toBe(hookError);
    expect(hookError).toBeInstanceOf(Error);
  });

  it('Still calls `success` and `error` hooks set as defaults', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);
    const calls = [];

    Compressor.setDefaults({
      success() {
        calls.push('success');
      },
      error() {
        calls.push('error');
      },
    });

    try {
      await Compressor.compress(image);
      await Compressor.compress(new Blob(['Hello, World!'])).catch(() => {});
      expect(calls).toEqual(['success', 'error']);
    } finally {
      Compressor.setDefaults({ success: null, error: null });
    }
  });

  it('Rejects when a hook throws', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    await expect(Compressor.compress(image, {
      beforeDraw() {
        throw new Error('Hook failure');
      },
    })).rejects.toThrow('Hook failure');
  });

  it('Accepts `null` options', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);
    const errors = [];
    const onError = (event) => {
      errors.push(event.error);
      event.preventDefault();
    };

    window.addEventListener('error', onError);

    try {
      const result = await Compressor.compress(image, null);

      // Lets an error thrown after settling surface first
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(result.type).toBe('image/jpeg');
      expect(errors).toEqual([]);
    } finally {
      window.removeEventListener('error', onError);
    }
  });

  it('Rejects when the signal aborts', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);
    const controller = new AbortController();
    const promise = Compressor.compress(image, { signal: controller.signal });

    controller.abort();
    await expect(promise).rejects.toThrow('Aborted to load the image.');
  });
});
