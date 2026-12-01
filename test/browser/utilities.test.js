import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  utilities,
  loadImageAsBlob,
  TEST_IMAGE,
  buildJpeg,
  jpegSegment,
  exifPayload,
  xmpPayload,
  readOrientation,
} from './helpers.js';

const {
  isPositiveNumber,
  isImageType,
  imageTypeToExtension,
  isCanvasReliable,
  resetCanvasReliableCache,
  resetOrientation,
  normalizeDecimalNumber,
  getAdjustedSizes,
  getExif,
  insertExif,
  stripExif,
  uint8ArrayToBlob,
} = utilities;

describe('utilities', () => {
  describe('isPositiveNumber', () => {
    it('Returns true for positive numbers', () => {
      expect(isPositiveNumber(1)).toBe(true);
      expect(isPositiveNumber(0.5)).toBe(true);
      expect(isPositiveNumber(100)).toBe(true);
    });

    it('Returns false for zero', () => {
      expect(isPositiveNumber(0)).toBe(false);
    });

    it('Returns false for negative numbers', () => {
      expect(isPositiveNumber(-1)).toBe(false);
      expect(isPositiveNumber(-0.5)).toBe(false);
    });

    it('Returns false for Infinity', () => {
      expect(isPositiveNumber(Infinity)).toBe(false);
    });

    it('Returns false for null and undefined', () => {
      expect(isPositiveNumber(null)).toBe(false);
      expect(isPositiveNumber(undefined)).toBe(false);
      expect(isPositiveNumber(NaN)).toBe(false);
    });
  });

  describe('isImageType', () => {
    it('Returns true for valid image MIME types', () => {
      expect(isImageType('image/jpeg')).toBe(true);
      expect(isImageType('image/png')).toBe(true);
      expect(isImageType('image/webp')).toBe(true);
      expect(isImageType('image/gif')).toBe(true);
    });

    it('Returns false for non-image MIME types', () => {
      expect(isImageType('text/plain')).toBe(false);
      expect(isImageType('application/json')).toBe(false);
      expect(isImageType('video/mp4')).toBe(false);
    });

    it('Returns false for invalid values', () => {
      expect(isImageType('')).toBe(false);
      expect(isImageType('image')).toBe(false);
      expect(isImageType(null)).toBe(false);
    });
  });

  describe('imageTypeToExtension', () => {
    it('Converts image/jpeg to .jpg', () => {
      expect(imageTypeToExtension('image/jpeg')).toBe('.jpg');
    });

    it('Converts image/png to .png', () => {
      expect(imageTypeToExtension('image/png')).toBe('.png');
    });

    it('Converts image/webp to .webp', () => {
      expect(imageTypeToExtension('image/webp')).toBe('.webp');
    });

    it('Returns empty extension for invalid types', () => {
      expect(imageTypeToExtension('text/plain')).toBe('.');
      expect(imageTypeToExtension('')).toBe('.');
    });
  });

  describe('resetOrientation', () => {
    it('Returns undefined for non-JPEG data', () => {
      const buffer = new Uint8Array([0x89, 0x50, 0x4E, 0x47]).buffer; // PNG signature

      expect(resetOrientation(buffer)).toBeUndefined();
    });

    it('Returns the original orientation and resets it to 1', () => {
      const buffer = buildJpeg([jpegSegment(0xE1, exifPayload(6))]);

      expect(resetOrientation(buffer)).toBe(6);
      expect(readOrientation(getExif(buffer))).toBe(1);
    });

    it('Resets the orientation when an XMP APP1 segment comes first', () => {
      const buffer = buildJpeg([
        jpegSegment(0xE1, xmpPayload()),
        jpegSegment(0xE1, exifPayload(6)),
      ]);

      expect(resetOrientation(buffer)).toBe(6);
      expect(readOrientation(getExif(buffer))).toBe(1);
    });

    it('Resets the orientation when an earlier segment’s payload contains FF E1', () => {
      const buffer = buildJpeg([
        jpegSegment(0xE2, [0x49, 0x43, 0x43, 0x00, 0xFF, 0xE1, 0x00, 0x20]),
        jpegSegment(0xE1, exifPayload(6)),
      ]);

      expect(resetOrientation(buffer)).toBe(6);
      expect(readOrientation(getExif(buffer))).toBe(1);
    });

    it('Resets the orientation when `0xFF` fill bytes precede the marker', () => {
      const buffer = buildJpeg([
        Uint8Array.from([0xFF, 0xFF]),
        jpegSegment(0xE1, exifPayload(6)),
      ]);

      expect(resetOrientation(buffer)).toBe(6);
      expect(readOrientation(getExif(buffer))).toBe(1);
    });

    it('Resets the orientation past a standalone marker carrying no length', () => {
      const buffer = buildJpeg([
        Uint8Array.from([0xFF, 0x01]), // TEM
        jpegSegment(0xE1, exifPayload(6)),
      ]);

      expect(resetOrientation(buffer)).toBe(6);
      expect(readOrientation(getExif(buffer))).toBe(1);
    });

    it('Returns undefined for a JPEG without EXIF', () => {
      const buffer = buildJpeg([jpegSegment(0xE0, [0x4A, 0x46, 0x49, 0x46, 0x00])]);

      expect(resetOrientation(buffer)).toBeUndefined();
    });

    it('Does not mistake FF E1 in the scan data for an EXIF segment', () => {
      const buffer = buildJpeg([jpegSegment(0xE0, [0x4A, 0x46, 0x49, 0x46, 0x00])]);
      const uint8 = new Uint8Array(buffer);

      uint8[uint8.length - 4] = 0xFF;
      uint8[uint8.length - 3] = 0xE1;

      expect(resetOrientation(buffer)).toBeUndefined();
    });
  });

  describe('normalizeDecimalNumber', () => {
    it('Returns the value unchanged for normal numbers', () => {
      expect(normalizeDecimalNumber(1.5)).toBe(1.5);
      expect(normalizeDecimalNumber(100)).toBe(100);
    });

    it('Normalizes floating point errors', () => {
      // 0.1 + 0.2 = 0.30000000000000004 in JavaScript
      const value = 0.30000000000000004;
      const result = normalizeDecimalNumber(value);

      expect(result).toBe(0.3);
    });
  });

  describe('getAdjustedSizes', () => {
    it('Returns original sizes when type is none and both dimensions valid', () => {
      const result = getAdjustedSizes({ aspectRatio: 2, width: 200, height: 100 }, 'none');

      expect(result.width).toBe(200);
      expect(result.height).toBe(100);
    });

    it('Calculates height from width when only width is provided', () => {
      const result = getAdjustedSizes({ aspectRatio: 2, width: 200, height: undefined });

      expect(result.width).toBe(200);
      expect(result.height).toBe(100);
    });

    it('Calculates width from height when only height is provided', () => {
      const result = getAdjustedSizes({ aspectRatio: 2, width: undefined, height: 100 });

      expect(result.width).toBe(200);
      expect(result.height).toBe(100);
    });

    it('Contains within bounds for contain type', () => {
      const result = getAdjustedSizes({ aspectRatio: 2, width: 100, height: 100 }, 'contain');

      expect(result.width).toBe(100);
      expect(result.height).toBe(50);
    });

    it('Covers bounds for cover type', () => {
      const result = getAdjustedSizes({ aspectRatio: 2, width: 100, height: 100 }, 'cover');

      expect(result.width).toBe(200);
      expect(result.height).toBe(100);
    });
  });

  describe('getExif', () => {
    it('Returns empty bytes for non-JPEG data', () => {
      const buffer = new Uint8Array([0x89, 0x50, 0x4E, 0x47]).buffer; // PNG signature
      const result = getExif(buffer);

      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(0);
    });

    it('Does not read past a truncated JPEG ending in fill bytes', () => {
      const buffer = Uint8Array.from([0xFF, 0xD8, 0xFF, 0xFF, 0xFF, 0xFF]).buffer;

      expect(() => getExif(buffer)).not.toThrow();
      expect(getExif(buffer).length).toBe(0);
    });

    it('Returns empty bytes for a JPEG without EXIF', () => {
      const result = getExif(buildJpeg([jpegSegment(0xE0, [0x00, 0x00])]));

      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(0);
    });

    it('Returns every APP1 segment, markers included', () => {
      const exif = jpegSegment(0xE1, exifPayload(6));
      const xmp = jpegSegment(0xE1, xmpPayload());
      const result = getExif(buildJpeg([xmp, exif]));

      expect([...result]).toEqual([...xmp, ...exif]);
    });
  });

  describe('insertExif', () => {
    it('Replaces a leading APP0 segment with the EXIF', () => {
      const app0 = jpegSegment(0xE0, [0x00, 0x00]);
      const exif = jpegSegment(0xE1, exifPayload(1));
      const result = insertExif(buildJpeg([app0]), exif);

      expect([...result]).toEqual([...new Uint8Array(buildJpeg([exif]))]);
    });

    it('Inserts the EXIF after SOI when there is no APP0 segment', () => {
      const dqt = jpegSegment(0xDB, [0x00, 0x00]);
      const exif = jpegSegment(0xE1, exifPayload(1));
      const result = insertExif(buildJpeg([dqt]), exif);

      expect([...result]).toEqual([...new Uint8Array(buildJpeg([exif, dqt]))]);
    });

    it('Replaces APP1 segments already in the data', () => {
      const dqt = jpegSegment(0xDB, [0x00, 0x00]);
      const exifOld = jpegSegment(0xE1, exifPayload(6));
      const exifNew = jpegSegment(0xE1, exifPayload(1));
      const result = insertExif(buildJpeg([exifOld, dqt]), exifNew);

      expect([...result]).toEqual([...new Uint8Array(buildJpeg([exifNew, dqt]))]);
    });

    it('Returns the data unchanged when the APP0 length runs past the end', () => {
      const app0Broken = Uint8Array.from([0xFF, 0xE0, 0xFF, 0xFF, 0x00, 0x00]);
      const buffer = buildJpeg([app0Broken]);
      const result = insertExif(buffer, jpegSegment(0xE1, exifPayload(1)));

      expect([...result]).toEqual([...new Uint8Array(buffer)]);
    });

    it('Returns the data unchanged when any segment runs past the end', () => {
      const app1Broken = Uint8Array.from([0xFF, 0xE1, 0xFF, 0xFF, 0x00, 0x00]);
      const buffer = buildJpeg([app1Broken]);
      const result = insertExif(buffer, jpegSegment(0xE1, exifPayload(1)));

      expect([...result]).toEqual([...new Uint8Array(buffer)]);
    });

    it('Returns non-JPEG data unchanged', () => {
      const buffer = new Uint8Array([0x89, 0x50, 0x4E, 0x47]).buffer;
      const result = insertExif(buffer, jpegSegment(0xE1, exifPayload(1)));

      expect([...result]).toEqual([0x89, 0x50, 0x4E, 0x47]);
    });

    it('Handles empty EXIF data', () => {
      const app0 = jpegSegment(0xE0, [0x00, 0x00]);
      const result = insertExif(buildJpeg([app0]), new Uint8Array());

      expect([...result]).toEqual([...new Uint8Array(buildJpeg())]);
    });
  });

  describe('uint8ArrayToBlob', () => {
    it('Creates a Blob with the correct type', () => {
      const array = new Uint8Array([1, 2, 3]);
      const result = uint8ArrayToBlob(array, 'image/jpeg');

      expect(result).toBeInstanceOf(Blob);
      expect(result.type).toBe('image/jpeg');
      expect(result.size).toBe(3);
    });
  });

  describe('isCanvasReliable', () => {
    let originalGetImageData;

    beforeEach(() => {
      originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;
      resetCanvasReliableCache();
    });

    afterEach(() => {
      CanvasRenderingContext2D.prototype.getImageData = originalGetImageData;
      resetCanvasReliableCache();
    });

    it('Returns true in a normal browser environment', () => {
      expect(isCanvasReliable()).toBe(true);
    });

    it('Caches the result after the first call', () => {
      expect(isCanvasReliable()).toBe(true);

      // Corrupt canvas after caching
      CanvasRenderingContext2D.prototype.getImageData = function (...args) {
        const imageData = originalGetImageData.apply(this, args);

        imageData.data[0] = 255;
        return imageData;
      };

      // Should still return the cached true
      expect(isCanvasReliable()).toBe(true);
    });

    it('Returns false when canvas data is corrupted', () => {
      CanvasRenderingContext2D.prototype.getImageData = function (...args) {
        const imageData = originalGetImageData.apply(this, args);

        // Simulate fingerprinting resistance noise
        imageData.data[0] = 255;
        return imageData;
      };

      expect(isCanvasReliable()).toBe(false);
    });

    it('Returns false when canvas throws', () => {
      CanvasRenderingContext2D.prototype.getImageData = function () {
        throw new Error('Security error.');
      };

      expect(isCanvasReliable()).toBe(false);
    });
  });

  describe('stripExif', () => {
    it('Does not read past a truncated JPEG ending in fill bytes', () => {
      const buffer = Uint8Array.from([0xFF, 0xD8, 0xFF, 0xFF, 0xFF, 0xFF]).buffer;

      expect(() => stripExif(buffer)).not.toThrow();
    });

    it('Returns data unchanged for non-JPEG input', () => {
      const buffer = new Uint8Array([0x89, 0x50, 0x4E, 0x47]).buffer; // PNG signature
      const result = stripExif(buffer);

      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(4);
      expect(result[0]).toBe(0x89);
    });

    it('Removes EXIF from a real JPEG', async () => {
      const blob = await loadImageAsBlob(TEST_IMAGE);
      const arrayBuffer = await blob.arrayBuffer();
      const exifBefore = getExif(arrayBuffer);

      expect(exifBefore.length).toBeGreaterThan(0);

      const stripped = stripExif(arrayBuffer);
      const exifAfter = getExif(stripped.buffer);

      expect(exifAfter).toHaveLength(0);
      expect(stripped.length).toBeLessThan(arrayBuffer.byteLength);

      // Should still be a valid JPEG (starts with SOI marker)
      expect(stripped[0]).toBe(0xFF);
      expect(stripped[1]).toBe(0xD8);
    });

    it('Keeps JPEG data intact when there is no EXIF', () => {
      // Minimal JPEG: SOI + APP0 + SOS + EOI
      const buffer = new Uint8Array([
        0xFF, 0xD8, // SOI
        0xFF, 0xE0, // APP0 marker
        0x00, 0x02, // APP0 length (2 bytes)
        0xFF, 0xDA, // SOS
        0x00, 0x00, // dummy scan data
        0xFF, 0xD9, // EOI
      ]).buffer;
      const result = stripExif(buffer);

      expect(result[0]).toBe(0xFF);
      expect(result[1]).toBe(0xD8);
      expect(result.length).toBe(buffer.byteLength);
    });

    it('Handles a malformed JPEG with truncated segment length', () => {
      // APP1 marker with length larger than remaining buffer
      const buffer = new Uint8Array([
        0xFF, 0xD8, // SOI
        0xFF, 0xE1, // APP1 (EXIF) marker
        0x00, 0xFF, // Length = 255 (but only 2 bytes remain)
        0x00, 0x00, // Truncated data
      ]).buffer;
      const result = stripExif(buffer);

      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBeLessThanOrEqual(buffer.byteLength);
      expect(result[0]).toBe(0xFF);
      expect(result[1]).toBe(0xD8);
    });
  });
});
