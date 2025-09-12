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

interface AIClient {
  generateContent(input: GenerateImageInput): Promise<GenerateImageOutput>;
  upscaleImage(image: string): Promise<UpscaleImageOutput>;
}

export type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  UpscaleImageOutput,
};
