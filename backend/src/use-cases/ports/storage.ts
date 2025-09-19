type ImageInput = File | string;
// A base64 encoded string representing the image and a public URL
type ImageOutput = {
  image: string;
  url: string;
};

interface Storage {
  saveOriginalImage(
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void>;
  saveGeneratedImage(
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void>;
  saveUpscaledImage(
    id: string,
    image: ImageInput,
    meta?: string
  ): Promise<void>;
  savePrintImage(id: string, image: ImageInput, meta?: string): Promise<void>;
  loadOriginalImage(id: string): Promise<ImageOutput>;
  loadGeneratedImage(id: string): Promise<ImageOutput>;
  loadUpscaledImage(id: string): Promise<ImageOutput>;
  loadPrintImage(id: string): Promise<ImageOutput>;
}

export type { Storage, ImageOutput };
