import { describe, it, expect, vi } from 'vitest';
import { Compressor, loadImageAsBlob, TEST_IMAGE } from '../helpers.js';

describe('abort', () => {
  it('Aborts the compressing process before read', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      const compressor = new Compressor(image, {
        retainExif: true,
        success() {
          expect.fail('Should not succeed');
        },
        error(err) {
          expect(err.message).toBe('Aborted to read the image with FileReader.');
          resolve();
        },
      });

      compressor.abort();
    });
  });

  it('Aborts the compressing process before load', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      const compressor = new Compressor(image, {
        success() {
          expect.fail('Should not succeed');
        },
        error(err) {
          expect(err.message).toBe('Aborted to load the image.');
          resolve();
        },
      });

      compressor.abort();
    });
  });

  it('Aborts the compressing process before draw', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      new Compressor(image, {
        beforeDraw() {
          this.abort();
        },
        drew() {
          expect.fail('Should not call drew');
        },
        error(err) {
          expect(err.message).toBe('The compression process has been aborted.');
          resolve();
        },
      });
    });
  });

  it('Aborts the compressing process after drew', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      new Compressor(image, {
        drew() {
          this.abort();
        },
        success() {
          expect.fail('Should not succeed');
        },
        error(err) {
          expect(err.message).toBe('The compression process has been aborted.');
          resolve();
        },
      });
    });
  });

  it('Aborts the compressing process before output', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      new Compressor(image, {
        drew() {
          setTimeout(() => {
            this.abort();
          }, 0);
        },
        success() {
          expect.fail('Should not succeed');
        },
        error(err) {
          expect(err.message).toBe('The compression process has been aborted.');
          resolve();
        },
      });
    });
  });

  it('Is only aborted once', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      let count = 0;
      const compressor = new Compressor(image, {
        error() {
          count += 1;
          compressor.abort();
        },
      });

      compressor.abort();
      setTimeout(() => {
        expect(count).toBe(1);
        resolve();
      }, 500);
    });
  });

  it('Revokes blob URL when aborted before load', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      const compressor = new Compressor(image, {
        error() {
          expect(compressor.url).toBeNull();
          resolve();
        },
      });

      expect(compressor.url).toBeTypeOf('string');
      expect(compressor.url.startsWith('blob:')).toBe(true);
      compressor.abort();
    });
  });

  it('Revokes blob URL when aborted during draw', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      let urlBeforeAbort;

      new Compressor(image, {
        beforeDraw() {
          urlBeforeAbort = this.url;
          this.abort();
        },
        error() {
          expect(urlBeforeAbort).toBeTypeOf('string');
          expect(this.url).toBeNull();
          resolve();
        },
      });
    });
  });

  it('Revokes blob URL on successful completion', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      new Compressor(image, {
        success() {
          expect(this.url).toBeNull();
          resolve();
        },
      });
    });
  });

  it('Does nothing after the compression succeeded', async () => {
    const image = await loadImageAsBlob(TEST_IMAGE);

    return new Promise((resolve) => {
      const compressor = new Compressor(image, {
        success() {
          setTimeout(() => {
            compressor.abort();
            expect(compressor.aborted).toBe(false);
            setTimeout(resolve, 50);
          }, 0);
        },
        error() {
          expect.fail('Should not fail');
        },
      });
    });
  });

  it('Does nothing after the compression failed', async () => {
    let count = 0;

    return new Promise((resolve) => {
      const compressor = new Compressor(new Blob(['Hello, World!']), {
        error() {
          count += 1;
        },
      });

      compressor.abort();
      setTimeout(() => {
        expect(count).toBe(1);
        resolve();
      }, 50);
    });
  });

  describe('signal', () => {
    it('Aborts the compressing process when the signal aborts', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE);
      const controller = new AbortController();

      return new Promise((resolve) => {
        new Compressor(image, {
          signal: controller.signal,
          success() {
            expect.fail('Should not succeed');
          },
          error(err) {
            expect(err.message).toBe('Aborted to load the image.');
            expect(this.aborted).toBe(true);
            resolve();
          },
        });

        controller.abort();
      });
    });

    it('Aborts right away, without loading the image, when the signal has already aborted', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE);

      for (const retainExif of [false, true]) {
        let error;
        const compressor = new Compressor(image, {
          retainExif,
          signal: AbortSignal.abort(),
          success() {
            expect.fail('Should not succeed');
          },
          error(err) {
            error = err;
          },
        });

        expect(error?.message).toBe('The compression process has been aborted.');
        expect(compressor.aborted).toBe(true);
        expect(compressor.url).toBeNull();
        expect(compressor.reader).toBeUndefined();
      }
    });

    it('Stops listening to the signal once settled', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE);
      const controller = new AbortController();
      const removeEventListener = vi.spyOn(controller.signal, 'removeEventListener');

      return new Promise((resolve) => {
        new Compressor(image, {
          signal: controller.signal,
          success() {
            expect(removeEventListener).toHaveBeenCalledWith('abort', expect.any(Function));
            resolve();
          },
        });
      });
    });
  });
});
