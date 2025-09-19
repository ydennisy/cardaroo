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

const OUTPUT_DIR = join(__dirname, '../../assets/style-options');

// Art styles from the frontend CustomizeStep.vue
const ART_STYLES = [
  { label: 'Cartoon', value: 'cartoon' },
  { label: 'Realistic', value: 'realistic' },
  { label: 'Watercolor', value: 'watercolor' },
  { label: 'Vintage', value: 'vintage' },
  { label: 'Modern', value: 'modern' },
] as const;

type StyleValue = (typeof ART_STYLES)[number]['value'];

const llm = new GoogleGenAI({
  vertexai: true,
  project: config.GOOGLE_CLOUD_PROJECT,
  location: config.GOOGLE_CLOUD_LOCATION,
});

async function ensureOutputDir() {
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

async function generateBaseImage() {
  console.log('🎨 Generating base photo-realistic image...');

  const prompt =
    'Create a professional portrait of a young woman with warm brown skin, natural curly hair, wearing a casual colorful sweater, smiling warmly at the camera. Studio lighting, high quality photography, clean white background. Make it photorealistic with perfect detail and composition.';

  try {
    // Get scenery image for proper dimensions like the existing code does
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

    console.log(`  ✓ Generated base image with Google GenAI`);

    // Save base image
    const basePngPath = join(OUTPUT_DIR, 'base-realistic.png');
    const baseWebpPath = join(OUTPUT_DIR, 'base-realistic.webp');

    const imageBuffer = await saveImageBuffer(imageData, basePngPath);
    await convertToWebP(imageBuffer, baseWebpPath);

    return { imageData, imageBuffer };
  } catch (error) {
    console.error('Error generating base image:', error);
    throw error;
  }
}

async function generateStyleVariation(
  style: { label: string; value: StyleValue },
  baseImageData: string
): Promise<Buffer> {
  console.log(`🎨 Generating ${style.label} style variation...`);

  const stylePrompts: Record<StyleValue, string> = {
    cartoon:
      'Transform this image into a cartoon/animated style illustration with bold colors, simplified features, and clean vector-like appearance. Maintain the same pose and expression but with cartoon styling.',
    realistic:
      'Create a highly detailed, photorealistic version of this portrait with perfect skin texture, natural lighting, and professional photography quality. Maintain the exact same pose and expression.',
    watercolor:
      'Transform this image into a beautiful watercolor painting with soft, flowing colors, gentle brush strokes, and artistic paper texture. Soft edges and artistic color bleeding effects.',
    vintage:
      'Transform this image into a vintage style portrait from the 1940s-1950s with sepia tones, classic photography grain, soft focus, and retro aesthetic. Classic portrait style.',
    modern:
      'Transform this image into a modern minimalist digital art style with clean lines, geometric elements, contemporary color palette, and sophisticated artistic approach.',
  };

  const prompt = `${stylePrompts[style.value]} Deliver a polished, high-quality artistic interpretation with thoughtful composition.`;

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
            { inlineData: { data: baseImageData, mimeType: 'image/png' } },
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

    console.log(`  ✓ Generated ${style.label} style with Google GenAI`);

    // Save style variation
    const stylePngPath = join(OUTPUT_DIR, `style-${style.value}.png`);
    const styleWebpPath = join(OUTPUT_DIR, `style-${style.value}.webp`);

    const imageBuffer = await saveImageBuffer(imageData, stylePngPath);
    await convertToWebP(imageBuffer, styleWebpPath);

    return imageBuffer;
  } catch (error) {
    console.error(`Error generating ${style.label} style:`, error);
    throw error;
  }
}

async function main() {
  console.log('🚀 Starting style example generation...\n');

  try {
    await ensureOutputDir();

    // Generate base photo-realistic image
    const { imageData: baseImageData } = await generateBaseImage();

    console.log('\n📝 Using generated base image for style variations\n');

    // Generate style variations
    console.log('🎨 Generating style variations...\n');

    for (const style of ART_STYLES) {
      try {
        await generateStyleVariation(style, baseImageData);
        console.log(`  ✅ Completed ${style.label} style\n`);

        // Add a small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 3000));
      } catch (error) {
        console.error(
          `  ❌ Failed to generate ${style.label} style:`,
          error instanceof Error ? error.message : String(error)
        );
        continue;
      }
    }

    console.log('\n📊 Generation Summary:');
    console.log(`   Generated base image: base-realistic.webp`);
    console.log(`   Generated ${ART_STYLES.length} style variations`);
    console.log(`   Output directory: ${OUTPUT_DIR}`);
    console.log('\n✅ Style example generation completed successfully!');
    console.log(
      '💡 You can now manually copy the .webp files to the frontend/public directory'
    );
    console.log(
      '💡 Consider adding these as preview images in the CustomizeStep component'
    );
  } catch (error) {
    console.error('\n❌ Style example generation failed:', error);
    process.exit(1);
  }
}

main();
