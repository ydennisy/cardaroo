import type { File } from 'node:buffer';
import { promises as fs } from 'node:fs';
import { join, resolve } from 'node:path';
import { config } from '../config.js';
import type { Storage, ImageOutput } from '../use-cases/ports/storage.js';

type ImageInput = File | string;

class LocalStorage implements Storage {
  private basePath: string;
  private publicUrlBase: string;

  constructor() {
    this.basePath = resolve(process.cwd(), 'data');
    void fs.mkdir(this.basePath, { recursive: true });
    this.publicUrlBase = `http://localhost:${config.PORT}/api`;
  }

  private async toBuffer(image: ImageInput): Promise<Buffer> {
    if (typeof image === 'string') {
      return Buffer.from(image, 'base64');
    }
    const buf = await image.arrayBuffer();
    return Buffer.from(buf);
  }

  private imagePath(folder: string, id: string): string {
    // New layout: <base>/<id>/<stage>/image.png
    return join(this.basePath, id, folder, 'image.png');
  }

  private metaPath(folder: string, id: string): string {
    // New layout: <base>/<id>/<stage>/meta.json
    return join(this.basePath, id, folder, 'meta.json');
  }

  private async save(
    folder: string,
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void> {
    // Ensure new directory layout exists: <base>/<id>/<stage>
    const dir = join(this.basePath, id, folder);
    await fs.mkdir(dir, { recursive: true });
    const buffer = await this.toBuffer(image);
    await fs.writeFile(this.imagePath(folder, id), buffer);
    if (meta) {
      await fs.writeFile(this.metaPath(folder, id), meta);
    }
  }

  private imageUrl(folder: string, id: string): string {
    return `${this.publicUrlBase}/images/${id}?stage=${folder}`;
  }

  private async load(folder: string, id: string): Promise<ImageOutput> {
    const buffer = await fs.readFile(this.imagePath(folder, id));
    return { image: buffer.toString('base64'), url: this.imageUrl(folder, id) };
  }

  async saveOriginalImage(
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void> {
    await this.save('original', id, image, meta);
  }

  async saveGeneratedImage(
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void> {
    await this.save('generated', id, image, meta);
  }

  async saveUpscaledImage(
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void> {
    await this.save('upscaled', id, image, meta);
  }

  async savePrintImage(
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void> {
    await this.save('print', id, image, meta);
  }

  async loadOriginalImage(id: string): Promise<ImageOutput> {
    return this.load('original', id);
  }

  async loadGeneratedImage(id: string): Promise<ImageOutput> {
    return this.load('generated', id);
  }

  async loadUpscaledImage(id: string): Promise<ImageOutput> {
    return this.load('upscaled', id);
  }

  async loadPrintImage(id: string): Promise<ImageOutput> {
    return this.load('print', id);
  }
}

export { LocalStorage };
