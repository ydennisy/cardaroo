import { File } from 'node:buffer';

interface GenerateImageInput {
  prompt: string;
  image: File;
}

interface GenerateImageOutput {
  image: string;
}

interface UpscaleImageOutput {
  image: string;
}

type CopyForImageOutput = {
  copy: string;
};

interface AIClient {
  generateContent(input: GenerateImageInput): Promise<GenerateImageOutput>;
  upscaleImage(image: string): Promise<UpscaleImageOutput>;
  generateCopyForImage(
    image: string,
    mimeType: string
  ): Promise<CopyForImageOutput>;
}

export type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  UpscaleImageOutput,
  CopyForImageOutput,
};
