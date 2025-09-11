import { File } from 'node:buffer';

interface GenerateCardInput {
  description: string;
  occasion: string;
  artStyle: string;
  customOccasion?: string;
  customStyle?: string;
  image: File;
}

interface GenerateCardOutput {
  image: string;
}

interface AIClient {
  generateContent(input: GenerateCardInput): Promise<GenerateCardOutput>;
}

export type { AIClient, GenerateCardInput, GenerateCardOutput };
