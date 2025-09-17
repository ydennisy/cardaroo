#!/usr/bin/env node

import { GoogleGenAI, Modality } from '@google/genai';
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { config } from '../src/config.js';
import { createSceneryImage } from '../src/utils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const OUTPUT_DIR = join(__dirname, '../../assets/occasion-banners');

// Occasions from the frontend CustomizeStep.vue
const OCCASIONS = [
  { label: 'Birthday', value: 'birthday' },
  { label: 'Anniversary', value: 'anniversary' },
  { label: 'Thank You', value: 'thank_you' },
  { label: 'Congratulations', value: 'congratulations' },
  { label: 'Get Well Soon', value: 'get_well' },
] as const;

type OccasionValue = (typeof OCCASIONS)[number]['value'];

const llm = new GoogleGenAI({
  vertexai: true,
  project: config.GOOGLE_CLOUD_PROJECT,
  location: config.GOOGLE_CLOUD_LOCATION,
});

async function ensureOutputDir(): Promise<void> {
  try {
    await mkdir(OUTPUT_DIR, { recursive: true });
    console.log('✓ Output directory created/verified');
  } catch (error) {
    console.error('Error creating output directory:', error);
    throw error;
  }
}

async function saveImageBuffer(
  imageData: string,
  filePath: string
): Promise<Buffer> {
  try {
    const buffer = Buffer.from(imageData, 'base64');
    await writeFile(filePath, buffer);
    console.log(`  ✓ Saved image to ${filePath}`);
    return buffer;
  } catch (error) {
    console.error(`Error saving image to ${filePath}:`, error);
    throw error;
  }
}

async function convertToWebP(
  inputBuffer: Buffer,
  outputPath: string
): Promise<void> {
  try {
    await sharp(inputBuffer).webp({ quality: 85 }).toFile(outputPath);

    console.log(`  ✓ Converted to WebP: ${outputPath}`);
  } catch (error) {
    console.error(`Error converting to WebP:`, error);
    throw error;
  }
}

async function generateOccasionBanner(occasion: {
  label: string;
  value: OccasionValue;
}): Promise<Buffer> {
  console.log(`🎨 Generating ${occasion.label} banner...`);

  const occasionPrompts: Record<OccasionValue, string> = {
    birthday:
      'Create a festive birthday celebration banner in cartoon style. Include colorful balloons, confetti, birthday cake with candles, party hats, and festive decorations. Bright, cheerful colors with a fun, animated cartoon aesthetic. Make it celebratory and joyful.',
    anniversary:
      'Create a romantic anniversary celebration banner in cartoon style. Include heart shapes, roses, champagne glasses, wedding rings, romantic decorations in soft pinks, reds, and golds. Elegant yet playful cartoon style with love-themed elements.',
    thank_you:
      'Create a warm thank you appreciation banner in cartoon style. Include thank you text elements, grateful gestures, flowers, hearts, and appreciation symbols. Use warm, friendly colors like soft blues, greens, and yellows. Convey gratitude and warmth in cartoon style.',
    congratulations:
      'Create an exciting congratulations celebration banner in cartoon style. Include success symbols like stars, trophies, fireworks, confetti, celebration ribbons, and achievement elements. Use bright, energetic colors and dynamic cartoon styling to convey excitement and success.',
    get_well:
      'Create a comforting get well soon banner in cartoon style. Include healing symbols like sunshine, flowers, rainbow, hearts, gentle nature elements, and wellness imagery. Use soft, soothing colors like pastels and gentle tones. Convey care and healing in a friendly cartoon style.',
  };

  const prompt = `${occasionPrompts[occasion.value]} Square format 1:1 aspect ratio. High quality cartoon illustration with vibrant colors and clear, readable design elements.`;

  try {
    // Get scenery image for proper dimensions
    const sceneryImage = await createSceneryImage();

    const result = await llm.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: sceneryImage.base64,
                mimeType: sceneryImage.mime,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    if (
      result.candidates?.some((c) => c.finishReason === 'PROHIBITED_CONTENT')
    ) {
      throw new Error('generation blocked due to prohibited content');
    }

    const imageData = result.data;
    if (!imageData) {
      throw new Error('no image was produced from the api');
    }

    console.log(`  ✓ Generated ${occasion.label} banner with Google GenAI`);

    // Save banner
    const pngPath = join(OUTPUT_DIR, `occasion-${occasion.value}.png`);
    const webpPath = join(OUTPUT_DIR, `occasion-${occasion.value}.webp`);

    const imageBuffer = await saveImageBuffer(imageData, pngPath);
    await convertToWebP(imageBuffer, webpPath);

    return imageBuffer;
  } catch (error) {
    console.error(`Error generating ${occasion.label} banner:`, error);
    throw error;
  }
}

async function main() {
  console.log('🚀 Starting occasion banner generation...\n');

  try {
    await ensureOutputDir();

    // Generate occasion banners
    console.log('🎨 Generating occasion banners...\n');

    for (const occasion of OCCASIONS) {
      try {
        await generateOccasionBanner(occasion);
        console.log(`  ✅ Completed ${occasion.label} banner\n`);

        // Add a small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 3000));
      } catch (error) {
        console.error(
          `  ❌ Failed to generate ${occasion.label} banner:`,
          error instanceof Error ? error.message : String(error)
        );
        continue;
      }
    }

    console.log('\n📊 Generation Summary:');
    console.log(`   Generated ${OCCASIONS.length} occasion banners`);
    console.log(`   Output directory: ${OUTPUT_DIR}`);
    console.log('\n✅ Occasion banner generation completed successfully!');
    console.log(
      '💡 You can now manually copy the .webp files to the frontend/public directory'
    );
    console.log(
      '💡 Consider adding these as preview images in the CustomizeStep component'
    );
  } catch (error) {
    console.error('\n❌ Occasion banner generation failed:', error);
    process.exit(1);
  }
}

main();
