import { File } from 'node:buffer';

interface GenerateImageInput {
  prompt: string;
  image: File;
}

interface GenerateImageOutput {
  image: string;
}

interface AIClient {
  generateContent(input: GenerateImageInput): Promise<GenerateImageOutput>;
}

export type { AIClient, GenerateImageInput, GenerateImageOutput };
