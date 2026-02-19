import { File } from 'node:buffer';

interface GenerateImageInput {
  prompt: string;
  image: File;
}

interface GenerateImageOutput {
  image: string;
}

type CopyForImageOutput = {
  copy: string;
};

interface AIClient {
  generateContent(input: GenerateImageInput): Promise<GenerateImageOutput>;
  generateCopyForImage(
    image: string,
    mimeType: string
  ): Promise<CopyForImageOutput>;
}

export type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  CopyForImageOutput,
};
