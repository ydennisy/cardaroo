#!/usr/bin/env node

import { GoogleGenAI, Modality } from '@google/genai';
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdir } from 'fs/promises';
import { config } from '../src/config.js';
import { createSceneryImage } from '../src/utils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const OUTPUT_DIR = join(__dirname, '../../assets/blog-cards');

// Web-friendly image dimensions for blog posts optimized for Lighthouse
const CARD_WIDTH = 1200;
const CARD_HEIGHT = 630; // Standard social media card aspect ratio (1.91:1)
const QUALITY = 80; // Optimized WebP quality for performance

// Default styling when no user style is provided
const DEFAULT_STYLE = `Create with fun eye-catching cartoon style with bright accent colours.
Try and subtly tie in the input image, it is the logo of an online greetings card shop called "Cardaroo".
Make the image take up the whole frame, DO NOT show the card itself.`;

type GenerateCardOptions = {
  images?: string[]; // Optional array of image file paths
  prompt: string; // Text prompt for the card design
  style?: string; // Optional style instructions to blend with the prompt
  outputName?: string; // Optional output filename (without extension)
};

const llm = new GoogleGenAI({
  vertexai: true,
  project: config.GOOGLE_CLOUD_PROJECT,
  location: config.GOOGLE_CLOUD_LOCATION,
});

async function ensureOutputDir() {
  try {
    await mkdir(OUTPUT_DIR, { recursive: true });
    console.log('✓ output directory created/verified');
  } catch (error) {
    console.error('error creating output directory:', error);
    throw error;
  }
}

async function processInputImages(
  imagePaths: string[] = []
): Promise<string[]> {
  const processedImages: string[] = [];

  if (imagePaths.length === 0) {
    console.log('  no input images provided, skipping image processing');
    return processedImages;
  }

  for (const imagePath of imagePaths) {
    try {
      // Resize and optimize image for AI processing
      const buffer = await sharp(imagePath)
        .resize(800, 800, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 85, effort: 6 })
        .toBuffer();

      const base64 = buffer.toString('base64');
      processedImages.push(base64);
      console.log(`  ✓ processed image: ${imagePath}`);
    } catch (error) {
      console.error(`error processing image ${imagePath}:`, error);
      throw error;
    }
  }

  return processedImages;
}

async function generateCardImage(
  images: string[] = [],
  prompt: string,
  style?: string
): Promise<string> {
  try {
    // Create scenery reference image for proper dimensions
    // const sceneryImage = await createSceneryImage();

    const styleInstructions = style || DEFAULT_STYLE;

    const parts: Array<
      { text: string } | { inlineData: { data: string; mimeType: string } }
    > = [
      {
        text: `Create a greeting card front design based on this prompt: "${prompt}".
        Ensure text is minimal & readable and the design is clean with good contrast.
        ${styleInstructions}`,
      },
    ];

    // Add all provided images to the request (if any)
    if (images.length > 0) {
      for (const base64Image of images) {
        parts.push({
          inlineData: {
            data: base64Image,
            mimeType: 'image/webp',
          },
        });
      }
    }

    // Add scenery reference for dimensions
    // parts.push({
    //   inlineData: {
    //     data: sceneryImage.base64,
    //     mimeType: sceneryImage.mime,
    //   },
    // });

    const result = await llm.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: [
        {
          role: 'user',
          parts,
        },
      ],
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    if (
      result.candidates?.some((c) => c.finishReason === 'PROHIBITED_CONTENT')
    ) {
      console.error('generation blocked due to prohibited content');
      throw new Error('generation blocked due to prohibited content');
    }

    const image = result.data;
    if (!image) {
      console.error('no image was produced from the api');
      throw new Error('no image was produced from the api');
    }

    console.log('  ✓ successfully generated card image via google genai');
    return image;
  } catch (error) {
    console.error('error generating card image:', error);
    throw error;
  }
}

async function optimizeAndSaveCard(
  imageData: string,
  outputPath: string
): Promise<void> {
  try {
    const buffer = Buffer.from(imageData, 'base64');

    await sharp(buffer)
      .webp({
        quality: QUALITY,
        effort: 6, // Higher compression effort for better optimization
        lossless: false,
        nearLossless: false,
        smartSubsample: true,
      })
      .toFile(outputPath);

    console.log(`  ✓ optimized and saved card to ${outputPath}`);
  } catch (error) {
    console.error(`error optimizing and saving card:`, error);
    throw error;
  }
}

async function generateBlogCard(options: GenerateCardOptions): Promise<string> {
  const { images = [], prompt, style, outputName } = options;

  if (!prompt || prompt.trim().length === 0) {
    throw new Error('prompt is required');
  }

  console.log('generating blog greeting card...');
  console.log(`  images: ${images.length} provided`);
  console.log(`  prompt: "${prompt}"`);
  if (style) {
    console.log(`  style: "${style}"`);
  } else {
    console.log('  using default styling');
  }

  await ensureOutputDir();

  // Process input images
  console.log('processing input images...');
  const processedImages = await processInputImages(images);

  // Generate the card using Google AI
  console.log('generating card design...');
  const generatedImage = await generateCardImage(
    processedImages,
    prompt,
    style
  );

  // Create output filename
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = outputName
    ? `${outputName}.webp`
    : `blog-card-${timestamp}.webp`;
  const outputPath = join(OUTPUT_DIR, filename);

  // Optimize and save the final card
  // console.log('optimizing and saving...');
  await optimizeAndSaveCard(generatedImage, outputPath);

  console.log(`✓ blog greeting card generated successfully!`);
  console.log(`  output: ${outputPath}`);
  console.log(`  format: WebP (quality: ${QUALITY}, optimized for Lighthouse)`);

  return outputPath;
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
usage: tsx scripts/generate-blog-card.ts --prompt="your prompt" [--style="styling notes"] [--images="img1.jpg,img2.jpg"] [--output="filename"]

options:
  --prompt     text description for the greeting card design (required)
  --style      additional style guidance to apply to the prompt (optional)
  --images     comma-separated list of image file paths (optional)
  --output     output filename without extension (optional)
  --help, -h   show this help message

examples:
  tsx scripts/generate-blog-card.ts --prompt="happy birthday celebration with balloons"
  tsx scripts/generate-blog-card.ts --prompt="happy birthday" --style="retro 80s neon aesthetic"
  tsx scripts/generate-blog-card.ts --images="photo1.jpg,photo2.jpg" --prompt="happy birthday celebration with balloons"
  tsx scripts/generate-blog-card.ts --images="/path/to/img.jpg" --prompt="thank you card with flowers" --style="minimal botanical line art" --output="thank-you-card"

note: images are output in WebP format optimized for web performance
`);
    process.exit(0);
  }

  // Parse command line arguments
  const argObj: Record<string, string> = {};
  for (const arg of args) {
    if (arg.startsWith('--')) {
      const [key, value] = arg.slice(2).split('=', 2);
      if (value) {
        argObj[key] = value;
      }
    }
  }

  const imagesStr = argObj.images;
  const prompt = argObj.prompt;
  const style = argObj.style;
  const outputName = argObj.output;

  if (!prompt) {
    console.error('error: --prompt parameter is required');
    process.exit(1);
  }

  const images = imagesStr
    ? imagesStr
        .split(',')
        .map((img) => img.trim())
        .filter(Boolean)
    : [];

  try {
    await generateBlogCard({
      images,
      prompt,
      style,
      outputName,
    });
  } catch (error) {
    console.error('failed to generate blog card:', error);
    process.exit(1);
  }
}

// Export for programmatic use
export { generateBlogCard, type GenerateCardOptions };

// Run CLI if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
