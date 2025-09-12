import type { File } from 'node:buffer';
import { Storage as GCSStorage, type Bucket } from '@google-cloud/storage';
import type { Storage } from '../use-cases/ports/storage.js';

type ImageInput = File | string;
type ImageOutput = string;

class GCloudStorage implements Storage {
  private client: GCSStorage;
  private bucket: Bucket;

  constructor(bucketName: string) {
    this.client = new GCSStorage();
    this.bucket = this.client.bucket(bucketName);
    void this.ensureBucket(bucketName);
  }

  private async ensureBucket(name: string): Promise<void> {
    const [exists] = await this.bucket.exists();
    if (!exists) {
      await this.client.createBucket(name);
    }
  }

  private async toBuffer(image: ImageInput): Promise<Buffer> {
    if (typeof image === 'string') {
      return Buffer.from(image, 'base64');
    }
    const buf = await image.arrayBuffer();
    return Buffer.from(buf);
  }

  private imagePath(folder: string, id: string): string {
    return `${folder}/${id}.png`;
  }

  private metaPath(folder: string, id: string): string {
    return `${folder}/${id}.json`;
  }

  private async save(
    folder: string,
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void> {
    const buffer = await this.toBuffer(image);
    await this.bucket.file(this.imagePath(folder, id)).save(buffer);
    if (meta) {
      await this.bucket.file(this.metaPath(folder, id)).save(meta);
    }
  }

  private async load(folder: string, id: string): Promise<ImageOutput> {
    const [buf] = await this.bucket
      .file(this.imagePath(folder, id))
      .download();
    return buf.toString('base64');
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

  async loadOriginalImage(id: string): Promise<ImageOutput> {
    return this.load('original', id);
  }

  async loadGeneratedImage(id: string): Promise<ImageOutput> {
    return this.load('generated', id);
  }

  async loadUpscaledImage(id: string): Promise<ImageOutput> {
    return this.load('upscaled', id);
  }
}

export { GCloudStorage };

