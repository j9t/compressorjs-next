import { describe, it, expect } from 'vitest';
import { Compressor, loadImageAsBlob, compress, TEST_IMAGE, TEST_IMAGE_PNG } from './helpers.js';

// WebKit (Safari) does not support WebP encoding via `canvas.toBlob()`
// @@ Revisit when WebKit adds WebP encoding support
const isWebKit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);

describe('output options', () => {
  describe('mimeType', () => {
    it('Is `auto` by default', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE);
      const compressor = new Compressor(image);

      expect(compressor.options.mimeType).toBe('auto');
    });

    it.skipIf(isWebKit)('Matches the given MIME type', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE);
      image.name = 'test.jpg';

      const mimeType = 'image/webp';

      return new Promise((resolve) => {
        const compressor = new Compressor(image, {
          mimeType,
          success(result) {
            expect(result.type).toBe(mimeType);
            resolve();
          },
        });

        expect(compressor.options.mimeType).toBe(mimeType);
      });
    });
  });

  describe('file name', () => {
    it('Keeps the name when the type does not change', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE);
      const { result } = await compress(new File([image], 'photo.jpg', { type: image.type }), { strict: false });

      expect(result.name).toBe('photo.jpg');
    });

    it('Replaces the extension to match the output type', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE_PNG);
      const { result } = await compress(new File([image], 'photo.png', { type: image.type }), { mimeType: 'image/jpeg' });

      expect(result.name).toBe('photo.jpg');
    });

    it('Appends an extension to an extensionless name when the type changes', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE_PNG);
      const { result } = await compress(new File([image], 'photo', { type: image.type }), { mimeType: 'image/jpeg' });

      expect(result.name).toBe('photo.jpg');
    });
  });

  describe('quality', () => {
    it('Is `0.8` by default', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE);
      const compressor = new Compressor(image);

      expect(compressor.options.quality).toBe(0.8);
    });

    it('Changes the size of the output image', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE);

      const { result: result06 } = await compress(image, { quality: 0.6 });
      expect(result06.size).toBeLessThan(image.size);

      const { result: result04 } = await compress(image, { quality: 0.4 });
      expect(result04.size).toBeLessThan(result06.size);

      const { result: result02 } = await compress(image, { quality: 0.2 });
      expect(result02.size).toBeLessThan(result04.size);
    });
  });

  describe('convertSize', () => {
    it('Does not convert when file size is below `convertSize`', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE_PNG);
      const compressor = new Compressor(image, { convertTypes: ['image/png'] });
      const { result } = await compress(image, { convertTypes: ['image/png'] });

      expect(image.size).toBeLessThan(compressor.options.convertSize);
      expect(image.type).toBe('image/png');
      expect(result.type).toBe('image/png');
    });

    it('Converts the image from PNG to JPEG', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE_PNG);
      const { result } = await compress(image, { convertTypes: ['image/png'], convertSize: 0 });

      expect(image.type).toBe('image/png');
      expect(result.type).toBe('image/jpeg');
    });
  });

  describe('convertTypes', () => {
    it('Defaults to an empty array', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE_PNG);
      const compressor = new Compressor(image);

      expect(compressor.options.convertTypes).toEqual([]);
    });

    it('Converts the image from PNG to JPEG', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE_PNG);
      const compressor = new Compressor(image, { convertTypes: ['image/png'], convertSize: 0 });

      expect(compressor.options.convertTypes).toEqual(['image/png']);

      const { result } = await compress(image, { convertTypes: ['image/png'], convertSize: 0 });

      expect(image.type).toBe('image/png');
      expect(result.type).toBe('image/jpeg');
    });

    it('Does not convert the image from PNG to JPEG', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE_PNG);
      const { result } = await compress(image, { convertTypes: [], convertSize: 0 });

      expect(image.type).toBe('image/png');
      expect(result.type).toBe('image/png');
    });

    it('Does not convert when `mimeType` is explicitly set', async () => {
      const image = await loadImageAsBlob(TEST_IMAGE_PNG);
      const { result } = await compress(image, {
        mimeType: 'image/png',
        convertTypes: ['image/png'],
        convertSize: 0,
      });

      expect(image.type).toBe('image/png');
      expect(result.type).toBe('image/png');
    });
  });
});
