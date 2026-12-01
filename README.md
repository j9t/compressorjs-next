# Compressor.js Next

[![npm version](https://img.shields.io/npm/v/compressorjs-next.svg)](https://www.npmjs.com/package/compressorjs-next) [![Test status](https://github.com/j9t/compressorjs-next/workflows/Tests/badge.svg)](https://github.com/j9t/compressorjs-next/actions) [![Socket](https://badge.socket.dev/npm/package/compressorjs-next)](https://socket.dev/npm/package/compressorjs-next) <!-- [![GitHub Sponsors](https://badgen.net/static/Support/Open%20Source/cyan)](https://github.com/sponsors/j9t) --> [![Releases limited in December—consider supporting the maintainer](https://badgen.net/static/Releases%20limited%20in%20December/Maintainer%20is%20underfunded/red)](https://github.com/sponsors/j9t)

Modernized, optimized, and maintained fork of [Fengyuan Chen’s Compressor.js](https://github.com/fengyuanchen/compressorjs).

A JavaScript image compressor and converter. Uses the browser’s native [HTMLCanvasElement.toBlob()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) method to do the compression work, which means it is **lossy compression**, **asynchronous**, and has **different compression effects in different browsers**. Generally use this to precompress an image on the client side before uploading it.

## Table of Contents

* [Migrating From Compressor.js](#migrating-from-compressorjs)
* [Main Files](#main-files)
* [Getting Started](#getting-started)
* [Options](#options)
* [Methods](#methods)
* [Browser Support](#browser-support)

## Migrating From Compressor.js

Change the package name from `compressorjs` to `compressorjs-next` in your package.json and imports (`import Compressor from 'compressorjs-next'`).

The API is otherwise the same, with the following exceptions (see [the changelog](https://github.com/j9t/compressorjs-next/blob/main/CHANGELOG.md) for the full history):

* The package is ESM-only
* The type declarations are an ES module, so `Compressor.Options` resolves only where the class is imported, and a named `Options` export is available as well
* The `checkOrientation` option has been removed, as all supported browsers now handle EXIF orientation natively
* The default for `convertTypes` has changed from `['image/png']` to `[]`
* The `noConflict()` method has been removed
* Internet Explorer is no longer supported

## Main Files

```text
dist/
├── compressor.esm.js     (ES Module)
└── compressor.esm.min.js (ES Module, compressed)
```

Both builds ship with source maps, which resolve against the published `src/`.

The package is ESM-only. There is no UMD or CommonJS build, so `require()` does not resolve—use `import` (or a bundler) instead.

## Getting Started

### Install

```shell
npm i compressorjs-next
```

### Usage

#### Syntax

```js
new Compressor(file[, options])
```

Or, returning a promise (see [`Compressor.compress()`](#compressorcompressfile-options)):

```js
Compressor.compress(file[, options])
```

**`file`**

* Type: [`File`](https://developer.mozilla.org/en-US/docs/Web/API/File) or [`Blob`](https://developer.mozilla.org/en-US/docs/Web/API/Blob)

The target image file for compressing.

**`options`**

* Type: `Object`
* Optional

The options for compressing. Check out the available [options](#options).

#### Example

```html
<input type="file" id="file" accept="image/*">
```

```js
import Compressor from 'compressorjs-next';

document.getElementById('file').addEventListener('change', async (event) => {
  const file = event.target.files[0];

  if (!file) {
    return;
  }

  try {
    const result = await Compressor.compress(file, { quality: 0.6 });
    const formData = new FormData();

    // The third parameter is required for the server
    formData.append('file', result, result.name);

    const response = await fetch('/path/to/upload', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Upload failed with status ${response.status}`);
    }

    console.log('Upload success');
  } catch (err) {
    console.log(err.message);
  }
});
```

With callbacks instead, the compression process being asynchronous means the result is only available in the `success` hook function:

```js
new Compressor(file, {
  quality: 0.6,
  success(result) {
    // Upload `result`
  },
  error(err) {
    console.log(err.message);
  },
});
```

## Options

You may set compressor options with `new Compressor(file, options)`. If you want to change the global default options, you may use `Compressor.setDefaults(options)`.

### `strict`

* Type: `boolean`
* Default: `true`

Indicates whether to output the original image instead of the compressed one when the compressed image is larger than the original, except in the following cases:

* The `retainExif` option is set to `true`.
* The `mimeType` option is set and its value is different from the mime type of the image.
* The `width` option is set and its value is greater than the natural width of the image.
* The `height` option is set and its value is greater than the natural height of the image.
* The `minWidth` option is set and its value is greater than the natural width of the image.
* The `minHeight` option is set and its value is greater than the natural height of the image.
* The `maxWidth` option is set and its value is less than the natural width of the image.
* The `maxHeight` option is set and its value is less than the natural height of the image.

### `retainExif`

* Type: `boolean`
* Default: `false`

Indicates whether to retain the image’s Exif information after compression. This applies to JPEG images only.

### `maxWidth`

* Type: `number`
* Default: `Infinity`

The max width of the output image. The value should be greater than `0`.

To avoid a blank output image, set the `maxWidth` and `maxHeight` options to finite values, because of [the size limits of a canvas element](https://stackoverflow.com/questions/6081483/maximum-size-of-a-canvas-element). `4096` or less is recommended.

### `maxHeight`

* Type: `number`
* Default: `Infinity`

The max height of the output image. The value should be greater than `0`.

### `minWidth`

* Type: `number`
* Default: `0`

The min width of the output image. The value should be greater than `0` and should not be greater than the `maxWidth`.

### `minHeight`

* Type: `number`
* Default: `0`

The min height of the output image. The value should be greater than `0` and should not be greater than the `maxHeight`.

### `width`

* Type: `number`
* Default: `undefined`

The width of the output image. If not specified, the natural width of the original image will be used, or if the `height` option is set, the width will be computed automatically by the natural aspect ratio.

### `height`

* Type: `number`
* Default: `undefined`

The height of the output image. If not specified, the natural height of the original image will be used, or if the `width` option is set, the height will be computed automatically by the natural aspect ratio.

### `resize`

* Type: `string`
* Default: `"none"`
* Options: `"none"`, `"contain"`, and `"cover"`

Sets how the size of the image should be resized to the container specified by the `width` and `height` options.

**Note:** This option is only available when both the `width` and `height` options are specified.

### `quality`

* Type: `number`
* Default: `0.8`

The quality of the output image. It must be a number between `0` and `1`. If this argument is anything else, the default values `0.92` and `0.80` are used for `image/jpeg` and `image/webp` respectively. Other arguments are ignored. Be careful to use `1` as it may make the size of the output image become larger.

**Note:** This option is only available for `image/jpeg` and `image/webp` images.

> Check out the documentation of the [HTMLCanvasElement.toBlob()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) method for more detail.

**Examples:**

| `quality` | Input size | Output size | Compression ratio | Description |
| --- | --- | --- | --- | --- |
| 0 | 2.12 MB | 114.61 KB | 94.72% | — |
| 0.2 | 2.12 MB | 349.57 KB | 83.90% | — |
| 0.4 | 2.12 MB | 517.10 KB | 76.18% | — |
| 0.6 | 2.12 MB | 694.99 KB | 67.99% | Recommended |
| 0.8 | 2.12 MB | 1.14 MB | 46.41% | Recommended |
| 1 | 2.12 MB | 2.12 MB | 0% | Not recommended |
| NaN | 2.12 MB | 2.01 MB | 5.02% | — |

### `mimeType`

* Type: `string`
* Default: `'auto'`
* Options: `"auto"`, `"image/png"`, `"image/jpeg"`, and `"image/webp"`

The [MIME type](https://webglossary.info/terms/mime-type/) of the output image. By default, the original MIME type of the source image file will be used.

**Note:** Safari does not support `mimeType` conversion to `"image/webp"`. For more details, see the [browser compatibility of the `HTMLCanvasElement.toBlob()` method](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob#browser_compatibility).

### `convertTypes`

* Type: `Array` or `string` (multiple types should be separated by commas)
* Default: `[]`
* Examples:
  - `["image/png", "image/webp"]`
  - `"image/png,image/webp"`

Files whose file type is included in this list and whose file size exceeds the `convertSize` value will be converted to JPEG.

For image file type support, see the [Image file type and format guide](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Image_types).

### `convertSize`

* Type: `number`
* Default: `5000000` (5 MB)

Files whose file type is included in the `convertTypes` list and whose file size exceeds this value will be converted to JPEG, unless `mimeType` is set (including through `Compressor.setDefaults()`). Can also be disabled through the value `Infinity`.

**Examples:**

| `convertSize` | Input size (type) | Output size (type) | Compression ratio |
| --- | --- | --- | --- |
| 5 MB | 1.87 MB (PNG) | 1.87 MB (PNG) | 0% |
| 5 MB | 5.66 MB (PNG) | 450.24 KB (JPEG) | 92.23% |
| 5 MB | 9.74 MB (PNG) | 883.89 KB (JPEG) | 91.14% |

### `signal`

* Type: [`AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal)
* Default: `undefined`

Aborts the compression process when the signal aborts, as [`abort()`](#abort) does. A signal that has already aborted aborts the process right away.

```js
const controller = new AbortController();

Compressor.compress(file, { signal: controller.signal }).catch((err) => {
  console.log(err.message);
});

// Do something…
controller.abort();
```

### `beforeDraw(context, canvas)`

* Type: `Function`
* Default: `null`
* Parameters:
  - `context`: The 2d rendering context of the canvas.
  - `canvas`: The canvas for compression.

The hook function executes before drawing the image into the canvas for compression. Like all hook functions, it is called with the compressor instance as `this`.

```js
new Compressor(file, {
  beforeDraw(context, canvas) {
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.filter = 'grayscale(100%)';
  },
});
```

### `drew(context, canvas)`

* Type: `Function`
* Default: `null`
* Parameters:
  - `context`: The 2d rendering context of the canvas.
  - `canvas`: The canvas for compression.

The hook function executes after drawing the image into the canvas for compression.

```js
new Compressor(file, {
  drew(context, canvas) {
    context.fillStyle = '#fff';
    context.font = '2rem serif';
    context.fillText('watermark', 20, canvas.height - 20);
  },
});
```

### `success(result)`

* Type: `Function`
* Default: `null`
* Parameters:
  - `result`: The compressed image (a [`File`](https://developer.mozilla.org/en-US/docs/Web/API/File) object, which is also a `Blob`).

The hook function executes when the image was compressed.

### `error(err)`

* Type: `Function`
* Default: `null`
* Parameters:
  - `err`: The compression error (an `Error` object).

The hook function executes when the image could not be compressed.

## Methods

### `abort()`

Aborts the compression process. Has no effect once the process has succeeded or failed.

```js
const compressor = new Compressor(file);

// Do something…
compressor.abort();
```

### `Compressor.compress(file[, options])`

* Returns: A `Promise` that resolves with the compressed image and rejects with the compression error

Compresses an image like `new Compressor(file, options)`, but returns a promise. The `success` and `error` hook functions still run if set. Use the [`signal`](#signal) option to abort.

```js
const result = await Compressor.compress(file, { maxWidth: 1600 });
```

### `Compressor.setDefaults(options)`

Changes the global default options.

```js
Compressor.setDefaults({ quality: 0.6 });
```

## Browser Support

Supports [browserslist `defaults`](https://browsersl.ist/#q=defaults), every browser of which supports ES modules natively.

Bundlers pick the package up through its `exports` field. To load it straight into a page, without a build step, use a module script:

```html
<script type="module">
  import Compressor from './node_modules/compressorjs-next/dist/compressor.esm.js';

  // …
</script>
```

**Note:** When the browser’s canvas produces unreliable pixel data—as with Firefox’s `privacy.resistFingerprinting` setting or privacy-focused forks like LibreWolf—compression, resizing, and format conversion are not possible. In this case, the library falls back to returning the original image with EXIF data stripped (JPEG) or unchanged (other formats).

***

You might like some of my other work:

* Optimization tools: [hihtml](https://github.com/j9t/hihtml) · [HTML Minifier](https://github.com/j9t/html-minifier) · [CSS Dedup](https://github.com/j9t/css-dedup) · [Image Guard](https://github.com/j9t/image-guard) · [more](https://github.com/j9t?tab=repositories)
* Defense tools: [AWAGAM TLD, Domain, and URL Blocker](https://iadefensa.com/solutions/awagam-chromium/) · [Middleman Alerter](https://iadefensa.com/solutions/middleman-alerter-chromium/) · [New Tab Traffic Randomizer](https://iadefensa.com/solutions/new-tab-traffic-randomizer-chromium/) · [Searcher](https://iadefensa.com/solutions/searcher-chromium/) · [more](https://iadefensa.com/solutions/)
* Resources for quality web development: [Articles](https://meiert.com/topics/development/) · [Books](https://meiert.com/topics/books/) · [News](https://dxsrc.org/) · [Terminology](https://webglossary.info/)
