import { defineConfig } from 'vite';

// `blob:` serves the input and output images, `data:` Bootstrap’s inline icons
const POLICY_CONTENT_SECURITY = [
  'default-src \'none\'',
  'base-uri \'none\'',
  'connect-src \'self\'',
  'form-action \'none\'',
  'img-src \'self\' blob: data:',
  'script-src \'self\'',
  'style-src \'self\'',
].join('; ');

export default defineConfig({
  root: 'site',
  build: {
    emptyOutDir: true,
    outDir: 'build',
  },
  // Build only, as the dev server relies on inline styles and a WebSocket
  plugins: [{
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [{
      attrs: { content: POLICY_CONTENT_SECURITY, 'http-equiv': 'Content-Security-Policy' },
      injectTo: 'head-prepend',
      tag: 'meta',
    }],
  }],
});
