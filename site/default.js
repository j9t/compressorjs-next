import Compressor from '../src/index.js';

const OPTIONS_NUMBER = ['maxWidth', 'maxHeight', 'minWidth', 'minHeight', 'width', 'height', 'convertSize'];

const elementForm = document.getElementById('options');
const elementComparison = document.getElementById('comparison');
const elementError = document.getElementById('error');
const elementFallback = document.getElementById('canvas-fallback');
const elementsImage = {
  input: document.querySelector('[data-image="input"]'),
  output: document.querySelector('[data-image="output"]'),
};
const urls = { input: '', output: '' };
let controller = null;
let fileInput = null;

const formatSize = (size) => {
  const kilobyte = 1024;
  const megabyte = kilobyte * kilobyte;

  if (size > megabyte) {
    return `${(size / megabyte).toFixed(2)} MB`;
  }

  if (size > kilobyte) {
    return `${(size / kilobyte).toFixed(2)} KB`;
  }

  return `${size} B`;
};

// Leaves out empty fields so the library’s defaults apply
const readOptions = () => {
  const { elements } = elementForm;
  const options = {
    strict: elements.strict.checked,
    retainExif: elements.retainExif.checked,
    resize: elements.resize.value,
    quality: Number(elements.quality.value),
    mimeType: elements.mimeType.value,
    convertTypes: elements.convertTypes.value,
  };

  for (const name of OPTIONS_NUMBER) {
    if (elements[name].value !== '') {
      options[name] = Number(elements[name].value);
    }
  }

  return options;
};

// Images are created on first use, as markup can’t hold an `img` without a source
const getImage = (container, properties) => {
  let image = container.querySelector('img');

  if (!image) {
    image = Object.assign(document.createElement('img'), properties);
    container.append(image);
  }

  return image;
};

const field = (key, name) => elementsImage[key].querySelector(`[data-field="${name}"]`);

const showImage = (key, file) => {
  const download = field(key, 'download');
  const preview = getImage(field(key, 'preview'), { className: 'mw-100' });

  URL.revokeObjectURL(urls[key]);
  urls[key] = URL.createObjectURL(file);

  preview.src = urls[key];
  preview.alt = file.name || '';
  download.href = urls[key];
  download.download = file.name || '';
  download.hidden = false;
  field(key, 'lastModified').textContent = file.lastModified ? new Date(file.lastModified).toLocaleString('en') : 'N/A';
  field(key, 'name').textContent = file.name || 'N/A';
  field(key, 'type').textContent = file.type || 'N/A';
  field(key, 'size').textContent = formatSize(file.size);
};

const clearImage = (key) => {
  URL.revokeObjectURL(urls[key]);
  urls[key] = '';
  field(key, 'preview').replaceChildren();
  field(key, 'download').hidden = true;

  for (const name of ['lastModified', 'name', 'type', 'size']) {
    field(key, name).textContent = 'N/A';
  }
};

const elementViewport = document.getElementById('comparison-viewport');
const elementStack = elementViewport.querySelector('.comparison');
const imageBefore = getImage(elementStack, { alt: 'Original image' });
const imageAfter = Object.assign(document.createElement('img'), { alt: 'Compressed image', className: 'comparison-after' });

elementStack.append(imageAfter);

// Both images take the original’s natural width, so a resized output still lines up
imageBefore.addEventListener('load', () => {
  elementStack.style.setProperty('--width-natural', `${imageBefore.naturalWidth}px`);
});

const showComparison = () => {
  imageBefore.src = urls.input;
  imageAfter.src = urls.output;
  elementComparison.hidden = false;
};

const compress = async () => {
  if (!fileInput) {
    return;
  }

  // Aborts the previous run, so an outdated result can’t overwrite a newer one
  controller?.abort();
  controller = new AbortController();

  const { signal } = controller;
  let canvasFallback = false;

  try {
    const result = await Compressor.compress(fileInput, {
      ...readOptions(),
      signal,
      success() {
        ({ canvasFallback } = this);
      },
    });

    if (signal.aborted) {
      return;
    }

    const change = (1 - (result.size / fileInput.size)) * 100;

    showImage('output', result);
    field('output', 'size').textContent += change >= 0
      ? ` (${change.toFixed(2)}% off)`
      : ` (${(-change).toFixed(2)}% larger)`;
    elementFallback.hidden = !canvasFallback;
    elementError.hidden = true;
    showComparison();
  } catch (err) {
    if (signal.aborted) {
      return;
    }

    // Keeps an earlier file’s result from showing next to this input
    clearImage('output');
    elementComparison.hidden = true;
    elementFallback.hidden = true;
    elementError.textContent = err.message;
    elementError.hidden = false;
  }
};

const load = (file) => {
  if (!file) {
    return;
  }

  fileInput = file;
  showImage('input', file);
  compress();
};

elementForm.addEventListener('input', compress);
elementForm.addEventListener('submit', (event) => {
  event.preventDefault();
});

document.getElementById('file').addEventListener('change', (event) => {
  load(event.target.files[0]);

  // Lets the same file be chosen again
  event.target.value = '';
});

const elementDropZone = document.getElementById('drop-zone');

elementDropZone.addEventListener('dragover', (event) => {
  event.preventDefault();
});
elementDropZone.addEventListener('drop', (event) => {
  event.preventDefault();
  load(event.dataTransfer.files[0]);
});

document.getElementById('input-comparison').addEventListener('input', (event) => {
  elementStack.style.setProperty('--position', `${event.target.value}%`);
});

document.getElementById('input-actual-size').addEventListener('change', (event) => {
  elementViewport.classList.toggle('is-actual-size', event.target.checked);

  if (event.target.checked) {
    elementViewport.scrollLeft = (elementViewport.scrollWidth - elementViewport.clientWidth) / 2;
    elementViewport.scrollTop = (elementViewport.scrollHeight - elementViewport.clientHeight) / 2;
  }
});

fetch('demo.jpg')
  .then((response) => response.blob())
  .then((blob) => load(new File([blob], 'demo.jpg', { type: blob.type, lastModified: Date.now() })))
  .catch((err) => {
    elementError.textContent = `Failed to load the demo image: ${err.message}`;
    elementError.hidden = false;
  });
