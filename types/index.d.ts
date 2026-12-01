export interface Options {
  strict?: boolean;
  retainExif?: boolean;
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
  width?: number;
  height?: number;
  resize?: 'contain' | 'cover' | 'none';
  quality?: number;
  mimeType?: string;
  convertTypes?: string | string[];
  convertSize?: number;
  signal?: AbortSignal;
  beforeDraw?(this: Compressor, context: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void;
  drew?(this: Compressor, context: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void;
  success?(this: Compressor, file: File | Blob): void;
  error?(this: Compressor, err: Error): void;
}

declare class Compressor {
  constructor(file: File | Blob, options?: Options);
  readonly file: File | Blob;
  readonly options: Options;
  readonly aborted: boolean;
  readonly result: File | Blob | null;
  abort(): void;
  static compress(file: File | Blob, options?: Options): Promise<File | Blob>;
  static setDefaults(options: Options): void;
}

// Keeps `Compressor.Options` working alongside the named `Options` export
declare namespace Compressor {
  export { Options };
}

export default Compressor;
